import "dotenv/config";
import { ReportDropbox, contentHash } from "./report.dropbox.js";
import { CATALOG_PATH, utcDate } from "./catalog.report.js";
import { fault } from "./report.config.js";

try {
  if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw fault("REPORT_TLS_REQUIRED");
  const dropbox = new ReportDropbox();
  const metadata = await dropbox.metadata(CATALOG_PATH);
  const bytes = await dropbox.download(CATALOG_PATH, metadata.rev);
  const documents = JSON.parse(bytes.toString("utf8"));
  if (!Array.isArray(documents) || !documents.length) throw fault("REPORT_CATALOG_BASELINE_INVALID");
  const missingDates = documents.filter(d => !d.metadata?.exportado_utc).length;
  const dates = [...new Set(documents.filter(d => d.metadata?.exportado_utc).map(d => utcDate(d.metadata.exportado_utc)))];
  const latest = await dropbox.metadata(CATALOG_PATH);
  if (latest.rev !== metadata.rev) throw fault("REPORT_DROPBOX_CONFLICT");
  console.info(JSON.stringify({ path: CATALOG_PATH, rev: metadata.rev, contentHash: contentHash(bytes),
    rows: documents.length, uniqueSkus: new Set(documents.map(d => d.metadata?.sku)).size,
    exportado_utc: dates.length === 1 ? dates[0] : dates, missingExportadoUtc: missingDates, serverModified: metadata.server_modified }));
} catch (error) {
  const code = /^REPORT_[A-Z0-9_]+$/.test(error?.code || "") ? error.code : "REPORT_CATALOG_INFO_FAILED";
  console.error(JSON.stringify({ ok: false, code })); process.exitCode = 1;
}
