import cron from "node-cron";
import { readConfig, fault } from "./report.config.js";
import { createExchangeSource } from "./report.exchange.js";
import { ReportService } from "./report.service.js";
import { ReportRepository } from "./report.repository.js";
import { ReportDropbox } from "./report.dropbox.js";
import { CatalogReportService } from "./catalog.service.js";
import { readCatalogConfig } from "./catalog.config.js";

export async function buildService(env = process.env) {
  if (env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw fault("REPORT_TLS_REQUIRED");
  const config = readConfig(env);
  const catalogConfig = env.PRODUCTOS_WEB_CATALOG_ENABLED === "true" ? readCatalogConfig(env) : null;
  const source = createExchangeSource(catalogConfig ? { ...config, filename: catalogConfig.filename,
    subjects: catalogConfig.subjects, datedAttachmentPrefix: catalogConfig.datedAttachmentPrefix } : config, { env });
  const { pool } = await import("../../../dboperacion_pg.js");
  if (catalogConfig) return new CatalogReportService({ config, catalogConfig, source,
    repository: new ReportRepository(pool), dropbox: new ReportDropbox({ env }) });
  return new ReportService({ config, source, repository: new ReportRepository(pool),
    dropbox: config.dryRun ? null : new ReportDropbox({ env }) });
}

export async function startReportScheduler(env = process.env) {
  if (env.PRODUCTOS_WEB_ENABLED !== "true" || ![undefined, "", "0"].includes(env.NODE_APP_INSTANCE)) return null;
  const expression = env.PRODUCTOS_WEB_CRON || "*/5 * * * *";
  if (!cron.validate(expression)) throw fault("REPORT_CRON_INVALID");
  if (env.NODE_TLS_REJECT_UNAUTHORIZED === "0") throw fault("REPORT_TLS_REQUIRED");
  const service = await buildService(env);
  const task = cron.createTask(expression, () => service.run().catch(() => {}), {
    timezone: "America/Argentina/Buenos_Aires", noOverlap: true, name: "productos-web-report",
  });
  task.start();
  console.info("[productos-web-report]", { event: "scheduler_started", instance: env.NODE_APP_INSTANCE || "single",
    cron: expression, timezone: "America/Argentina/Buenos_Aires", catalog: env.PRODUCTOS_WEB_CATALOG_ENABLED === "true",
    ...(service instanceof CatalogReportService ? { backupLocation: "local", backupDir: service.backupStore.directory, backupKeep: service.backupStore.keep } : {}),
    dryRun: env.PRODUCTOS_WEB_DRY_RUN !== "false" });
  return task;
}
