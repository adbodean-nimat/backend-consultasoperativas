import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { prepareCatalog } from "./catalog.service.js";
import { fault } from "./report.config.js";

// Offline end-to-end preparation. Never creates a Dropbox client or connects to
// EWS/PostgreSQL/Typesense. Writes only the explicitly selected test output.
try {
  const args = process.argv.slice(2), values = {};
  for (let i = 0; i < args.length; i += 2) {
    if (!["--file", "--baseline", "--categories", "--out", "--python", "--min-rows"].includes(args[i]) || !args[i + 1] || values[args[i]]) throw fault("REPORT_CATALOG_USAGE");
    values[args[i]] = args[i + 1];
  }
  if (["--file", "--baseline", "--categories", "--out"].some(k => !values[k])) throw fault("REPORT_CATALOG_USAGE");
  const destination = path.resolve(values["--out"]);
  if ([values["--file"], values["--baseline"], values["--categories"], process.env.OUTPUT_JSON_V2, process.env.FILE_PRODUCTOS_V2].filter(Boolean).some(p => path.resolve(p) === destination)) throw fault("REPORT_CATALOG_TEST_OUTPUT_REQUIRED");
  const minRows = Number(values["--min-rows"] || process.env.PRODUCTOS_WEB_COMPLETE_MIN_ROWS || 6000);
  if (!Number.isSafeInteger(minRows) || minRows < 1) throw fault("REPORT_CATALOG_CONFIG_INVALID");
  const [source, baselineBytes, categories] = await Promise.all([fs.readFile(values["--file"]), fs.readFile(values["--baseline"]), fs.readFile(values["--categories"])]);
  const baseline = JSON.parse(baselineBytes.toString("utf8"));
  const output = await prepareCatalog(source, baseline, categories, { minRows, python: values["--python"] || process.env.PRODUCTOS_WEB_PYTHON });
  const previous = new Map(baseline.map(d => [d.metadata.sku, d]));
  const latest = new Set(output.documents.map(d => d.metadata.sku));
  const audit = { sourceRows: output.report.rows.length, rows: output.documents.length, baselineRows: baseline.length,
    baselineUniqueSkus: previous.size, sourceHash: output.report.sourceHash, contentHash: output.contentHash,
    exportado_utc: output.report.exportedAt, warnings: output.warnings,
    added: [...latest].filter(sku => !previous.has(sku)), removed: [...previous.keys()].filter(sku => !latest.has(sku)),
    changed: output.documents.filter(d => JSON.stringify(previous.get(d.metadata.sku)) !== JSON.stringify(d)).length };
  await fs.mkdir(path.dirname(destination), { recursive: true });
  await fs.writeFile(destination, output.bytes, { mode: 0o600 });
  await fs.writeFile(`${destination}.audit.json`, JSON.stringify(audit, null, 2), { mode: 0o600 });
  console.info(JSON.stringify({ ok: true, dryRun: true, rows: audit.rows, sourceRows: audit.sourceRows,
    exportado_utc: audit.exportado_utc, sourceHash: audit.sourceHash, contentHash: audit.contentHash,
    added: audit.added.length, removed: audit.removed.length, warnings: audit.warnings.length }));
} catch (error) {
  const code = /^REPORT_[A-Z0-9_]+$/.test(error?.code || "") ? error.code : "REPORT_CATALOG_TEST_FAILED";
  console.error(JSON.stringify({ ok: false, code })); process.exitCode = 1;
}
