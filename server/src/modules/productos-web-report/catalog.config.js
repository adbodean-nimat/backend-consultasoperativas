import { CATALOG_PATH } from "./catalog.report.js";
import { fault } from "./report.config.js";

export function readCatalogConfig(env) {
  const minRows = Number(env.PRODUCTOS_WEB_COMPLETE_MIN_ROWS || 6000);
  const filename = env.PRODUCTOS_WEB_COMPLETE_ATTACHMENT || env.PRODUCTOS_WEB_ATTACHMENT;
  if (!Number.isSafeInteger(minRows) || minRows < 1 || !filename?.endsWith(".xlsx")) throw fault("REPORT_CATALOG_CONFIG_INVALID");
  if (env.PRODUCTOS_WEB_CATALOG_PATH && env.PRODUCTOS_WEB_CATALOG_PATH !== CATALOG_PATH) throw fault("REPORT_CATALOG_DESTINATION_MISMATCH");
  if (!env.EXCEL_CATEGORIAS_PATH || !env.PRODUCTOS_WEB_PYTHON) throw fault("REPORT_CATALOG_CONFIG_INVALID");
  const initialSourceHash = env.PRODUCTOS_WEB_CATALOG_INITIAL_SOURCE_HASH || "";
  if (initialSourceHash && !/^[a-f0-9]{64}$/.test(initialSourceHash)) throw fault("REPORT_CATALOG_CONFIG_INVALID");
  return { path: CATALOG_PATH, filename, minRows, categoriesPath: env.EXCEL_CATEGORIAS_PATH,
    python: env.PRODUCTOS_WEB_PYTHON, dryRun: env.PRODUCTOS_WEB_DRY_RUN !== "false",
    // An initial run must identify the reviewed current Dropbox revision.
    initialRev: env.PRODUCTOS_WEB_CATALOG_INITIAL_REV || "", initialSourceHash,
    writerConfirmed: env.PRODUCTOS_WEB_CATALOG_WRITER_CONFIRMED === "true" };
}
