import { PRODUCTOS_WEB_PROFILE } from "./report.profile.js";
export const TARGET_PATH = "/Productos Nimat Urls.xlsx";
export function fault(code) { return Object.assign(new Error(code), { code }); }
const CATALOG_STAGES = new Set(["postgres_lock", "state_load", "state_save", "dropbox_metadata", "dropbox_download",
  "baseline_validate", "ews_list", "ews_download", "report_validate", "categories_metadata", "categories_download",
  "catalog_prepare", "dropbox_backup", "dropbox_upload", "local_backup", "backup_retention"]);
const CATALOG_CAUSES = new Set(["ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND", "ECONNREFUSED", "EHOSTUNREACH",
  "ENETUNREACH", "EACCES", "EPERM", "ENOENT", "ENOSPC", "EROFS", "EDQUOT", "EMFILE", "ENFILE", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_HEADERS_TIMEOUT", "UND_ERR_SOCKET",
  "CERT_HAS_EXPIRED", "DEPTH_ZERO_SELF_SIGNED_CERT", "UNABLE_TO_VERIFY_LEAF_SIGNATURE", "SELF_SIGNED_CERT_IN_CHAIN",
  "42P01", "42703", "42501", "28P01", "28000", "3D000", "53300", "57P01", "08001", "08006"]);
const CATALOG_KINDS = new Set(["Error", "TypeError", "RangeError", "SyntaxError", "AggregateError", "AbortError", "TimeoutError", "DatabaseError", "DropboxResponseError"]);
const CATALOG_LOCATIONS = /\b(catalog\.(?:service|documents|report|commercial|backup)\.js|report\.(?:dropbox|repository|exchange)\.js|sync-productos-categorias\.v2\.js):(\d+):(\d+)/;

// Only fixed stage names, known error types/codes and numeric locations leave
// the process. Never forward messages, SDK bodies, headers, URLs or raw stacks.
export function catalogDiagnostic(value) {
  const input = value?.catalogDiagnostic;
  if (!CATALOG_STAGES.has(input?.stage)) return {};
  const result = { stage: input.stage };
  if (Number.isInteger(input.httpStatus) && input.httpStatus >= 100 && input.httpStatus <= 599) result.httpStatus = input.httpStatus;
  if (CATALOG_CAUSES.has(input.causeCode)) result.causeCode = input.causeCode;
  if (CATALOG_KINDS.has(input.kind)) result.kind = input.kind;
  if (typeof input.location === "string" && CATALOG_LOCATIONS.exec(input.location)?.[0] === input.location) result.location = input.location;
  return { catalogDiagnostic: result };
}
export function catalogFailureDiagnostic(error, stage) {
  return catalogDiagnostic({ catalogDiagnostic: { stage, httpStatus: error?.status ?? error?.response?.status,
    causeCode: CATALOG_CAUSES.has(error?.code) ? error.code : error?.cause?.code,
    kind: error?.name, location: typeof error?.stack === "string" ? CATALOG_LOCATIONS.exec(error.stack)?.[0] : undefined } });
}
// Only byte counts may cross the worker/log/CLI diagnostic boundary.
export function attachmentDiagnostic(value) {
  const sizes = value?.attachmentDiagnostic;
  if (!sizes || ![sizes.expectedBytes, sizes.receivedBytes].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 20 * 1024 * 1024)) return {};
  return { attachmentDiagnostic: { expectedBytes: sizes.expectedBytes, receivedBytes: sizes.receivedBytes } };
}
export function readConfig(env = process.env) {
  const required = (name) => { if (!env[name]?.trim()) throw fault(`MISSING_${name}`); return env[name].trim(); };
  if (env.EXCEL_URLS_PATH !== TARGET_PATH) throw fault("REPORT_DESTINATION_MISMATCH");
  const config = {
    path: TARGET_PATH,
    version: required("PRODUCTOS_WEB_EXCHANGE_VERSION"),
    protocol: required("PRODUCTOS_WEB_EXCHANGE_PROTOCOL"),
    endpoint: required("PRODUCTOS_WEB_EXCHANGE_URL"),
    auth: required("PRODUCTOS_WEB_EXCHANGE_AUTH"),
    mailbox: required("PRODUCTOS_WEB_MAILBOX"), folder: required("PRODUCTOS_WEB_FOLDER"),
    sender: required("PRODUCTOS_WEB_SENDER").toLowerCase(),
    subject: required("PRODUCTOS_WEB_SUBJECT"), filename: required("PRODUCTOS_WEB_ATTACHMENT"),
    sheet: required("PRODUCTOS_WEB_SHEET"),
    columns: JSON.parse(required("PRODUCTOS_WEB_COLUMNS")),
    profile: env.PRODUCTOS_WEB_SCHEMA_PROFILE || "",
    requiredValues: JSON.parse(env.PRODUCTOS_WEB_REQUIRED_VALUES || required("PRODUCTOS_WEB_COLUMNS")),
    minRows: Number(env.PRODUCTOS_WEB_MIN_ROWS || 1),
    ordering: env.PRODUCTOS_WEB_ORDERING || "",
    freshReportPerMessageConfirmed: env.PRODUCTOS_WEB_FRESH_REPORT_PER_MESSAGE_CONFIRMED === "true",
    initialDate: env.PRODUCTOS_WEB_DRY_RUN !== "false" ? env.PRODUCTOS_WEB_INITIAL_REPORT_AT || "1970-01-01T00:00:00Z" : required("PRODUCTOS_WEB_INITIAL_REPORT_AT"),
    initialRev: env.PRODUCTOS_WEB_DRY_RUN !== "false" ? env.PRODUCTOS_WEB_INITIAL_DROPBOX_REV || "dry-run" : required("PRODUCTOS_WEB_INITIAL_DROPBOX_REV"),
    referenceSha256: required("PRODUCTOS_WEB_REFERENCE_SHA256"),
    maxBytes: 20 * 1024 * 1024,
    dryRun: env.PRODUCTOS_WEB_DRY_RUN !== "false",
  };
  let endpoint;
  try { endpoint = new URL(config.endpoint); } catch { throw fault("REPORT_EXCHANGE_URL_INVALID"); }
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password || endpoint.hash || endpoint.search) throw fault("REPORT_EXCHANGE_URL_INVALID");
  if (!Array.isArray(config.columns) || !config.columns.length || config.columns.some(c => typeof c !== "string" || !c.trim()) || new Set(config.columns).size !== config.columns.length) throw fault("REPORT_COLUMNS_CONFIG");
  if (!Number.isFinite(Date.parse(config.initialDate)) || !/(Z|[+-]\d{2}:\d{2})$/.test(config.initialDate) || !config.filename.endsWith(".xlsx") || !Number.isSafeInteger(config.minRows) || config.minRows < 1) throw fault("REPORT_CONFIG_INVALID");
  if (!Array.isArray(config.requiredValues) || config.requiredValues.some(c => !config.columns.includes(c))) throw fault("REPORT_REQUIRED_VALUES_CONFIG");
  if (config.profile && config.profile !== PRODUCTOS_WEB_PROFILE.name) throw fault("REPORT_PROFILE_INVALID");
  if (config.profile && (config.sheet !== PRODUCTOS_WEB_PROFILE.sheet || JSON.stringify(config.columns) !== JSON.stringify(PRODUCTOS_WEB_PROFILE.columns) || JSON.stringify(config.requiredValues) !== JSON.stringify(PRODUCTOS_WEB_PROFILE.requiredValues))) throw fault("REPORT_PROFILE_CONFIG_MISMATCH");
  if (!/^[a-f0-9]{64}$/.test(config.referenceSha256)) throw fault("REPORT_REFERENCE_NOT_CONFIRMED");
  return config;
}
