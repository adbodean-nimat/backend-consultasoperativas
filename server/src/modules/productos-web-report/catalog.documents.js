import { construirArbolCategorias, enriquecerProductos, mergeTokens, extractHardTokensFromName,
  extraerFichaTecnicaUrl, extraerManualUrl } from "../../../sync-productos-categorias.v2.js";
import { flag, jsonList, reconcileBaseline } from "./catalog.report.js";
import { fault } from "./report.config.js";

// Category URLs, category hierarchy, document IDs, technical sheets, manuals and
// search tokens follow the existing backend. Commercial values are provided by
// the chatbot export policy, never derived from the old catalog price.
export function buildDocuments(report, baseline, categories, commercial) {
  const index = reconcileBaseline(baseline, report);
  const { mapa } = construirArbolCategorias(categories);
  const documents = [], warnings = [...report.warnings, ...index.warnings];
  for (const row of report.rows) {
    if (!flag(row.Published) || flag(row.Deleted) || !flag(row.VisibleIndividually) || !row.Sku?.trim()) continue;
    if (!flag(row.CallForPrice) && row.Price <= 0) continue;
    // The exporter also filters ACL/store restrictions and availability dates.
    if (!commercial.has(row.ProductId)) continue;
    const sku = row.Sku.trim(), old = index.bySku.get(sku), previous = old?.metadata || {};
    const memberships = jsonList(row.Categorias);
    // Category entries must belong to this product; otherwise enrichment could
    // silently copy another product's links or tags.
    if (memberships.some(c => c.ProductId !== row.ProductId)) throw fault("REPORT_CATALOG_CATEGORY_CONFLICT");
    const [product] = enriquecerProductos([{ categorias: memberships.map(c => `${c.CategoryId}|${c.DisplayOrder || 0}`).join(";") }], mapa);
    const candidates = product.categorias_completas.sort((a, b) => b.ruta.split(" > ").length - a.ruta.split(" > ").length);
    const category = candidates[0];
    if (!category) throw fault("REPORT_CATALOG_CATEGORY_MISSING");
    const outlet = memberships.some(c => String(c.Name).trim().toLowerCase().includes("outlet"));
    const name = row.ProductName.trim().replaceAll("*", "");
    const hard = extractHardTokensFromName(name);
    const tags = new Set(previous.tags || []);
    if (!outlet) tags.delete("outlet");
    for (const c of candidates) mergeTokens(tags, c.nombre, c.ruta);
    const manufacturers = jsonList(row.Fabricantes);
    if (manufacturers.some(m => m.ProductId !== row.ProductId)) throw fault("REPORT_CATALOG_MANUFACTURER_CONFLICT");
    const brand = manufacturers.map(m => m.Name).filter(Boolean).join(", ");
    mergeTokens(tags, name, brand, category.ruta);
    if (outlet) tags.add("outlet");
    for (const t of hard) tags.delete(t);
    const description = typeof row.FullDescription === "string" ? row.FullDescription : "";
    const specifications = jsonList(row.Especificaciones).filter(s => flag(s.ShowOnProductPage))
      .map(s => `${s.Atributo}: ${s.CustomValue || s.Opcion || ""}`).join(" | ");
    const prices = commercial.get(row.ProductId);
    if (!prices) throw fault("REPORT_CATALOG_COMMERCIAL_MISSING");
    const metadata = {
      ...previous, activo: true, productId: row.ProductId, sku, nombre: name,
      descripcion: description, especificaciones: specifications,
      ficha_tecnica_url: extraerFichaTecnicaUrl(description) || previous.ficha_tecnica_url || null,
      manual_url: extraerManualUrl(description) || previous.manual_url || null,
      marca: brand, outlet, categoria: category.ruta, categoria_root: category.ruta.split(" > ")[0],
      categoria_path: category.ruta.split(" > "), url_categoria: `https://www.nimat.com.ar/${category.slug}`,
      precio: flag(row.CallForPrice) ? null : row.Price,
      stock: Number(row.StockQuantity) > 0, peso_kg: row.Weight ?? null,
      url: row.url, imageUrl: row.imageUrl || null, tags: [...tags], hard_tokens: hard,
      exportado_utc: report.exportedAt, call_for_price: flag(row.CallForPrice),
      descuentos_directos: jsonList(row.DescuentosDirectos), ...prices,
    };
    // Protect link/price semantics from accidental policy output overrides.
    metadata.precio = flag(row.CallForPrice) ? null : row.Price;
    metadata.url = row.url; metadata.imageUrl = row.imageUrl || null;
    const content = [
      `Nombre: ${name}`, brand && `Marca: ${brand}`, specifications && `Especificaciones: ${specifications}`,
      `SKU: ${sku}`, `Categoría: ${metadata.categoria}`, `Rubro: ${metadata.categoria_root}`,
      metadata.peso_kg > 0 && `Peso: ${metadata.peso_kg} kg`,
      metadata.precio === null ? "Precio: consultar" : `Precio: ${metadata.precio} ARS`,
      metadata.precio_final_outlet !== null && `Precio final por caja Outlet: ${metadata.precio_final_outlet} ARS`,
      metadata.m2_por_caja !== null && `m² por caja: ${metadata.m2_por_caja}`,
      metadata.precio_por_m2 !== null && `Precio por m²: ${metadata.precio_por_m2} ARS`,
      `Stock: ${metadata.stock ? "sí" : "no"}`, `Tags: ${metadata.tags.slice(0, 40).join(", ")}`,
      `Outlet: ${outlet ? "sí" : "no"}`, metadata.ficha_tecnica_url && `Ficha técnica: ${metadata.ficha_tecnica_url}`,
      metadata.manual_url && `Manual: ${metadata.manual_url}`, `URL: ${row.url}`,
    ].filter(v => v !== false && v !== null && v !== "").join("\n");
    documents.push({ id: old?.id || `prod_${sku.replace(/[^a-z0-9]+/g, "_")}`, content, metadata });
  }
  documents.sort((a, b) => a.metadata.sku.localeCompare(b.metadata.sku));
  if (!documents.length || new Set(documents.map(d => d.id)).size !== documents.length) throw fault("REPORT_CATALOG_OUTPUT_INVALID");
  return { documents, warnings };
}
