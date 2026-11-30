import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { LocalCatalogBackup, readBackupConfig } from "./catalog.backup.js";
import { catalogFailureDiagnostic } from "./report.config.js";

// Local filesystem preflight only. Does not connect to Dropbox/EWS/PostgreSQL,
// prune any existing backup, or use a real catalog/revision as a test file.
let filename, store, succeeded = false;
const bytes = Buffer.from('{"local_backup_preflight":true}\n');
try {
  store = new LocalCatalogBackup(readBackupConfig(process.env));
  filename = await store.backupCatalog(bytes, `check${randomUUID().replaceAll("-", "")}`);
  succeeded = true;
} catch (error) {
  const code = /^REPORT_[A-Z0-9_]+$/.test(error?.code || "") ? error.code : "REPORT_CATALOG_BACKUP_CHECK_FAILED";
  console.error(JSON.stringify({ ok: false, code, ...catalogFailureDiagnostic(error, "local_backup") })); process.exitCode = 1;
} finally {
  if (filename) {
    try {
      if (path.dirname(filename) !== store.directory || !/^productos\.check[a-f0-9]{32}\.json$/.test(path.basename(filename))) throw new Error();
      await store.verify(filename, bytes);
      await fs.unlink(filename); await store.syncDirectory();
    } catch {
      succeeded = false;
      console.error(JSON.stringify({ ok: false, code: "REPORT_CATALOG_BACKUP_CHECK_CLEANUP_FAILED" })); process.exitCode = 1;
    }
  }
}
if (succeeded) console.info(JSON.stringify({ ok: true, backupLocation: "local", backupDir: store.directory, backupKeep: store.keep }));
