import assert from "node:assert/strict";
import test from "node:test";
import { syncDropboxVectorStore, startDropboxVectorStoreScheduler } from "./vector-store-sync.js";

const filenames = ["faq.md", "nimat_conocimiento_general.md", "productos.json"];

function setup() {
  const hashes = new Map(filenames.map((name) => [name, `hash-${name}`]));
  const stored = new Map(filenames.map((name) => [`legacy-${name}`, { id: `legacy-${name}`, status: "completed" }]));
  const names = new Map(filenames.map((name) => [`legacy-${name}`, name]));
  const failed = new Set();
  const events = [];
  const errors = [];
  let upload = 0;
  const openai = {
    files: {
      retrieve: async (id) => ({ filename: names.get(id) }),
      create: async ({ file }) => {
        const id = `file-${++upload}`;
        names.set(id, file.name);
        events.push(["upload", file.name]);
        assert.equal(await file.text(), `contenido ${file.name}`);
        return { id };
      },
      delete: async (id) => names.delete(id),
    },
    vectorStores: { files: {
      list: async function* () { yield* [...stored.values()]; },
      create: async (_, { file_id: id, attributes }) => {
        const file = { id, attributes, status: "in_progress" };
        stored.set(id, file);
        return file;
      },
      poll: async (_, id) => {
        const file = stored.get(id);
        const name = names.get(id);
        events.push(["poll", name]);
        file.status = failed.has(name) ? "failed" : "completed";
        return file;
      },
      delete: async (id) => { events.push(["detach", id]); stored.delete(id); },
    } },
  };
  const dropbox = {
    metadata: async (path) => {
      const name = path.replace("/NIMAT/V2/", "");
      assert.ok(hashes.has(name));
      return { ".tag": "file", size: 1, rev: hashes.get(name), content_hash: hashes.get(name) };
    },
    download: async (path, revision) => {
      const name = path.replace("/NIMAT/V2/", "");
      assert.equal(revision, hashes.get(name));
      return Buffer.from(`contenido ${name}`);
    },
  };
  const config = { openai, dropbox, vectorStoreId: "vs_test", folder: "/NIMAT/V2",
    logger: { info() {}, error: (...args) => errors.push(args) } };
  return { config, hashes, stored, failed, events, errors };
}

test("indexa una vez y vuelve a subir sólo el archivo cuyo contenido cambió", async () => {
  const { config, hashes, events } = setup();
  assert.deepEqual(await syncDropboxVectorStore(config), filenames);
  assert.deepEqual(events.slice(0, 3), [
    ["upload", "faq.md"], ["poll", "faq.md"], ["detach", "legacy-faq.md"],
  ]);
  events.length = 0;
  assert.deepEqual(await syncDropboxVectorStore(config), []);
  assert.deepEqual(events, []);

  hashes.set("productos.json", "new-products");
  assert.deepEqual(await syncDropboxVectorStore(config), ["productos.json"]);
  assert.deepEqual(events, [
    ["upload", "productos.json"], ["poll", "productos.json"], ["detach", "file-3"],
  ]);
});

test("un error de indexación conserva el archivo anterior y permite actualizar los demás", async () => {
  const { config, failed, stored, errors } = setup();
  failed.add("faq.md");
  assert.deepEqual(await syncDropboxVectorStore(config), filenames.slice(1));
  assert.ok(stored.has("legacy-faq.md"));
  assert.ok(!stored.has("file-1"));
  assert.equal(errors.length, 1);

  failed.clear();
  assert.deepEqual(await syncDropboxVectorStore(config), ["faq.md"]);
  assert.ok(!stored.has("legacy-faq.md"));
});

test("el cron se omite sin vector store, al desactivarlo o en instancias secundarias", () => {
  assert.equal(startDropboxVectorStoreScheduler({}), null);
  assert.equal(startDropboxVectorStoreScheduler({ OPENAI_DROPBOX_SYNC_ENABLED: "false", VECTOR_STORE_ID_V2: "vs_test" }), null);
  assert.equal(startDropboxVectorStoreScheduler({ OPENAI_DROPBOX_SYNC_ENABLED: "true", NODE_APP_INSTANCE: "1" }), null);
});
