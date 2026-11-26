import { fileURLToPath } from "node:url";
import { runExchangeWorker } from "./report.exchange.js";
import { flag, utcDate } from "./catalog.report.js";
import { fault } from "./report.config.js";

const POLICY = fileURLToPath(new URL("./catalog_policy_worker.py", import.meta.url));
export async function commercialProjection(rows, python) {
  if (!python) throw fault("REPORT_CATALOG_PYTHON_REQUIRED");
  const input = rows.map(row => {
    const normalized = { ...row };
    for (const field of ["Published", "VisibleIndividually", "Deleted", "SubjectToAcl", "LimitedToStores", "CallForPrice", "DisableBuyButton", "UseMultipleWarehouses"]) normalized[field] = flag(row[field]);
    for (const field of ["ExportadoUtc", "AvailableStartDateTimeUtc", "AvailableEndDateTimeUtc"]) normalized[field] = row[field] == null ? null : utcDate(row[field]);
    return normalized;
  });
  const result = await runExchangeWorker(python, { rows: input }, { workerPath: POLICY });
  if (!Array.isArray(result)) throw fault("REPORT_CATALOG_POLICY_FAILED");
  const map = new Map();
  for (const row of result) {
    if (map.has(row.productId) || !Number.isSafeInteger(row.productId)) throw fault("REPORT_CATALOG_POLICY_FAILED");
    for (const field of ["m2_por_caja", "precio_por_m2", "precio_final_outlet"]) {
      if (row[field] !== null && (typeof row[field] !== "number" || !Number.isFinite(row[field]) || row[field] < 0 || (field === "m2_por_caja" && row[field] === 0))) throw fault("REPORT_CATALOG_POLICY_FAILED");
    }
    map.set(row.productId, { m2_por_caja: row.m2_por_caja, precio_por_m2: row.precio_por_m2, precio_final_outlet: row.precio_final_outlet, stock: row.stock });
  }
  return map;
}
