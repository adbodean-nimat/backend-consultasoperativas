import test from "node:test";
import assert from "node:assert/strict";
import xlsx from "xlsx";
import { readCompleteReport, reconcileBaseline, CATALOG_PATH, COMPLETE_COLUMNS } from "./catalog.report.js";
import { CatalogReportService } from "./catalog.service.js";
import { buildDocuments } from "./catalog.documents.js";
import { contentHash, ReportDropbox, dropboxFetch } from "./report.dropbox.js";
import { readCatalogConfig } from "./catalog.config.js";
import { catalogDiagnostic, catalogFailureDiagnostic } from "./report.config.js";
import { catalogAttachmentMatches } from "./catalog.selectors.js";

function row(overrides = {}) {
  return { ProductId: 1, ProductName: "Producto", Sku: "00123", Published: true, Deleted: false,
    VisibleIndividually: true, Price: 100, CallForPrice: false, ExportadoUtc: "2020-01-02T00:00:00Z",
    url: "https://www.nimat.com.ar/producto-activo", imageUrl: "https://i.aw.uy/nimat/producto.png",
    Categorias: JSON.stringify([{ ProductId: 1, CategoryId: 10, DisplayOrder: 1, Name: "Pisos" }]),
    Atributos: "[]", DescuentosDirectos: "[]", Fabricantes: "[]", Especificaciones: "[]",
    Slugs: JSON.stringify([{ EntityId: 1, EntityName: "Product", Slug: "producto-activo", IsActive: true, LanguageId: 0 }]),
    StockQuantity: 3, ...overrides };
}
function workbook(rows, sheet = "Productos Web II") {
  const book = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(book, rows.length ? xlsx.utils.json_to_sheet(rows) : xlsx.utils.aoa_to_sheet([COMPLETE_COLUMNS]), sheet);
  return xlsx.write(book, { type: "buffer", bookType: "xlsx" });
}
const baseline = () => [{ id: "prod_00123", content: "Producto anterior", metadata: {
  productId: 1, sku: "00123", exportado_utc: "2020-01-01T00:00:00Z", tags: ["anterior"],
  ficha_tecnica_url: "https://www.nimat.com.ar/ficha.pdf", manual_url: "https://www.nimat.com.ar/manual.pdf",
} }];

test("complete headers identify the report independently of sheet name and preserve text SKU", () => {
  const result = readCompleteReport(workbook([row()], "Productos web completo"));
  assert.equal(result.rows[0].Sku, "00123");
  assert.equal(result.exportedAt, "2020-01-02T00:00:00.000Z");
  assert.throws(() => readCompleteReport(workbook([row({ Sku: 123 })])), /SKU_TYPE/);
});

test("rejects partial, empty, truncated, mixed-date, conflicting SKU/ID and inactive-slug reports", () => {
  const partial = row(); delete partial.url;
  for (const bytes of [workbook([partial]), workbook([]), workbook([row()]).subarray(0, -390),
    workbook([row(), row({ ProductId: 2 })]), workbook([row(), row()]),
    workbook([row({ Slugs: "[]" })]), workbook([row({ Atributos: "{broken}" })]),
    workbook([row(), row({ ProductId: 2, Sku: "00999", ExportadoUtc: "2020-01-03T00:00:00Z" })])]) {
    assert.throws(() => readCompleteReport(bytes), /REPORT_/);
  }
});

test("identical baseline duplicates consolidate, contradictory duplicates and unconfirmed disappearance fail", () => {
  const report = readCompleteReport(workbook([row()]));
  assert.equal(reconcileBaseline([...baseline(), ...baseline()], report).warnings.length, 1);
  assert.throws(() => reconcileBaseline([...baseline(), { ...baseline()[0], content: "contradiction" }], report), /BASELINE_CONFLICT/);
  assert.throws(() => reconcileBaseline(baseline(), readCompleteReport(workbook([row({ ProductId: 2, Published: false })]))), /PARTIAL_SOURCE/);
  assert.throws(() => reconcileBaseline(baseline(), readCompleteReport(workbook([row({ Sku: "00999" })]))), /ID_SKU_CONFLICT/);
  assert.doesNotThrow(() => reconcileBaseline(baseline(), readCompleteReport(workbook([row({ Sku: null, Deleted: true })]))));
});

test("confirmed deletions disappear; categories, technical links, tags, explicit URLs and base price survive", () => {
  const report = readCompleteReport(workbook([row()]));
  const categories = [{ Id: 10, Name: "Pisos", SeName: "pisos-reales", Published: true }];
  const commercial = new Map([[1, { m2_por_caja: 2, precio_por_m2: 45, precio_final_outlet: 90, stock: true }]]);
  const output = buildDocuments(report, baseline(), categories, commercial).documents[0];
  assert.equal(output.metadata.sku, "00123"); assert.equal(output.metadata.precio, 100);
  assert.equal(output.metadata.url, row().url); assert.equal(output.metadata.imageUrl, row().imageUrl);
  assert.equal(output.metadata.url_categoria, "https://www.nimat.com.ar/pisos-reales");
  assert.equal(output.metadata.manual_url, baseline()[0].metadata.manual_url);
  assert.ok(output.metadata.tags.includes("anterior"));
  assert.ok(output.content.includes("m² por caja: 2"));
  const removed = readCompleteReport(workbook([row({ Deleted: true }), row({ ProductId: 2, Sku: "00999", Categorias: JSON.stringify([{ ProductId: 2, CategoryId: 10, Name: "Pisos" }]), Slugs: JSON.stringify([{ EntityId: 2, EntityName: "Product", Slug: "producto-activo", IsActive: true, LanguageId: 0 }]) })]));
  const result = buildDocuments(removed, baseline(), categories, new Map([[2, commercial.get(1)]]));
  assert.deepEqual(result.documents.map(d => d.metadata.sku), ["00999"]);
});

function fixture(messages = [{ id: "mail", reportAt: "2020-01-03T00:00:00Z", buffer: workbook([row()]) }]) {
  let saved = null, locked = false, uploads = 0, backups = 0, loseResponse = false, metadataConflict = false, failCommit = false;
  let bytes = Buffer.from(JSON.stringify(baseline()));
  let remote = { ".tag": "file", rev: "r1", id: "file", content_hash: contentHash(bytes), size: bytes.length };
  const category = { ".tag": "file", rev: "cat1" };
  const repository = { async withLock(work) {
    if (locked) return { skipped: "locked" };
    locked = true;
    try { return await work({ guard() {}, async load() { return structuredClone(saved); }, async save(state) {
      if (failCommit && state.catalog?.rev === "r2" && !state.catalog.pending) { failCommit = false; throw new Error("database unavailable after upload"); }
      saved = structuredClone(state);
    } }); }
    finally { locked = false; }
  } };
  const source = {
    async list() { return { messages: messages.map(m => ({ ...m, sender: "erp@example.test", subject: m.subject || "Reporte2", attachments: [{ id: m.id + "-attachment", name: m.filename || "Reporte2.xlsx", size: m.buffer.length }] })), hasMore: false, cursor: "end" }; },
    async download({ messageId }) { return messages.find(m => m.id === messageId).buffer; },
  };
  const dropbox = {
    async metadata(p) { return p === CATALOG_PATH ? { ...remote, ...(metadataConflict ? { rev: "external" } : {}) } : category; },
    async download(p) { return p === CATALOG_PATH ? bytes : Buffer.from("category"); },
    async backupCatalog(buffer, rev) { assert.equal(rev, remote.rev); assert.deepEqual(buffer, bytes); backups++; return `history/${rev}`; },
    async upload(p, buffer, rev) {
      assert.equal(p, CATALOG_PATH); assert.equal(rev, remote.rev); assert.ok(backups);
      uploads++; bytes = buffer; remote = { ...remote, rev: "r" + (uploads + 1), content_hash: contentHash(buffer), size: buffer.length };
      if (loseResponse) { loseResponse = false; throw Object.assign(new Error("lost"), { status: 503 }); }
      return remote;
    },
  };
  const config = { maxBytes: 20 * 1024 * 1024, endpoint: "https://example.test/ews", mailbox: "support", folder: "Inbox\\Reportes", sender: "erp@example.test", subject: "Reporte2" };
  const catalogConfig = { path: CATALOG_PATH, categoriesPath: "/categories.xlsx", filename: "Reporte2.xlsx", initialRev: "r1", minRows: 1, writerConfirmed: true, dryRun: false };
  const prepare = async buffer => {
    const report = readCompleteReport(buffer);
    const documents = baseline().map(d => ({ ...d, metadata: { ...d.metadata, exportado_utc: report.exportedAt } }));
    const output = Buffer.from(JSON.stringify(documents));
    return { documents, bytes: output, contentHash: contentHash(output), report, warnings: [] };
  };
  const service = overrides => new CatalogReportService({ config, catalogConfig: { ...catalogConfig, ...overrides }, repository, source, dropbox, prepare, logger: { info() {}, error() {} } });
  return { service, messages, state: () => saved, uploads: () => uploads, backups: () => backups,
    loseResponse() { loseResponse = true; }, conflict() { metadataConflict = true; }, source, dropbox,
    failCommit() { failCommit = true; },
    setBaseline(documents) { bytes = Buffer.from(JSON.stringify(documents)); remote.content_hash = contentHash(bytes); remote.size = bytes.length; },
    seed(root) { saved = root; } };
}

test("same cron publishes once, persists independently of legacy state and ignores replay", async () => {
  const f = fixture(); f.seed({ binding: "legacy", cursor: "legacy-cursor", watermark: "legacy-date" });
  const result = await f.service().run();
  assert.equal(result.results[0].status, "stored"); assert.equal(f.uploads(), 1); assert.equal(f.backups(), 1);
  assert.equal(f.state().cursor, "legacy-cursor"); assert.equal(f.state().catalog.previousRev, "r1");
  await f.service().run(); assert.equal(f.uploads(), 1);
});

test("dry-run reads pinned snapshots but never uploads, backs up or saves", async () => {
  const f = fixture(); const result = await f.service({ dryRun: true }).run();
  assert.equal(result.results[0].status, "validated");
  assert.equal(f.state(), null); assert.equal(f.uploads(), 0); assert.equal(f.backups(), 0);
});

test("reviewed bootstrap may repair missing legacy origin fields but cannot accept an undated catalog", async () => {
  const f = fixture();
  const partial = [...baseline(), { id: "prod_00999", content: "legacy", metadata: { productId: 2, sku: "00999" } }];
  f.setBaseline(partial);
  assert.equal((await f.service({ dryRun: true }).run()).results[0].status, "validated");
  f.setBaseline(partial.map(d => ({ ...d, metadata: { ...d.metadata, exportado_utc: undefined } })));
  await assert.rejects(f.service().run(), error => error.detail === "REPORT_CATALOG_BOOTSTRAP_REQUIRED");
  assert.equal(f.uploads(), 0);
});

test("undated legacy catalog requires exact reviewed source hash and revision to bootstrap", async () => {
  const f = fixture();
  f.setBaseline(baseline().map(d => ({ ...d, metadata: { ...d.metadata, exportado_utc: undefined } })));
  const dry = await f.service({ dryRun: true }).run();
  assert.equal(dry.bootstrapRequired, true); assert.equal(dry.baselineRevision, "r1");
  assert.equal(f.uploads(), 0); assert.equal(f.state(), null);
  await assert.rejects(f.service({ initialSourceHash: "f".repeat(64) }).run(), error => error.detail === "REPORT_CATALOG_BOOTSTRAP_SOURCE_MISMATCH");
  await f.service({ initialSourceHash: dry.results[0].sourceHash }).run();
  assert.equal(f.uploads(), 1); assert.equal(f.state().catalog.exportedAt, "2020-01-02T00:00:00.000Z");
});

test("old attachment resent with fresh email date cannot replace a newer origin export", async () => {
  const f = fixture([{ id: "old", reportAt: "2020-01-03T00:00:00Z", buffer: workbook([row({ ExportadoUtc: "2019-01-01T00:00:00Z" })]) }]);
  const result = await f.service().run();
  assert.equal(result.results[0].status, "out_of_order"); assert.equal(f.uploads(), 0);
});

test("partial/invalid and network failures preserve last revision and cursor", async () => {
  const f = fixture(); f.messages[0].buffer = f.messages[0].buffer.subarray(0, -20);
  await assert.rejects(f.service().run(), /REPORT_RUN_FAILED/);
  assert.equal(f.state(), null); assert.equal(f.uploads(), 0);
  f.messages[0].buffer = workbook([row()]);
  f.source.list = async () => { throw Object.assign(new Error("private connection details"), { code: "EACCES" }); };
  await assert.rejects(f.service().run(), error => error.detail === "REPORT_CATALOG_RUN_FAILED");
  assert.equal(f.state(), null); assert.equal(f.uploads(), 0);
});

test("diagnostic identifies the failed HTTP stage without SDK messages or secrets", async () => {
  const f = fixture();
  f.dropbox.metadata = async () => { throw Object.assign(new Error("Authorization: private-secret"), {
    status: 403, response: { body: "private-secret" },
  }); };
  await assert.rejects(f.service({ dryRun: true }).run(), error => {
    assert.equal(error.detail, "REPORT_CATALOG_RUN_FAILED");
    const { location, ...diagnostic } = error.catalogDiagnostic;
    assert.deepEqual(diagnostic, { stage: "dropbox_metadata", httpStatus: 403, kind: "Error" });
    assert.match(location, /^catalog\.service\.js:\d+:\d+$/);
    assert.ok(!JSON.stringify(error).includes("private-secret")); return true;
  });
  assert.equal(f.uploads(), 0); assert.equal(f.state(), null);
});

test("diagnostic identifies database and mismatched deployed adapter failures", async () => {
  const database = new CatalogReportService({ repository: { async withLock() {
    throw Object.assign(new Error("private database details"), { code: "42P01" });
  } }, logger: { error() {} } });
  await assert.rejects(database.run(), error => error.catalogDiagnostic.stage === "postgres_lock" && error.catalogDiagnostic.causeCode === "42P01");
  const f = fixture(); f.dropbox.download = undefined;
  await assert.rejects(f.service({ dryRun: true }).run(), error => error.catalogDiagnostic.stage === "dropbox_download" && error.catalogDiagnostic.kind === "TypeError");
});

test("CLI diagnostic whitelist excludes arbitrary messages, locations, codes and nested data", () => {
  assert.deepEqual(catalogDiagnostic({ catalogDiagnostic: { stage: "private-secret", httpStatus: 403 } }), {});
  assert.deepEqual(catalogDiagnostic({ catalogDiagnostic: { stage: "ews_list", httpStatus: "private-secret", causeCode: "private-secret", kind: "private-secret", location: "private-secret", message: "private-secret" } }), { catalogDiagnostic: { stage: "ews_list" } });
  const error = { name: "TypeError", cause: { code: "ECONNRESET" }, stack: "private-secret\n at fn (/private-secret/catalog.service.js:12:4)" };
  const value = catalogFailureDiagnostic(error, "catalog_prepare");
  assert.deepEqual(value, { catalogDiagnostic: { stage: "catalog_prepare", kind: "TypeError", causeCode: "ECONNRESET", location: "catalog.service.js:12:4" } });
  assert.equal(JSON.stringify(value).includes("private-secret"), false);
});

test("lost upload response reconciles hash without a second upload", async () => {
  const f = fixture(); f.loseResponse();
  await f.service().run(); assert.equal(f.uploads(), 1); assert.equal(f.state().catalog.rev, "r2");
});

test("restart after remote commit recovers durable intent before processing newer exports", async () => {
  const f = fixture(); f.failCommit();
  await assert.rejects(f.service().run(), /REPORT_RUN_FAILED/);
  assert.ok(f.state().catalog.pending); assert.equal(f.uploads(), 1);
  await f.service().run();
  assert.equal(f.state().catalog.rev, "r2"); assert.equal(f.state().catalog.pending, undefined);
  assert.equal(f.uploads(), 1);
});

test("failed backup never replaces the destination and preserves intent for retry", async () => {
  const f = fixture(), backup = f.dropbox.backupCatalog;
  f.dropbox.backupCatalog = async () => { throw new Error("backup failed"); };
  await assert.rejects(f.service().run(), /REPORT_RUN_FAILED/);
  assert.equal(f.uploads(), 0); assert.ok(f.state().catalog.pending);
  f.dropbox.backupCatalog = backup; await f.service().run(); assert.equal(f.uploads(), 1);
});

test("Dropbox conflict or unconfirmed other writers blocks publication", async () => {
  const f = fixture(); f.conflict();
  await assert.rejects(f.service().run(), error => error.detail === "REPORT_DROPBOX_CONFLICT");
  await assert.rejects(f.service({ writerConfirmed: false }).run(), error => error.detail === "REPORT_CATALOG_WRITER_NOT_CONFIRMED");
  assert.equal(f.uploads(), 0);
});

test("duplicate export timestamps with contradictory attachments fail before publication", async () => {
  const f = fixture([{ id: "a", reportAt: "2020-01-03T00:00:00Z", buffer: workbook([row()]) },
    { id: "b", reportAt: "2020-01-03T00:00:00Z", buffer: workbook([row({ Price: 101 })]) }]);
  await assert.rejects(f.service().run(), error => error.detail === "REPORT_CATALOG_SAME_DATE_CONFLICT");
  assert.equal(f.uploads(), 0);
});

test("simultaneous runs share the existing lock and local overlap guard", async () => {
  const f = fixture(), service = f.service();
  const results = await Promise.all([service.run(), service.run()]);
  assert.ok(results.some(r => r.skipped === "running")); assert.equal(f.uploads(), 1);
});

test("a later partial snapshot cannot drop a previously exported inactive ProductId", async () => {
  const f = fixture();
  f.messages[0].buffer = workbook([row(), row({ ProductId: 99, Sku: "inactive", Published: false })]);
  await f.service().run();
  f.messages[0].id = "new-mail";
  f.messages[0].buffer = workbook([row({ ExportadoUtc: "2020-01-03T00:00:00Z" })]);
  await assert.rejects(f.service().run(), error => error.detail === "REPORT_CATALOG_PARTIAL_SOURCE");
  assert.equal(f.uploads(), 1); assert.equal(f.state().catalog.rev, "r2");
});

test("pinned Dropbox downloads reject mismatched revision/hash/size", async () => {
  const bytes = Buffer.from("catalog");
  const metadata = { ".tag": "file", id: "id", rev: "r1", size: bytes.length, content_hash: contentHash(bytes) };
  const client = { async filesGetMetadata() { return { result: metadata }; }, async filesDownload() { return { result: { ...metadata, fileBinary: bytes } }; } };
  const d = new ReportDropbox({ client });
  assert.deepEqual(await d.download(CATALOG_PATH, "r1"), bytes);
  await assert.rejects(d.download(CATALOG_PATH, "r2"), /REMOTE_INVALID/);
  metadata.content_hash = "bad";
  await assert.rejects(d.download(CATALOG_PATH, "r1"), /DOWNLOAD_INTEGRITY/);
});

test("native Fetch adapter supports legacy SDK buffer and current SDK arrayBuffer", async () => {
  const bytes = Buffer.from([0, 255, 128, 65]);
  const fetch = dropboxFetch(async (url, options) => {
    assert.equal(options.redirect, "error");
    assert.ok(options.signal instanceof AbortSignal);
    assert.equal(options.headers.Authorization, "Bearer private-test-token");
    return new Response(bytes, { headers: { "dropbox-api-result": JSON.stringify({ rev: "r1" }) } });
  });
  const options = { headers: { Authorization: "Bearer private-test-token" } };
  const legacy = await fetch("https://content.dropboxapi.com/2/files/download", options);
  assert.deepEqual(await legacy.buffer(), bytes);
  assert.equal(JSON.parse(legacy.headers.get("dropbox-api-result")).rev, "r1");
  const current = await fetch("https://content.dropboxapi.com/2/files/download", options);
  assert.deepEqual(Buffer.from(await current.arrayBuffer()), bytes);
});

test("Fetch adapter preserves existing buffer support and rejects redirects/network failures", async () => {
  const buffer = async () => Buffer.from("existing");
  const legacy = await dropboxFetch(async () => ({ buffer }))("https://example.test", {});
  assert.equal(legacy.buffer, buffer);
  const failed = dropboxFetch(async () => { throw Object.assign(new TypeError("private diagnostics"), { cause: { code: "ECONNRESET" } }); });
  await assert.rejects(failed("https://example.test", {}), error => error.cause.code === "ECONNRESET");
});

test("config fixes the Dropbox target and requires explicit writer review", () => {
  const config = readCatalogConfig({ PRODUCTOS_WEB_ATTACHMENT: "Reporte2.xlsx", EXCEL_CATEGORIAS_PATH: "/categories.xlsx", PRODUCTOS_WEB_PYTHON: "/venv/python" });
  assert.equal(config.path, CATALOG_PATH); assert.equal(config.writerConfirmed, false);
  assert.deepEqual(config.subjects, ["Reporte2", "Productos Web II"]);
  assert.equal(config.datedAttachmentPrefix, "Productos Web II_");
  assert.throws(() => readCatalogConfig({ PRODUCTOS_WEB_CATALOG_PATH: "/elsewhere" }), /REPORT_/);
});

test("dated AgileCommerce attachment pattern is anchored and checks calendar dates", () => {
  const config = { filename: "Reporte2.xlsx", datedAttachmentPrefix: "Productos Web II_" };
  for (const name of ["Reporte2.xlsx", "Productos Web II_2026-11-27.xlsx", "Productos Web II_2028-02-29.xlsx"]) assert.equal(catalogAttachmentMatches(name, config), true);
  for (const name of ["otro.xlsx", "Productos Web II_2026-02-30.xlsx", "Productos Web II_2026-11-27.xlsx.exe", "Productos Web II_2026-1-7.xlsx", "../Productos Web II_2026-11-27.xlsx", "Productos Web II_2026-11-27.xlsm"]) assert.equal(catalogAttachmentMatches(name, config), false);
});

test("new subject and dated name trigger one rescan while preserving prior state and dedup", async () => {
  const f = fixture(); await f.service().run();
  const state = structuredClone(f.state()), cursors = [], original = f.source.list;
  f.source.list = async input => { cursors.push(input.cursor); return original(input); };
  f.messages.push({ id: "dated", subject: "Productos Web II", filename: "Productos Web II_2020-01-03.xlsx",
    reportAt: "2020-01-03T01:00:00Z", buffer: workbook([row({ ExportadoUtc: "2020-01-03T00:00:00Z" })]) });
  const selectors = { subjects: ["Reporte2", "Productos Web II"], datedAttachmentPrefix: "Productos Web II_" };
  const dry = await f.service({ ...selectors, dryRun: true }).run();
  assert.ok(dry.results.some(r => r.status === "validated")); assert.deepEqual(f.state(), state);
  await f.service(selectors).run(); assert.equal(f.uploads(), 2); assert.equal(cursors[0], null); assert.equal(cursors[1], null);
  assert.ok(Object.keys(f.state().catalog.processed).length === 2);
  await f.service(selectors).run(); assert.equal(cursors[2], "end"); assert.equal(f.uploads(), 2);
});

test("all legacy catalog generators yield ownership before any I/O", async () => {
  const previous = process.env.PRODUCTOS_WEB_CATALOG_ENABLED;
  process.env.PRODUCTOS_WEB_CATALOG_ENABLED = "true";
  try {
    const { sincronizarCompletoV2 } = await import("../../../sync-productos-categorias.v2.js");
    const { sincronizarCompletoV3 } = await import("../../../sync-productos-categorias.v3.js");
    const { sincronizarCompleto } = await import("../../../sync-productos-cateogorias.js");
    for (const run of [sincronizarCompleto, sincronizarCompletoV2, sincronizarCompletoV3]) assert.deepEqual(await run(), { updated: false, reason: "exchange_catalog_owner" });
  } finally {
    if (previous === undefined) delete process.env.PRODUCTOS_WEB_CATALOG_ENABLED;
    else process.env.PRODUCTOS_WEB_CATALOG_ENABLED = previous;
  }
});

test("backup uses add without overwrite and verifies existing backup after conflict", async () => {
  const bytes = Buffer.from("previous catalog"), calls = [];
  const metadata = { ".tag": "file", rev: "backup1", content_hash: contentHash(bytes), size: bytes.length };
  let conflict = false;
  const d = new ReportDropbox({ client: {
    async filesCreateFolderV2() { return {}; },
    async filesGetMetadata() { return { result: metadata }; },
    async filesUpload(input) { calls.push(input); if (conflict) throw Object.assign(new Error(), { status: 409 }); return { result: metadata }; },
  } });
  assert.equal(await d.backupCatalog(bytes, "r1"), "/NIMAT/V2/history/productos.r1.json");
  assert.equal(calls[0].mode[".tag"], "add"); assert.equal(calls[0].autorename, false);
  conflict = true; await d.backupCatalog(bytes, "r1");
  metadata.content_hash = "different";
  await assert.rejects(d.backupCatalog(bytes, "r1"), /BACKUP_INTEGRITY/);
});
