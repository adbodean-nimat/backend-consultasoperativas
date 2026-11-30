import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { LocalCatalogBackup } from "./catalog.backup.js";
import { readCatalogConfig } from "./catalog.config.js";

async function fixture(t, options = {}) {
  const directory = await fs.mkdtemp(path.join(tmpdir(), "nimat-catalog-backup-"));
  t.after(async () => {
    const resolved = path.resolve(directory);
    assert.equal(path.dirname(resolved), path.resolve(tmpdir()));
    assert.ok(path.basename(resolved).startsWith("nimat-catalog-backup-"));
    await fs.rm(resolved, { recursive: true });
  });
  return { directory, store: new LocalCatalogBackup({ directory, ...options }) };
}

test("backup preserves exact bytes, is idempotent and never overwrites a conflicting revision", async t => {
  const { directory, store } = await fixture(t);
  const bytes = Buffer.from('[{"id":"prod_00123","content":"á","metadata":{"sku":"00123"}}]');
  const filename = await store.backupCatalog(bytes, "016abc");
  assert.equal(filename, path.join(directory, "productos.016abc.json"));
  assert.deepEqual(await fs.readFile(filename), bytes);
  const modified = (await fs.stat(filename)).mtimeMs;
  assert.equal(await store.backupCatalog(bytes, "016abc"), filename);
  assert.equal((await fs.stat(filename)).mtimeMs, modified);
  await assert.rejects(store.backupCatalog(Buffer.from("different"), "016abc"), /BACKUP_INTEGRITY/);
  assert.deepEqual(await fs.readFile(filename), bytes);
  assert.deepEqual(await fs.readdir(directory), ["productos.016abc.json"]);
  if (process.platform !== "win32") assert.equal((await fs.stat(filename)).mode & 0o777, 0o600);
});

test("concurrent retries cannot replace or expose a partial backup", async t => {
  const { store, directory } = await fixture(t);
  const bytes = Buffer.alloc(1024 * 1024, 42);
  const paths = await Promise.all(Array.from({ length: 3 }, () => store.backupCatalog(bytes, "retry")));
  assert.equal(new Set(paths).size, 1);
  assert.deepEqual(await fs.readFile(paths[0]), bytes);
  assert.deepEqual(await fs.readdir(directory), ["productos.retry.json"]);
});

test("disk-full failure leaves no published or temporary backup and propagates safe code", async t => {
  const { directory } = await fixture(t);
  const io = { ...fs, async open(filename, flags, mode) {
    const handle = await fs.open(filename, flags, mode);
    if (flags !== "wx") return handle;
    return { async writeFile() { throw Object.assign(new Error("raw private details"), { code: "ENOSPC" }); },
      sync: () => handle.sync(), close: () => handle.close() };
  } };
  const store = new LocalCatalogBackup({ directory, io });
  await assert.rejects(store.backupCatalog(Buffer.from("bytes"), "r1"), e => e.code === "REPORT_CATALOG_LOCAL_BACKUP_FAILED" && e.cause.code === "ENOSPC" && !e.message.includes("private"));
  assert.deepEqual(await fs.readdir(directory), []);
});

test("failure before atomic install leaves no final file and cleans the temporary file", async t => {
  const { directory } = await fixture(t);
  const store = new LocalCatalogBackup({ directory, io: { ...fs, async link() { throw Object.assign(new Error(), { code: "EIO" }); } } });
  await assert.rejects(store.backupCatalog(Buffer.from("bytes"), "r1"), /LOCAL_BACKUP_FAILED/);
  assert.deepEqual(await fs.readdir(directory), []);
});

test("permission failure and malformed revisions never publish a backup", async t => {
  const { directory, store } = await fixture(t);
  for (const revision of ["../escape", "", "r1/other", "r1\\other", "a".repeat(129)]) await assert.rejects(store.backupCatalog(Buffer.from("bytes"), revision), /REV_INVALID/);
  const denied = new LocalCatalogBackup({ directory, io: { ...fs, async mkdir() { throw Object.assign(new Error(), { code: "EACCES" }); } } });
  await assert.rejects(denied.backupCatalog(Buffer.from("bytes"), "r1"), /LOCAL_BACKUP_FAILED/);
  assert.deepEqual(await fs.readdir(directory), []);
});

test("retention keeps the latest backups and the protected rollback, ignoring unrelated files", async t => {
  const { directory, store } = await fixture(t, { keep: 2 });
  const bytes = Buffer.from("previous catalog"), files = [];
  for (let i = 0; i < 4; i++) {
    const filename = await store.backupCatalog(bytes, `rev${i}`);
    await fs.utimes(filename, new Date(2020, 0, i + 1), new Date(2020, 0, i + 1));
    files.push(filename);
  }
  await fs.writeFile(path.join(directory, "notes.json"), "unrelated");
  await fs.writeFile(path.join(directory, ".productos.pending.tmp"), "pending");
  await fs.mkdir(path.join(directory, "productos.directory.json"));
  const result = await store.prune(files[0]);
  assert.deepEqual(result, { kept: 2, removed: 2 });
  assert.deepEqual(await fs.readFile(files[0]), bytes);
  assert.deepEqual(await fs.readFile(files[3]), bytes);
  assert.equal(await fs.readFile(path.join(directory, "notes.json"), "utf8"), "unrelated");
  assert.equal(await fs.readFile(path.join(directory, ".productos.pending.tmp"), "utf8"), "pending");
  assert.ok((await fs.stat(path.join(directory, "productos.directory.json"))).isDirectory());
});

test("symlink target is never accepted as an immutable backup", { skip: process.platform === "win32" }, async t => {
  const { directory, store } = await fixture(t);
  const target = path.join(directory, "unrelated.json");
  await fs.writeFile(target, "same");
  await fs.symlink(target, path.join(directory, "productos.r1.json"));
  await assert.rejects(store.backupCatalog(Buffer.from("same"), "r1"), /BACKUP_INTEGRITY/);
  assert.equal(await fs.readFile(target, "utf8"), "same");
});

test("backup location and retention are configurable and cannot point into the known Dropbox root", () => {
  const env = { PRODUCTOS_WEB_ATTACHMENT: "Reporte2.xlsx", EXCEL_CATEGORIAS_PATH: "/categories.xlsx", PRODUCTOS_WEB_PYTHON: "/venv/python" };
  assert.equal(readCatalogConfig(env).backupKeep, 20);
  const config = readCatalogConfig({ ...env, PRODUCTOS_WEB_CATALOG_BACKUP_DIR: "storage/custom-backups", PRODUCTOS_WEB_CATALOG_BACKUP_KEEP: "7" });
  assert.equal(config.backupDir, path.resolve("storage/custom-backups")); assert.equal(config.backupKeep, 7);
  for (const keep of ["0", "-1", "1.5", "invalid", "10001"]) assert.throws(() => readCatalogConfig({ ...env, PRODUCTOS_WEB_CATALOG_BACKUP_KEEP: keep }), /BACKUP_CONFIG_INVALID/);
  assert.throws(() => readCatalogConfig({ ...env, URL_DROPBOX: path.resolve("storage/dropbox"), PRODUCTOS_WEB_CATALOG_BACKUP_DIR: path.resolve("storage/dropbox/backups") }), /BACKUP_IN_DROPBOX/);
});
