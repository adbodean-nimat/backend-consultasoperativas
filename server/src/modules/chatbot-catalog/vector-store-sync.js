import cron from "node-cron";
import OpenAI, { toFile } from "openai";
import { ReportDropbox } from "../productos-web-report/report.dropbox.js";

const institutionalFilename = "institutional-knowledge.json";
const legacyInstitutionalName = /^nimat_institutional_[a-f0-9]{16}\.json$/;
const filenames = [
  "faq.md",
  "nimat_conocimiento_general.md",
  "productos.json",
  institutionalFilename,
];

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
    const filename =
      file.attributes?.nimat_dropbox_filename ??
      (await ignoreNotFound(() => openai.files.retrieve(file.id)))?.filename;
    const source = file.attributes?.document_kind === "institutional" &&
      legacyInstitutionalName.test(filename)
      ? institutionalFilename
      : filename;
    byName.get(source)?.push(file);
  }
  return byName;
}

async function deleteIndexedFile(openai, vectorStoreId, fileId) {
  // Si falla el borrado global, el vínculo permite reintentar en el próximo cron.
  const result = await ignoreNotFound(() => openai.files.delete(fileId));
  if (result) {
    if (!result.deleted) throw new Error("OpenAI no confirmó la eliminación del archivo");
    return;
  }
  await ignoreNotFound(() =>
    openai.vectorStores.files.delete(fileId, { vector_store_id: vectorStoreId }),
  );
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
  const isInstitutional = filename === institutionalFilename;
  const matching = existing.filter(
    (file) => file.attributes?.nimat_dropbox_hash === metadata.content_hash,
  );
  let current = matching.find((file) => file.status === "completed");
  const needsIndexing = !current;

  if (needsIndexing) {
    const options = { signal: AbortSignal.timeout(120_000) };
    current = matching.find((file) => file.status === "in_progress");
    if (!current) {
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
              ...(isInstitutional ? { document_kind: "institutional" } : {}),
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
      await deleteIndexedFile(openai, vectorStoreId, current.id);
      throw new Error(
        `OpenAI no completó la indexación (${current.last_error?.code || current.status})`,
      );
    }
  }

  if (isInstitutional && current.attributes?.document_kind !== "institutional") {
    await files.update(current.id, {
      vector_store_id: vectorStoreId,
      attributes: { ...current.attributes, document_kind: "institutional" },
    });
  }

  // El archivo anterior sigue disponible hasta que la nueva versión esté indexada.
  for (const file of existing) {
    if (file.id !== current.id) await deleteIndexedFile(openai, vectorStoreId, file.id);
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
