import xlsx from "xlsx";
import { createHash } from "node:crypto";
import { readCompleteReport, utcDate, CATALOG_PATH } from "./catalog.report.js";
import { buildDocuments } from "./catalog.documents.js";
import { commercialProjection } from "./catalog.commercial.js";
import { contentHash, retry } from "./report.dropbox.js";
import { fault, catalogFailureDiagnostic } from "./report.config.js";
import { catalogSubjects, catalogAttachmentMatches } from "./catalog.selectors.js";
import { LocalCatalogBackup } from "./catalog.backup.js";

const digest = v => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const summarize = value => ({ rows: value.documents.length, warnings: value.warnings.length,
  warningCodes: [...new Set(value.warnings.map(w => w.code))] });

export async function prepareCatalog(buffer, baseline, categoryBuffer, config, policy = commercialProjection) {
  const report = readCompleteReport(buffer, config);
  // Categories also require a complete XLSX container, not a CSV renamed .xlsx.
  const { validateXlsxContainer } = await import("./report.validator.js");
  validateXlsxContainer(categoryBuffer);
  const book = xlsx.read(categoryBuffer, { type: "buffer" });
  const categories = xlsx.utils.sheet_to_json(book.Sheets[book.SheetNames[0]]);
  if (!categories.length || categories.some(c => !Number.isSafeInteger(c.Id) || typeof c.Name !== "string" || typeof c.SeName !== "string")) throw fault("REPORT_CATALOG_CATEGORIES_INVALID");
  const categoryIds = new Map(categories.map(c => [c.Id, c]));
  if (categoryIds.size !== categories.length) throw fault("REPORT_CATALOG_CATEGORIES_INVALID");
  for (const c of categories) {
    const visited = new Set();
    let current = c;
    while (current) {
      if (visited.has(current.Id)) throw fault("REPORT_CATALOG_CATEGORY_CYCLE");
      visited.add(current.Id);
      if (current.ParentCategoryId && !categoryIds.has(current.ParentCategoryId)) throw fault("REPORT_CATALOG_CATEGORIES_INVALID");
      current = categoryIds.get(current.ParentCategoryId);
    }
  }
  const commercial = await policy(report.rows, config.python);
  const output = buildDocuments(report, baseline, categories, commercial);
  const bytes = Buffer.from(JSON.stringify(output.documents, null, 2) + "\n", "utf8");
  if (bytes.length > 40 * 1024 * 1024) throw fault("REPORT_CATALOG_OUTPUT_LIMIT");
  return { ...output, report, bytes, contentHash: contentHash(bytes) };
}

// Sole catalog owner: same cron, EWS adapter, PostgreSQL session lock and state
// row as ReportService. Legacy state is retained under the original root.
export class CatalogReportService {
  constructor({ repository, source, dropbox, config, catalogConfig, logger = console, prepare = prepareCatalog, backupStore }) {
    Object.assign(this, { repository, source, dropbox, config, catalogConfig, logger, prepare });
    this.backupStore = backupStore || new LocalCatalogBackup({ directory: catalogConfig?.backupDir, keep: catalogConfig?.backupKeep });
    this.running = false;
  }
  async run() {
    if (this.running) return { skipped: "running" };
    this.running = true;
    let stage = "postgres_lock";
    const step = async (name, operation) => { stage = name; return operation(); };
    const pruneBackups = async backupPath => {
      try { return await step("backup_retention", () => this.backupStore.prune(backupPath)); }
      catch (error) {
        // Publication and its verified backup are already durable. A cleanup
        // failure must not turn that successful publication into a run failure.
        this.logger.error("[productos-web-report]", { code: "REPORT_CATALOG_BACKUP_RETENTION_FAILED", ...catalogFailureDiagnostic(error, "backup_retention") });
      }
    };
    try {
      return await this.repository.withLock(async store => {
        const c = this.catalogConfig;
        if (c.path !== CATALOG_PATH) throw fault("REPORT_CATALOG_DESTINATION_MISMATCH");
        if (!c.dryRun && !c.writerConfirmed) throw fault("REPORT_CATALOG_WRITER_NOT_CONFIRMED");
        const root = await step("state_load", () => store.load()) || {};
        const binding = digest([c.path, c.filename, c.categoriesPath, this.config.endpoint, this.config.mailbox, this.config.folder, this.config.sender, this.config.subject, "catalog-v1"]);
        const state = root.catalog || { binding, cursor: null, processed: {} };
        if (state.binding !== binding) throw fault("REPORT_CATALOG_BINDING_MISMATCH");
        const save = async () => { if (!c.dryRun) { root.catalog = state; await step("state_save", () => store.save(root)); } };
        const remote = await step("dropbox_metadata", () => this.dropbox.metadata(c.path));
        if (state.pending) {
          if (c.dryRun) throw fault("REPORT_PENDING_REQUIRES_RECOVERY");
          if (remote.content_hash === state.pending.hash) {
            const recoveredBackup = state.pending.backupPath;
            this.commit(state, remote.rev); await save();
            if (recoveredBackup) await pruneBackups(recoveredBackup);
          } else if (remote.rev !== state.pending.rev) throw fault("REPORT_DROPBOX_CONFLICT");
        }
        if (remote.rev !== (state.rev || c.initialRev) && !c.dryRun) throw fault("REPORT_DROPBOX_CONFLICT");
        const baselineBytes = await step("dropbox_download", () => this.dropbox.download(c.path, remote.rev));
        stage = "baseline_validate";
        let baseline;
        try { baseline = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(baselineBytes)); }
        catch { throw fault("REPORT_CATALOG_BASELINE_INVALID"); }
        if (!Array.isArray(baseline) || !baseline.length) throw fault("REPORT_CATALOG_BASELINE_INVALID");
        const missingDates = baseline.filter(d => !d.metadata?.exportado_utc).length;
        const dates = new Set(baseline.filter(d => d.metadata?.exportado_utc).map(d => utcDate(d.metadata.exportado_utc)));
        // The manual legacy enrichment left some documents without commercial
        // fields. Bootstrap permits those missing dates only under an explicitly
        // reviewed initial revision; once owned, every document must carry origin.
        if (dates.size > 1 || (state.rev && missingDates)) throw fault("REPORT_CATALOG_BASELINE_DATE_INVALID");
        const bootstrapRequired = dates.size === 0;
        // A legacy writer can remove every origin date. Dry-run may prepare a
        // repair; publication must pin BOTH the reviewed revision and the exact
        // reviewed source XLSX hash. Never substitute server_modified for origin.
        if (bootstrapRequired && !c.dryRun && !c.initialSourceHash) throw fault("REPORT_CATALOG_BOOTSTRAP_REQUIRED");
        const baselineDate = [...dates][0] || "1970-01-01T00:00:00.000Z";
        const watermark = state.exportedAt || baselineDate;
        if (state.exportedAt && state.exportedAt !== baselineDate) throw fault("REPORT_CATALOG_REMOTE_DATE_CONFLICT");
        // Bootstrap enumerates the folder independently of the legacy Excel
        // cursor, so switching format cannot silently miss already seen mail.
        const subjects = catalogSubjects(c, this.config.subject);
        const selectorSignature = digest([subjects, c.filename, c.datedAttachmentPrefix || ""]);
        // One read-only rescan after changing selectors recovers messages that
        // an older worker already observed and filtered out. Preserve all prior
        // processed keys, dates, revisions, source IDs and pending intent.
        const rescan = state.cursorSelectors !== selectorSignature;
        let cursor = rescan ? null : state.cursor, pages = 0;
        if (rescan) this.logger.info("[productos-web-report]", { event: "catalog_selector_rescan", instance: process.env.NODE_APP_INSTANCE || "single", dryRun: c.dryRun });
        const messages = [], cursors = new Set();
        do {
          const page = await step("ews_list", () => retry(() => this.source.list({ cursor, mailbox: this.config.mailbox, folder: this.config.folder })));
          if (!page || !Array.isArray(page.messages) || typeof page.cursor !== "string" || typeof page.hasMore !== "boolean" || cursors.has(page.cursor)) throw fault("REPORT_SOURCE_PAGE_INVALID");
          cursors.add(page.cursor); messages.push(...page.messages); cursor = page.cursor;
          if (++pages > 1000 || messages.length > 50000) throw fault("REPORT_SOURCE_LIMIT");
          if (!page.hasMore) break;
        } while (true);
        const results = [], candidates = [], dateHashes = new Map();
        for (const message of messages) {
          if (String(message.sender).toLowerCase() !== this.config.sender || !subjects.includes(message.subject)) continue;
          const attachments = message.attachments?.filter(a => catalogAttachmentMatches(a.name, c) && !a.inline) || [];
          if (!attachments.length) continue;
          if (attachments.length !== 1 || !message.id || !attachments[0].id) throw fault("REPORT_ATTACHMENT_AMBIGUOUS");
          const attachment = attachments[0], key = digest([message.id, attachment.id]);
          if (state.processed[key]) { results.push({ key, status: "duplicate" }); continue; }
          // Old mail can be skipped without downloading. Fresh mail with old
          // Content must still pass the independent ExportadoUtc comparison.
          if (!state.pending && utcDate(message.reportAt) < watermark) { results.push({ key, status: "out_of_order" }); continue; }
          if (!Number.isSafeInteger(attachment.size) || attachment.size <= 0 || attachment.size > this.config.maxBytes) throw fault("REPORT_ATTACHMENT_SIZE");
          const bytes = await step("ews_download", () => retry(() => this.source.download({ messageId: message.id, attachmentId: attachment.id, maxBytes: this.config.maxBytes })));
          stage = "report_validate";
          let report;
          try { report = readCompleteReport(bytes, c); }
          catch (error) {
            // A legacy URL report is never treated as a complete catalog, even
            // when it has the same attachment and sheet names.
            if (error.code === "REPORT_LEGACY_URL_REPORT") { results.push({ key, status: "ignored_legacy_format" }); continue; }
            throw error;
          }
          if (report.exportedAt <= watermark) {
            if (report.exportedAt === state.exportedAt && report.sourceHash !== state.sourceHash) throw fault("REPORT_CATALOG_SAME_DATE_CONFLICT");
            results.push({ key, status: "out_of_order", exportado_utc: report.exportedAt }); continue;
          }
          if (state.sourceIds?.some(id => !report.ids.has(id))) throw fault("REPORT_CATALOG_PARTIAL_SOURCE");
          if (dateHashes.has(report.exportedAt) && dateHashes.get(report.exportedAt) !== report.sourceHash) throw fault("REPORT_CATALOG_SAME_DATE_CONFLICT");
          dateHashes.set(report.exportedAt, report.sourceHash);
          candidates.push({ key, bytes, report });
          candidates.sort((a, b) => b.report.exportedAt.localeCompare(a.report.exportedAt));
          // Bound memory even after a long outage: keep only the newest report
          // and the exact pending upload needed for crash recovery.
          const newest = candidates[0], pending = candidates.find(v => v.key === state.pending?.key);
          candidates.length = 0; candidates.push(newest);
          if (pending && pending !== newest) candidates.push(pending);
        }
        candidates.sort((a, b) => b.report.exportedAt.localeCompare(a.report.exportedAt));
        let selected = candidates[0];
        if (state.pending) {
          selected = candidates.find(c => c.key === state.pending.key && c.report.sourceHash === state.pending.sourceHash);
          if (!selected) throw fault("REPORT_PENDING_NOT_REPLAYED");
        }
        if (selected) {
          if (bootstrapRequired && !c.dryRun && selected.report.sourceHash !== c.initialSourceHash) throw fault("REPORT_CATALOG_BOOTSTRAP_SOURCE_MISMATCH");
          if (candidates.some(v => v.report.exportedAt === selected.report.exportedAt && v.report.sourceHash !== selected.report.sourceHash)) throw fault("REPORT_CATALOG_SAME_DATE_CONFLICT");
          const categoryMeta = await step("categories_metadata", () => this.dropbox.metadata(c.categoriesPath));
          const categoryBuffer = await step("categories_download", () => this.dropbox.download(c.categoriesPath, categoryMeta.rev, this.config.maxBytes));
          const output = await step("catalog_prepare", () => this.prepare(selected.bytes, baseline, categoryBuffer, c));
          this.logger.info("[productos-web-report]", { event: "catalog_validated", ...summarize(output), exportado_utc: output.report.exportedAt });
          if (c.dryRun) {
            results.push({ key: selected.key, status: "validated", ...summarize(output), exportado_utc: output.report.exportedAt, sourceHash: output.report.sourceHash, contentHash: output.contentHash });
          } else {
            if (state.pending && output.contentHash !== state.pending.hash) throw fault("REPORT_PENDING_NOT_REPLAYED");
            state.pending ||= { key: selected.key, hash: output.contentHash, sourceHash: output.report.sourceHash,
              exportedAt: output.report.exportedAt, rev: remote.rev, rows: output.documents.length,
              sourceIds: [...output.report.ids.keys()] };
            await save();
            const backupPath = await step("local_backup", () => this.backupStore.backupCatalog(baselineBytes, remote.rev));
            state.pending.backupPath = backupPath;
            await save();
            const uploaded = await retry(async () => {
              store.guard();
              const current = await step("dropbox_metadata", () => this.dropbox.metadata(c.path));
              if (current.content_hash === state.pending.hash) return current;
              if (current.rev !== state.pending.rev) throw fault("REPORT_DROPBOX_CONFLICT");
              const categoryNow = await step("categories_metadata", () => this.dropbox.metadata(c.categoriesPath));
              if (categoryNow.rev !== categoryMeta.rev) throw fault("REPORT_CATALOG_CATEGORIES_CHANGED");
              return step("dropbox_upload", () => this.dropbox.upload(c.path, output.bytes, current.rev));
            });
            if (!uploaded.rev || uploaded.content_hash !== output.contentHash) throw fault("REPORT_UPLOAD_INTEGRITY");
            const previousRev = state.pending.rev;
            this.commit(state, uploaded.rev); await save();
            const backupRetention = await pruneBackups(backupPath);
            results.push({ key: selected.key, status: "stored", rows: output.documents.length, exportado_utc: state.exportedAt, revision: state.rev, previousRevision: previousRev, backupPath, backupLocation: "local", backupRetention });
          }
        }
        // If recovering an older pending upload, replay the page on the next
        // tick so a newer candidate in that same page is never lost.
        if (state.pending) throw fault("REPORT_PENDING_NOT_REPLAYED");
        if (!selected || candidates[0] === selected) { state.cursor = cursor; state.cursorSelectors = selectorSignature; }
        await save();
        this.logger.info("[productos-web-report]", { dryRun: c.dryRun, catalog: true, instance: process.env.NODE_APP_INSTANCE || "single", results });
        return { dryRun: c.dryRun, catalog: true, baselineRevision: remote.rev, bootstrapRequired, results };
      });
    } catch (error) {
      const detail = /^(REPORT_[A-Z0-9_]+|EWS_[A-Z0-9_]+|Error[A-Za-z]+)$/.test(error?.code || "") ? error.code : "REPORT_CATALOG_RUN_FAILED";
      const diagnostic = catalogFailureDiagnostic(error, stage);
      this.logger.error("[productos-web-report]", { code: detail, ...diagnostic });
      throw Object.assign(fault("REPORT_RUN_FAILED"), { detail, ...diagnostic });
    } finally { this.running = false; }
  }
  commit(state, rev) {
    const pending = state.pending;
    state.processed[pending.key] = { sourceHash: pending.sourceHash, exportedAt: pending.exportedAt };
    state.previousRev = pending.rev; state.rev = rev; state.exportedAt = pending.exportedAt;
    state.sourceHash = pending.sourceHash; state.contentHash = pending.hash;
    state.sourceIds = pending.sourceIds;
    if (pending.backupPath) state.previousBackupPath = pending.backupPath;
    delete state.pending;
  }
}
