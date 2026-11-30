import fs from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fault } from "./report.config.js";

export const DEFAULT_BACKUP_DIR = path.resolve("storage", "productos-web-report", "backups");
const OWN_FILE = /^productos\.([a-zA-Z0-9]{1,128})\.json$/;

export function readBackupConfig(env = process.env) {
  const directory = path.resolve(env.PRODUCTOS_WEB_CATALOG_BACKUP_DIR || DEFAULT_BACKUP_DIR);
  const keep = Number(env.PRODUCTOS_WEB_CATALOG_BACKUP_KEEP || 20);
  if (!Number.isSafeInteger(keep) || keep < 1 || keep > 10000) throw fault("REPORT_CATALOG_BACKUP_CONFIG_INVALID");
  if (env.URL_DROPBOX) {
    const relative = path.relative(path.resolve(env.URL_DROPBOX), directory);
    if (!relative || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))) throw fault("REPORT_CATALOG_BACKUP_IN_DROPBOX");
  }
  return { directory, keep };
}

export class LocalCatalogBackup {
  constructor({ directory = DEFAULT_BACKUP_DIR, keep = 20, io = fs } = {}) {
    if (typeof directory !== "string" || !directory || !Number.isSafeInteger(keep) || keep < 1 || keep > 10000) throw fault("REPORT_CATALOG_BACKUP_CONFIG_INVALID");
    this.directory = path.resolve(directory); this.keep = keep; this.io = io;
  }
  async syncDirectory() {
    // Windows does not support opening/fsyncing a directory through this API.
    // Production Linux flushes the hard-link entry as well as the file contents.
    if (process.platform === "win32") return;
    const handle = await this.io.open(this.directory, "r");
    try { await handle.sync(); } finally { await handle.close(); }
  }
  async verify(filename, bytes) {
    const entry = await this.io.lstat(filename);
    if (!entry.isFile() || entry.isSymbolicLink()) throw fault("REPORT_CATALOG_BACKUP_INTEGRITY");
    const handle = await this.io.open(filename, constants.O_RDONLY | (constants.O_NOFOLLOW || 0));
    try {
      const stat = await handle.stat();
      if (!stat.isFile() || stat.size !== bytes.length || !(await handle.readFile()).equals(bytes)) throw fault("REPORT_CATALOG_BACKUP_INTEGRITY");
    } finally { await handle.close(); }
  }
  async backupCatalog(bytes, revision) {
    if (!/^[a-zA-Z0-9]{1,128}$/.test(revision)) throw fault("REPORT_CATALOG_REV_INVALID");
    if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > 40 * 1024 * 1024) throw fault("REPORT_CATALOG_BACKUP_INTEGRITY");
    const filename = path.join(this.directory, `productos.${revision}.json`);
    const temporary = path.join(this.directory, `.productos.${revision}.${randomUUID()}.tmp`);
    let created = false;
    try {
      await this.io.mkdir(this.directory, { recursive: true, mode: 0o700 });
      const stat = await this.io.lstat(this.directory);
      if (!stat.isDirectory() || stat.isSymbolicLink()) throw fault("REPORT_CATALOG_BACKUP_DIRECTORY_INVALID");
      // Private directory, outside any Dropbox-synchronized tree. Never replace
      // a file already named for this revision, even after a retry/restart.
      const handle = await this.io.open(temporary, "wx", 0o600);
      created = true;
      try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
      try { await this.io.link(temporary, filename); }
      catch (error) { if (error.code !== "EEXIST") throw error; }
      await this.verify(filename, bytes);
      await this.syncDirectory();
      return filename;
    } catch (error) {
      if (error.code?.startsWith("REPORT_")) throw error;
      throw Object.assign(fault("REPORT_CATALOG_LOCAL_BACKUP_FAILED"), { cause: error });
    } finally {
      if (created) await this.io.unlink(temporary).catch(() => {});
    }
  }
  async prune(protectedPath) {
    // Run only AFTER the new remote revision and PostgreSQL commit succeed.
    // Ignore unrelated files, directories, symlinks and pending temp files.
    if (path.dirname(protectedPath) !== this.directory || !OWN_FILE.test(path.basename(protectedPath))) throw fault("REPORT_CATALOG_BACKUP_DIRECTORY_INVALID");
    const entries = await this.io.readdir(this.directory, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      if (!entry.isFile() || !OWN_FILE.test(entry.name)) continue;
      const filename = path.join(this.directory, entry.name), stat = await this.io.lstat(filename);
      if (stat.isFile() && !stat.isSymbolicLink()) files.push({ filename, modified: stat.mtimeMs });
    }
    if (!files.some(f => f.filename === protectedPath)) throw fault("REPORT_CATALOG_BACKUP_INTEGRITY");
    files.sort((a, b) => b.modified - a.modified || a.filename.localeCompare(b.filename));
    const retained = new Set([protectedPath]);
    for (const f of files) if (retained.size < this.keep) retained.add(f.filename);
    let removed = 0;
    for (const f of files) if (!retained.has(f.filename)) {
      // Recheck type immediately before a non-recursive removal of this exact
      // managed file. Never enumerate one shell and delete through another.
      const stat = await this.io.lstat(f.filename);
      if (!stat.isFile() || stat.isSymbolicLink()) continue;
      await this.io.unlink(f.filename); removed++;
    }
    if (removed) await this.syncDirectory();
    return { kept: retained.size, removed };
  }
}
