import assert from "node:assert/strict";
import test from "node:test";
import { syncDropboxVectorStore, startDropboxVectorStoreScheduler } from "./vector-store-sync.js";

const filenames = [
  "faq.md",
  "nimat_conocimiento_general.md",
  "productos.json",
  "institutional-knowledge.json",
];

function setup({ withLegacyInstitutional = false } = {}) {
  const hashes = new Map(filenames.map((name) => [name, `hash-${name}`]));
  const legacy = filenames.slice(0, 3);
  const stored = new Map(legacy.map((name) => [`legacy-${name}`, { id: `legacy-${name}`, status: "completed" }]));
  const names = new Map(legacy.map((name) => [`legacy-${name}`, name]));
  if (withLegacyInstitutional) {
    const id = "legacy-institutional";
    names.set(id, "nimat_institutional_c8d06cf1a1aebeaf.json");
    stored.set(id, { id, status: "completed", attributes: { document_kind: "institutional" } });
  }
  const failed = new Set();
  const failedDeletes = new Set();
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
      delete: async (id) => {
        events.push(["delete", id]);
        if (failedDeletes.has(id)) throw Object.assign(new Error("Error temporal"), { status: 503 });
        if (!names.delete(id)) throw Object.assign(new Error("Archivo inexistente"), { status: 404 });
        stored.delete(id);
        return { id, deleted: true };
      },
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
      update: async (id, { attributes }) => {
        const file = stored.get(id);
        file.attributes = attributes;
        events.push(["update", id]);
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
  return { config, hashes, names, stored, failed, failedDeletes, events, errors };
}

test("indexa una vez y vuelve a subir sólo el archivo cuyo contenido cambió", async () => {
  const { config, hashes, names, events } = setup();
  assert.deepEqual(await syncDropboxVectorStore(config), filenames);
  assert.deepEqual(events.slice(0, 3), [
    ["upload", "faq.md"], ["poll", "faq.md"], ["delete", "legacy-faq.md"],
  ]);
  assert.ok(!names.has("legacy-faq.md"));
  events.length = 0;
  assert.deepEqual(await syncDropboxVectorStore(config), []);
  assert.deepEqual(events, []);

  hashes.set("productos.json", "new-products");
  assert.deepEqual(await syncDropboxVectorStore(config), ["productos.json"]);
  assert.deepEqual(events, [
    ["upload", "productos.json"], ["poll", "productos.json"], ["delete", "file-3"],
  ]);

  events.length = 0;
  hashes.set("institutional-knowledge.json", "new-knowledge");
  assert.deepEqual(await syncDropboxVectorStore(config), ["institutional-knowledge.json"]);
  assert.deepEqual(events, [
    ["upload", "institutional-knowledge.json"],
    ["poll", "institutional-knowledge.json"],
    ["delete", "file-4"],
  ]);
});

test("un error de indexación conserva el archivo anterior y permite actualizar los demás", async () => {
  const { config, failed, names, stored, errors } = setup();
  failed.add("faq.md");
  assert.deepEqual(await syncDropboxVectorStore(config), filenames.slice(1));
  assert.ok(stored.has("legacy-faq.md"));
  assert.ok(names.has("legacy-faq.md"));
  assert.ok(!stored.has("file-1"));
  assert.equal(errors.length, 1);

  failed.clear();
  assert.deepEqual(await syncDropboxVectorStore(config), ["faq.md"]);
  assert.ok(!stored.has("legacy-faq.md"));
});

test("reintenta borrar el archivo anterior sin volver a indexar la versión nueva", async () => {
  const { config, failedDeletes, names, stored, events, errors } = setup();
  failedDeletes.add("legacy-faq.md");
  assert.deepEqual(await syncDropboxVectorStore(config), filenames.slice(1));
  assert.equal(stored.get("file-1").status, "completed");
  assert.ok(stored.has("legacy-faq.md"));
  assert.ok(names.has("legacy-faq.md"));
  assert.equal(errors.length, 1);

  failedDeletes.clear();
  events.length = 0;
  assert.deepEqual(await syncDropboxVectorStore(config), []);
  assert.deepEqual(events, [["delete", "legacy-faq.md"]]);
  assert.ok(!names.has("legacy-faq.md"));
  assert.ok(stored.has("file-1"));
});

test("reemplaza el documento institucional anterior sólo después de indexar el de Dropbox", async () => {
  const { config, failed, names, stored, events } = setup({ withLegacyInstitutional: true });
  const filename = "institutional-knowledge.json";
  names.set("unmanaged", "nimat_institutional_aaaaaaaaaaaaaaaa.json");
  stored.set("unmanaged", { id: "unmanaged", status: "completed" });

  failed.add(filename);
  assert.deepEqual(await syncDropboxVectorStore(config), filenames.slice(0, 3));
  assert.ok(names.has("legacy-institutional"));
  assert.ok(stored.has("legacy-institutional"));

  failed.clear();
  events.length = 0;
  assert.deepEqual(await syncDropboxVectorStore(config), [filename]);
  assert.deepEqual(events, [
    ["upload", filename],
    ["poll", filename],
    ["delete", "legacy-institutional"],
  ]);
  assert.equal(stored.get("file-5").attributes.document_kind, "institutional");
  assert.ok(!names.has("legacy-institutional"));
  assert.ok(names.has("unmanaged"));
});

test("clasifica el archivo de Dropbox ya indexado antes de borrar el documento anterior", async () => {
  const { config, hashes, names, stored, events } = setup({ withLegacyInstitutional: true });
  await syncDropboxVectorStore(config);
  const file = stored.get("file-4");
  delete file.attributes.document_kind;
  names.set("legacy-institutional", "nimat_institutional_c8d06cf1a1aebeaf.json");
  stored.set("legacy-institutional", {
    id: "legacy-institutional",
    status: "completed",
    attributes: { document_kind: "institutional" },
  });

  events.length = 0;
  assert.deepEqual(await syncDropboxVectorStore(config), []);
  assert.deepEqual(events, [["update", file.id], ["delete", "legacy-institutional"]]);
  assert.equal(file.attributes.document_kind, "institutional");
  assert.equal(file.attributes.nimat_dropbox_hash, hashes.get("institutional-knowledge.json"));
});

test("el cron se omite sin vector store, al desactivarlo o en instancias secundarias", () => {
  assert.equal(startDropboxVectorStoreScheduler({}), null);
  assert.equal(startDropboxVectorStoreScheduler({ OPENAI_DROPBOX_SYNC_ENABLED: "false", VECTOR_STORE_ID_V2: "vs_test" }), null);
  assert.equal(startDropboxVectorStoreScheduler({ OPENAI_DROPBOX_SYNC_ENABLED: "true", NODE_APP_INSTANCE: "1" }), null);
});
