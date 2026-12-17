import dotenv from "dotenv";
dotenv.config();
import cron from "node-cron";
import { detectNewProducts } from "../services/NuevosProductosWeb.service.js";
import Pg from "../../dboperacion_pg.js";

const getAutomaticaWeb = await Pg.getActualizacionWeb2();

const DETECT_NEW_PRODUCTS_CRON_SPEC =
  getAutomaticaWeb[0].actualizacion_cron_productos_nuevos ||
  process.env.DETECT_NEW_PRODUCTS_CRON_SPEC;
const DETECT_NEW_PRODUCTS_ENABLED =
  getAutomaticaWeb[0].actualizacion_automatica_productos_nuevos ||
  process.env.DETECT_NEW_PRODUCTS_ENABLED;

const task = DETECT_NEW_PRODUCTS_ENABLED
  ? cron.createTask(
      DETECT_NEW_PRODUCTS_CRON_SPEC,
      async () => {
        try {
          console.log(
            "Ejecutando proceso de detección de nuevos productos web...",
          );
          await detectNewProducts();
        } catch (error) {
          console.error(
            "❌ Error ejecutando cron de nuevos productos web:",
            error,
          );
        }
      },
      {
        timezone: "America/Argentina/Buenos_Aires",
        noOverlap: true,
      },
    )
  : null;

if (DETECT_NEW_PRODUCTS_ENABLED) {
  console.log(
    `Cron de nuevos productos web configurado con la expresión: ${DETECT_NEW_PRODUCTS_CRON_SPEC}`,
  );
} else {
  console.log("Detección de nuevos productos web está deshabilitada.");
}

export default task;
