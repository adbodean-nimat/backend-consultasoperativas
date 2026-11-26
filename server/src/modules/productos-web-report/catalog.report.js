import xlsx from "xlsx";
import { createHash } from "node:crypto";
import { validateReport, validateXlsxContainer } from "./report.validator.js";
import { fault } from "./report.config.js";

export const CATALOG_PATH = "/NIMAT/V2/productos.json";
export const COMPLETE_COLUMNS = ["ProductId", "ProductName", "Sku", "Published", "Deleted",
  "VisibleIndividually", "Price", "CallForPrice", "ExportadoUtc", "url", "imageUrl",
  "Categorias", "Atributos", "DescuentosDirectos", "Slugs"];
export const sourceHash = buffer => createHash("sha256").update(buffer).digest("hex");

export function utcDate(value) {
  // Excel serial dates in this report are explicitly UTC, never host local time.
  const milliseconds = typeof value === "number" ? Math.round((value - 25569) * 86400000)
    : typeof value === "string" && /(Z|[+-]\d{2}:\d{2})$/.test(value) ? Date.parse(value) : NaN;
  if (!Number.isFinite(milliseconds)) throw fault("REPORT_CATALOG_DATE_INVALID");
  return new Date(milliseconds).toISOString();
}

export function flag(value) {
  if ([true, "TRUE", "true", 1].includes(value)) return true;
  if ([false, "FALSE", "false", 0].includes(value)) return false;
  throw fault("REPORT_CATALOG_BOOLEAN_INVALID");
}

export function jsonList(value) {
  if (value === null || value === undefined || value === "") return [];
  let list;
  try { list = typeof value === "string" ? JSON.parse(value) : value; }
  catch { throw fault("REPORT_CATALOG_CELL_JSON_INVALID"); }
  if (!Array.isArray(list) || list.some(v => !v || typeof v !== "object" || Array.isArray(v))) throw fault("REPORT_CATALOG_CELL_JSON_INVALID");
  return list;
}

export function readCompleteReport(buffer, { minRows = 1, maxBytes = 20 * 1024 * 1024, now = Date.now() } = {}) {
  validateXlsxContainer(buffer, maxBytes);
  let book;
  try { book = xlsx.read(buffer, { type: "buffer" }); }
  catch { throw fault("REPORT_XLSX_UNREADABLE"); }
  const matches = book.SheetNames.filter(name => {
    const [header = []] = xlsx.utils.sheet_to_json(book.Sheets[name], { header: 1, range: 0, blankrows: false });
    return COMPLETE_COLUMNS.every(column => header.includes(column));
  });
  if (!matches.length) {
    const legacy = book.SheetNames.some(name => {
      const [header = []] = xlsx.utils.sheet_to_json(book.Sheets[name], { header: 1, range: 0, blankrows: false });
      return header.length === 7 && ["Id", "Sku", "Name", "FullDescription", "imageUrl", "url", "Especificaciones"].every(c => header.includes(c));
    });
    if (legacy) throw fault("REPORT_LEGACY_URL_REPORT");
  }
  if (matches.length !== 1) throw fault("REPORT_COMPLETE_HEADERS_INVALID");
  const sheet = matches[0];
  validateReport(buffer, { sheet, columns: COMPLETE_COLUMNS, requiredValues: ["ProductId", "ProductName", "ExportadoUtc"], minRows, maxBytes });
  const rows = xlsx.utils.sheet_to_json(book.Sheets[sheet], { defval: null });
  const ids = new Map(), activeSkus = new Map(), dates = new Set(), warnings = [];
  for (const row of rows) {
    if (!Number.isSafeInteger(row.ProductId) || row.ProductId <= 0 || ids.has(row.ProductId)) throw fault("REPORT_CATALOG_ID_CONFLICT");
    ids.set(row.ProductId, row);
    if (row.Sku !== null && typeof row.Sku !== "string") throw fault("REPORT_CATALOG_SKU_TYPE");
    const sku = row.Sku?.trim() || "";
    for (const field of ["Published", "Deleted", "VisibleIndividually", "CallForPrice"]) flag(row[field]);
    const active = flag(row.Published) && !flag(row.Deleted) && flag(row.VisibleIndividually);
    if (typeof row.Price !== "number" || !Number.isFinite(row.Price) || row.Price < 0) throw fault("REPORT_CATALOG_PRICE_INVALID");
    for (const field of ["Categorias", "Atributos", "DescuentosDirectos", "Slugs"]) jsonList(row[field]);
    if (active && sku) {
      if (activeSkus.has(sku)) throw fault("REPORT_CATALOG_SKU_CONFLICT");
      activeSkus.set(sku, row.ProductId);
      checkUrl(row.url, "product");
      if (row.imageUrl) checkUrl(row.imageUrl, "image");
      else warnings.push({ code: "SOURCE_IMAGE_ABSENT", productId: row.ProductId, sku });
      const slugs = jsonList(row.Slugs).filter(s => s.EntityId === row.ProductId && s.EntityName === "Product" && flag(s.IsActive) && s.LanguageId === 0);
      if (slugs.length !== 1 || decodeURIComponent(new URL(row.url).pathname).replace(/^\/+|\/+$/g, "") !== slugs[0].Slug) throw fault("REPORT_CATALOG_SLUG_CONFLICT");
    }
    if (active && !sku) warnings.push({ code: "ACTIVE_WITHOUT_SKU", productId: row.ProductId });
    dates.add(utcDate(row.ExportadoUtc));
  }
  if (dates.size !== 1) throw fault("REPORT_CATALOG_MIXED_EXPORT_DATES");
  const [exportedAt] = dates;
  if (Date.parse(exportedAt) > now + 5 * 60000) throw fault("REPORT_CATALOG_FUTURE_EXPORT");
  const skus = new Map();
  for (const row of rows) if (row.Sku?.trim()) {
    if (skus.has(row.Sku.trim())) warnings.push({ code: "SOURCE_DUPLICATE_SKU", productId: row.ProductId, sku: row.Sku.trim() });
    skus.set(row.Sku.trim(), row.ProductId);
  }
  return { rows, exportedAt, sourceHash: sourceHash(buffer), ids, activeSkus, warnings, sheet };
}

function checkUrl(value, kind) {
  let url;
  try { url = new URL(value); } catch { throw fault("REPORT_CATALOG_URL_INVALID"); }
  const hosts = kind === "product" ? ["www.nimat.com.ar", "nimat.com.ar"] : ["www.nimat.com.ar", "nimat.com.ar", "i.aw.uy"];
  if (url.protocol !== "https:" || !hosts.includes(url.hostname) || url.username || url.password || (url.hostname === "i.aw.uy" && !url.pathname.startsWith("/nimat/"))) throw fault("REPORT_CATALOG_URL_INVALID");
}

export function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(",")}}`;
  return JSON.stringify(value);
}

export function reconcileBaseline(documents, report) {
  if (!Array.isArray(documents) || !documents.length) throw fault("REPORT_CATALOG_BASELINE_INVALID");
  const bySku = new Map(), byId = new Map(), byDocument = new Map(), warnings = [];
  const sourceSkus = new Map();
  for (const row of report.rows) if (row.Sku?.trim()) {
    const sku = row.Sku.trim();
    if (!sourceSkus.has(sku) || report.activeSkus.get(sku) === row.ProductId) sourceSkus.set(sku, row);
  }
  for (const doc of documents) {
    const meta = doc?.metadata, sku = meta?.sku;
    if (typeof doc?.id !== "string" || typeof doc.content !== "string" || typeof sku !== "string" || !sku.trim() || sku !== sku.trim()) throw fault("REPORT_CATALOG_BASELINE_INVALID");
    const previous = bySku.get(sku);
    if ((previous && canonical(previous) !== canonical(doc)) || (byDocument.has(doc.id) && byDocument.get(doc.id) !== sku)) throw fault("REPORT_CATALOG_BASELINE_CONFLICT");
    if (previous) warnings.push({ code: "IDENTICAL_BASELINE_DUPLICATE", sku });
    if (!meta.exportado_utc) warnings.push({ code: "BASELINE_MISSING_EXPORT_DATE", sku });
    const productId = meta.productId;
    if (productId !== undefined && (!Number.isSafeInteger(productId) || (byId.has(productId) && byId.get(productId).metadata.sku !== sku))) throw fault("REPORT_CATALOG_BASELINE_CONFLICT");
    const row = productId === undefined ? sourceSkus.get(sku) : report.ids.get(productId);
    if (!row) throw fault("REPORT_CATALOG_PARTIAL_SOURCE");
    const tombstone = productId !== undefined && !row.Sku?.trim()
      && (flag(row.Deleted) || !flag(row.Published) || !flag(row.VisibleIndividually));
    if (row.Sku?.trim() !== sku && !tombstone) throw fault("REPORT_CATALOG_ID_SKU_CONFLICT");
    bySku.set(sku, doc); byDocument.set(doc.id, sku);
    if (productId !== undefined) byId.set(productId, doc);
  }
  return { bySku, byId, warnings };
}
