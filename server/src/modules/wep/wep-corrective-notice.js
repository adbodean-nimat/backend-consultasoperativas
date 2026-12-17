import wepPostgresPool from "./wep-postgres.js";
import wepSettings from "./wep-settings.service.js";
import { testRecipient, withNotificationRouting } from "./wep-notification-context.js";
import { requireStopOrder, resolveStopOrders } from "./wep-stop-orders.util.js";
import { enviarTemplateAvisoCorrectivo } from "../../services/whatsapp.service.js";

export function correctiveNoticeEnabled(env = process.env) {
  return Boolean(env.WEP_WHATSAPP_TEMPLATE_CORRECTIVO?.trim());
}

// Se llama dentro de la misma transacción que registra la no entrega.
export async function queueCorrectiveNotice(client, deliveryIds) {
  if (!correctiveNoticeEnabled() || !deliveryIds.length) return;
  await client.query(
    `WITH affected AS (
       SELECT id, nota_pedido_numero FROM public.entregas
       WHERE id = ANY($1::bigint[])
     ), candidates AS (
       SELECT n.id, n.metadata::jsonb AS metadata,
              array_agg(a.id ORDER BY a.id) AS entregas,
              string_agg(DISTINCT a.nota_pedido_numero::text, ', '
                ORDER BY a.nota_pedido_numero::text) AS pedidos
       FROM public.notificaciones n
       JOIN affected a ON (n.metadata::jsonb->'correctivoEntregas') ? a.id::text
       WHERE n.tipo = 'EN_CAMINO' AND n.estado = 'ENVIADO'
         AND n.message_id IS NOT NULL
         AND n.metadata->>'correctivoDestino' ~ '^[1-9][0-9]{7,14}$'
         AND a.nota_pedido_numero::text ~ '^[0-9]+$'
       GROUP BY n.id, n.metadata::jsonb
     )
     INSERT INTO public.wep_avisos_correctivos
       (aviso_id, entregas, pedidos, telefono, telefono_prueba)
     SELECT id, entregas, pedidos, metadata->>'correctivoDestino',
            metadata->>'correctivoPrueba'
     FROM candidates
     ON CONFLICT (aviso_id, entregas) DO NOTHING`,
    [deliveryIds],
  );
}

export class WepCorrectiveNoticeWorker {
  constructor({ pool = wepPostgresPool, settings = wepSettings,
    send = enviarTemplateAvisoCorrectivo, logger = console } = {}) {
    Object.assign(this, { pool, settings, send, logger });
  }

  start() {
    if (!correctiveNoticeEnabled() || this.timer) return;
    const run = () => this.processNext().catch(() => {
      this.logger.error("[WEP CORRECTIVO] Error procesando la cola de avisos");
    });
    this.timer = setInterval(run, 10_000);
    this.timer.unref();
    void run();
  }

  async processNext() {
    // Un envío sin resultado confirmado no puede repetirse con seguridad.
    await this.pool.query(`UPDATE public.wep_avisos_correctivos
      SET estado = 'INCIERTO', error_codigo = 'ENVIO_INTERRUMPIDO'
      WHERE estado = 'ENVIANDO' AND actualizado_at < NOW() - INTERVAL '5 minutes'`);
    const { rows: [job] } = await this.pool.query(`WITH next_job AS (
      SELECT id FROM public.wep_avisos_correctivos
      WHERE estado = 'PENDIENTE' AND proximo_intento_at <= NOW()
      ORDER BY proximo_intento_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE public.wep_avisos_correctivos q
    SET estado = 'ENVIANDO', intentos = intentos + 1, actualizado_at = NOW()
    FROM next_job WHERE q.id = next_job.id RETURNING q.*`);
    if (!job) return;

    let sent;
    try {
      const { pedidoPrincipal } = resolveStopOrders(
        (job.pedidos ?? "").split(",").map((numero) => ({ nota_pedido_numero: numero })),
      );
      const pedido = requireStopOrder(pedidoPrincipal);
      sent = await withNotificationRouting(this.settings, () => {
        if (testRecipient() !== job.telefono_prueba) {
          throw Object.assign(new Error("Cambió el destinatario de prueba"), { code: "WEP_TEST_MODE_CHANGED" });
        }
        return this.send({ telefono: job.telefono, pedidoPrincipal: pedido });
      });
      if (!sent?.messageId) throw new Error("Meta no confirmó el envío");
    } catch (error) {
      const status = Number(error.status);
      const configuration = ["WEP_WHATSAPP_PAUSED", "WEP_META_NOT_CONFIGURED",
        "WEP_TEST_MODE_CHANGED", "WEP_TEST_PHONE_INVALID"].includes(error.code);
      const invalidOrder = error.code === "PEDIDO_NO_DISPONIBLE";
      const rejected = status >= 400 && status < 500 && status !== 408;
      const state = (configuration || status === 429) && job.intentos < 5 ? "PENDIENTE"
        : configuration || rejected || invalidOrder ? "ERROR" : "INCIERTO";
      const code = configuration || invalidOrder ? error.code : rejected ? `META_HTTP_${status}` : "ENVIO_SIN_CONFIRMAR";
      await this.pool.query(`UPDATE public.wep_avisos_correctivos
        SET estado = $2, error_codigo = $3, actualizado_at = NOW(),
            proximo_intento_at = NOW() + INTERVAL '2 minutes'
        WHERE id = $1 AND estado = 'ENVIANDO'`, [job.id, state, code]);
      return;
    }

    await this.pool.query(`UPDATE public.wep_avisos_correctivos
      SET estado = 'ENVIADO', message_id = $2, error_codigo = NULL,
          enviado_at = NOW(), actualizado_at = NOW()
      WHERE id = $1 AND estado = 'ENVIANDO'`, [job.id, sent.messageId]);
  }
}

export default new WepCorrectiveNoticeWorker();
