import assert from "node:assert/strict";
import test from "node:test";
import { queueCorrectiveNotice, WepCorrectiveNoticeWorker } from "./wep-corrective-notice.js";

test("encola únicamente correcciones de avisos previos confirmados y deduplica el conjunto", async () => {
  const previous = process.env.WEP_WHATSAPP_TEMPLATE_CORRECTIVO;
  process.env.WEP_WHATSAPP_TEMPLATE_CORRECTIVO = "correctivo_test";
  try {
    const calls = [];
    await queueCorrectiveNotice({ query: async (...args) => calls.push(args) }, [101, 102]);
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0][1], [[101, 102]]);
    assert.match(calls[0][0], /n\.estado = 'ENVIADO'/);
    assert.match(calls[0][0], /correctivoEntregas/);
    assert.match(calls[0][0], /ON CONFLICT \(aviso_id, entregas\) DO NOTHING/);
  } finally {
    if (previous === undefined) delete process.env.WEP_WHATSAPP_TEMPLATE_CORRECTIVO;
    else process.env.WEP_WHATSAPP_TEMPLATE_CORRECTIVO = previous;
  }
});

function setup({ testRouting = { enabled: false }, phoneTest = null, pedidos = "102, 99, 101", send } = {}) {
  const calls = [];
  let claimed = false;
  const worker = new WepCorrectiveNoticeWorker({
    pool: {
      async query(sql, params) {
        calls.push({ sql, params });
        if (!sql.includes("SKIP LOCKED") || claimed) return { rows: [] };
        claimed = true;
        return { rows: [{ id: "1", telefono: "5491112345678", telefono_prueba: phoneTest, pedidos, intentos: 1 }] };
      },
    },
    settings: { async runtime() { return { config: { meta: { testRouting } } }; } },
    send,
  });
  return { worker, calls };
}

test("envía al destinatario original una sola vez y registra el ID de Meta", async () => {
  const sent = [];
  const { worker, calls } = setup({ send: async (value) => {
    sent.push(value);
    return { messageId: "wamid.fake" };
  } });
  await worker.processNext();
  await worker.processNext();
  assert.deepEqual(sent, [{ telefono: "5491112345678", pedidoPrincipal: "99" }]);
  assert.ok(calls.some(({ sql, params }) => sql.includes("estado = 'ENVIADO'") && params[1] === "wamid.fake"));
});

for (const [name, error, expected] of [
  ["429", Object.assign(new Error(), { status: 429 }), "PENDIENTE"],
  ["timeout", new Error("timeout"), "INCIERTO"],
  ["408", Object.assign(new Error(), { status: 408 }), "INCIERTO"],
  ["400", Object.assign(new Error(), { status: 400 }), "ERROR"],
]) {
  test(`registra ${expected} tras ${name}`, async () => {
    const { worker, calls } = setup({ send: async () => { throw error; } });
    await worker.processNext();
    assert.equal(calls.at(-1).params[1], expected);
  });
}

test("registra error sin enviar cuando la cola no tiene un número de pedido válido", async () => {
  const { worker, calls } = setup({
    pedidos: "sin número",
    send: async () => assert.fail("No se debe enviar una corrección sin pedido"),
  });
  await worker.processNext();
  assert.deepEqual(calls.at(-1).params, ["1", "ERROR", "PEDIDO_NO_DISPONIBLE"]);
});

test("no envía si cambió el modo de prueba desde el aviso original", async () => {
  const { worker, calls } = setup({
    phoneTest: "5491112345678",
    send: async () => assert.fail("No se debe enviar a otro destinatario"),
  });
  await worker.processNext();
  assert.deepEqual(calls.at(-1).params, ["1", "PENDIENTE", "WEP_TEST_MODE_CHANGED"]);
});
