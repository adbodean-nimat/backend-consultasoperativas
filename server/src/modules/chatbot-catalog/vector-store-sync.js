import cron from "node-cron";
import OpenAI, { toFile } from "openai";
import { ReportDropbox } from "../productos-web-report/report.dropbox.js";

const filenames = ["faq.md", "nimat_conocimiento_general.md", "productos.json"];

async function ignoreNotFound(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error.status !== 404) throw error;
  }
}

async function listManagedFiles(openai, vectorStoreId) {
  const byName = new Map(filenames.map((name) => [name, []]));
  for await (const file of openai.vectorStores.files.list(vectorStoreId)) {
    const name =
      file.attributes?.nimat_dropbox_filename ??
      (await ignoreNotFound(() => openai.files.retrieve(file.id)))?.filename;
    byName.get(name)?.push(file);
  }
  return byName;
}

async function syncFile({
  dropbox,
  openai,
  vectorStoreId,
  folder,
  filename,
  existing,
}) {
  const path = `${folder}/${filename}`;
  const metadata = await dropbox.metadata(path);
  if (
    metadata[".tag"] !== "file" ||
    !metadata.rev ||
    !metadata.content_hash ||
    !metadata.size
  ) {
    throw new Error("Dropbox no devolvió los metadatos de un archivo válido");
  }

  const files = openai.vectorStores.files;
  const detach = (id) =>
    ignoreNotFound(() => files.delete(id, { vector_store_id: vectorStoreId }));
  const matching = existing.filter(
    (file) => file.attributes?.nimat_dropbox_hash === metadata.content_hash,
  );
  let current = matching.find((file) => file.status === "completed");
  const needsIndexing = !current;

  if (needsIndexing) {
    const options = { signal: AbortSignal.timeout(120_000) };
    current = matching.find((file) => file.status === "in_progress");
    if (!current) {
      for (const file of matching) await detach(file.id);
      const bytes = await dropbox.download(
        path,
        metadata.rev,
        512 * 1024 * 1024,
      );
      const uploaded = await openai.files.create(
        {
          file: await toFile(bytes, filename),
          purpose: "assistants",
        },
        options,
      );
      try {
        current = await files.create(
          vectorStoreId,
          {
            file_id: uploaded.id,
            attributes: {
              nimat_dropbox_filename: filename,
              nimat_dropbox_hash: metadata.content_hash,
            },
          },
          options,
        );
      } catch (error) {
        // Un error de red puede ocurrir después de que OpenAI haya asociado el archivo.
        if ([400, 401, 403, 404, 422].includes(error.status)) {
          await ignoreNotFound(() => openai.files.delete(uploaded.id));
        }
        throw error;
      }
    }

    if (current.status === "in_progress") {
      current = await files.poll(vectorStoreId, current.id, options);
    }
    if (current.status !== "completed") {
      await detach(current.id);
      await ignoreNotFound(() => openai.files.delete(current.id));
      throw new Error(
        `OpenAI no completó la indexación (${current.last_error?.code || current.status})`,
      );
    }
  }

  // Desvincular las versiones anteriores de este store después de indexar la nueva.
  for (const file of existing) {
    if (file.id !== current.id) await detach(file.id);
  }
  return needsIndexing;
}

export async function syncDropboxVectorStore({
  dropbox,
  openai,
  vectorStoreId,
  folder,
  logger = console,
}) {
  const existing = await listManagedFiles(openai, vectorStoreId);
  const updated = [];
  for (const filename of filenames) {
    try {
      if (
        await syncFile({
          dropbox,
          openai,
          vectorStoreId,
          folder,
          filename,
          existing: existing.get(filename),
        })
      ) {
        updated.push(filename);
        logger.info(`[dropbox-vector-store] ${filename} indexado`);
      }
    } catch (error) {
      logger.error(
        `[dropbox-vector-store] ${filename}`,
        error.status ?? error.code ?? error.message,
      );
    }
  }
  return updated;
}

export function startDropboxVectorStoreScheduler(env = process.env) {
  if (
    ![undefined, "", "0"].includes(env.NODE_APP_INSTANCE) ||
    env.OPENAI_DROPBOX_SYNC_ENABLED === "false"
  )
    return null;

  const vectorStoreId = env.VECTOR_STORE_ID_V2;
  if (!vectorStoreId && env.OPENAI_DROPBOX_SYNC_ENABLED !== "true") return null;
  if (!vectorStoreId || !env.OPENAI_API_KEY)
    throw new Error("Configurar VECTOR_STORE_ID_V2 y OPENAI_API_KEY");

  const expression = env.OPENAI_DROPBOX_SYNC_CRON;
  if (!cron.validate(expression))
    throw new Error("OPENAI_DROPBOX_SYNC_CRON inválido");

  const config = {
    vectorStoreId,
    folder: (env.OPENAI_DROPBOX_SYNC_FOLDER || "/NIMAT/V2").replace(/\/+$/, ""),
    dropbox: new ReportDropbox({ env }),
    openai: new OpenAI({ apiKey: env.OPENAI_API_KEY, timeout: 30_000 }),
  };
  const task = cron.schedule(
    expression,
    () =>
      syncDropboxVectorStore(config).catch((error) => {
        console.error(
          "[dropbox-vector-store] Falló la revisión",
          error.status ?? error.code ?? error.message,
        );
      }),
    {
      timezone: "America/Argentina/Buenos_Aires",
      noOverlap: true,
      name: "dropbox-vector-store",
    },
  );
  console.info(
    "[dropbox-vector-store] Revisión automática iniciada",
    expression,
  );
  return task;
}
