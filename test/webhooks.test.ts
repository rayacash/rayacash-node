import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";

import {
  DedicatedAccount,
  DedicatedAccountTransfer,
  Event,
  type EventType,
  IdentityVerification,
  Invoice,
  Payment,
  PspCustomer,
  PspDocumentRequest,
  PspTransfer,
  RayaObject,
  SignatureVerificationError,
  Webhook,
  WebhookSignature,
} from "../src/index.ts";
import { timing } from "../src/retry.ts";
import {
  DEDICATED_ACCOUNT_ACTIVE,
  DEDICATED_ACCOUNT_CLOSED,
  DEDICATED_ACCOUNT_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_USED,
  DEDICATED_TRANSFER_RECEIVED,
  DEDICATED_TRANSFER_RECEIVED_ID,
  DEDICATED_TRANSFER_RETURNED,
  EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE,
  EVENT_DEDICATED_TRANSFER_RECEIVED,
  EVENT_INVOICE_ISSUED,
  EVENT_PAYMENT_SUCCEEDED,
  EVENT_PSP_TRANSFER_RECEIVED,
  EVENT_SANDBOX_PAYMENT_SUCCEEDED,
  EVENT_VERIFICATION_VERIFIED,
  INVOICE_FAILED,
  INVOICE_ISSUED,
  INVOICE_REJECTED,
  MERCHANT_ID,
  PAYMENT_OPEN_PENDING,
  PAYMENT_OPEN_SUCCEEDED,
  PAYMENT_WITH_MERCHANT,
  PSP_CUSTOMER_ACTIVE,
  PSP_CUSTOMER_BLOCKED,
  PSP_CUSTOMER_CLOSED,
  PSP_CUSTOMER_FAILED,
  PSP_CUSTOMER_REJECTED,
  PSP_CUSTOMER_WITH_BALANCE,
  PSP_DOCUMENT_REQUEST,
  PSP_TRANSFER_INBOUND,
  PSP_TRANSFER_OUTBOUND_COMPLETED,
  PSP_TRANSFER_OUTBOUND_PENDING,
  VERIFICATION_CANCELED,
  VERIFICATION_DECLINED,
  VERIFICATION_PENDING,
  VERIFICATION_VERIFIED,
  WEBHOOK_OLD_SECRET,
  WEBHOOK_OLD_SIGNATURE,
  WEBHOOK_SECRET,
  WEBHOOK_SIGNATURE,
  WEBHOOK_TEST_BODY,
  WEBHOOK_TEST_TIMESTAMP,
} from "./fixtures.ts";
import { isolate, thrown } from "./helpers.ts";

isolate();

const T = WEBHOOK_TEST_TIMESTAMP;
const HEADER = `t=${T},v1=${WEBHOOK_SIGNATURE}`;
const verify = WebhookSignature.verifyHeader;
// Para pasar lo que pasaría alguien desde JavaScript, sin tipos.
const untypedVerify = verify as (...args: unknown[]) => unknown;
const untypedGenerate = WebhookSignature.generateHeader as (...args: unknown[]) => string;

beforeEach(() => {
  timing.now = () => T; // el reloj, congelado en el t del vector
});

test("los vectores publicados", () => {
  assert.equal(
    WebhookSignature.computeSignature(WEBHOOK_TEST_BODY, WEBHOOK_SECRET, T),
    WEBHOOK_SIGNATURE,
  );
  assert.equal(
    WebhookSignature.computeSignature(WEBHOOK_TEST_BODY, WEBHOOK_OLD_SECRET, T),
    WEBHOOK_OLD_SIGNATURE,
  );
  assert.equal(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET), true);
});

test("el vector de api.md con un reloj real", () => {
  timing.now = () => 2_000_000_000;
  // El t del vector es viejo: para probarlo, la doc pide saltear el chequeo de los 5 minutos.
  assert.equal(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, null), true);
  const error = thrown(() => verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET));
  assert.ok(error instanceof SignatureVerificationError);
  assert.match(error.message, /de tu reloj/);
});

test("durante una rotación llegan dos firmas", () => {
  const header = `t=${T},v1=${WEBHOOK_SIGNATURE},v1=${WEBHOOK_OLD_SIGNATURE}`;
  assert.ok(verify(WEBHOOK_TEST_BODY, header, WEBHOOK_SECRET));
  assert.ok(verify(WEBHOOK_TEST_BODY, header, WEBHOOK_OLD_SECRET));
  const error = thrown(() => verify(WEBHOOK_TEST_BODY, header, "whsec_otro"));
  assert.ok(error instanceof SignatureVerificationError);
  assert.match(error.message, /no coincide/);
});

for (const header of [
  `t=${T}, v1=${WEBHOOK_SIGNATURE}`,
  ` v1=${WEBHOOK_SIGNATURE} , t=${T} `,
  `t=${T},v0=abc,v1=${WEBHOOK_SIGNATURE},extra`,
  `t=${T},v1=${WEBHOOK_SIGNATURE.toUpperCase()}`,
  `t=,t=${T},v1=no-es-hex,v1=${WEBHOOK_SIGNATURE}`,
  `t=000${T},v1=${WEBHOOK_SIGNATURE}`,
]) {
  test(`el header se lee con tolerancia: ${header.slice(0, 40)}`, () => {
    assert.ok(verify(WEBHOOK_TEST_BODY, header, WEBHOOK_SECRET));
  });
}

const INVALID_HEADERS: Array<[string | null | undefined, string]> = [
  [null, "Falta el header"],
  [undefined, "Falta el header"],
  ["", "Falta el header"],
  ["   ", "Falta el header"],
  [`v1=${WEBHOOK_SIGNATURE}`, "No pudimos leer t"],
  [`t=abc,v1=${WEBHOOK_SIGNATURE}`, "No pudimos leer t"],
  [`t=１７００,v1=${WEBHOOK_SIGNATURE}`, "No pudimos leer t"],
  [`t=${"9".repeat(30)},v1=${WEBHOOK_SIGNATURE}`, "No pudimos leer t"],
  [`t=${T}`, "no trae firmas v1"],
  [`t=${T},v1=`, "no trae firmas v1"],
  [`t=${T},v1=${"0".repeat(64)}`, "no coincide"],
  [`t=${T + 1},v1=${WEBHOOK_SIGNATURE}`, "no coincide"],
];

for (const [header, message] of INVALID_HEADERS) {
  test(`header inválido: ${JSON.stringify(header)?.slice(0, 40)}`, () => {
    const error = thrown(() => verify(WEBHOOK_TEST_BODY, header, WEBHOOK_SECRET));
    assert.ok(error instanceof SignatureVerificationError);
    assert.match(error.message, new RegExp(message));
    assert.equal(error.sigHeader, header ?? null);
    assert.equal(error.httpBody, WEBHOOK_TEST_BODY.toString());
  });
}

test("el secreto y el header usan los espacios de Python, no los de trim()", () => {
  const blank = thrown(() => verify(WEBHOOK_TEST_BODY, HEADER, "\x1c\x85"));
  assert.ok(blank instanceof RangeError);
  assert.match(blank.message, /Falta el secreto/);
  timing.now = () => T;
  assert.equal(
    verify(WEBHOOK_TEST_BODY, `\x85t=${T},\x1cv1=${WEBHOOK_SIGNATURE}\x1f`, WEBHOOK_SECRET),
    true,
  );
  // U+FEFF no es un espacio: el secreto "\ufeff" no está vacío (y la firma no coincide).
  const feff = thrown(() => verify(WEBHOOK_TEST_BODY, HEADER, "\ufeff"));
  assert.ok(feff instanceof SignatureVerificationError);
});

test("un body modificado", () => {
  const tampered = Buffer.from(
    WEBHOOK_TEST_BODY.toString().replace("webhook.test", "payment.succeeded"),
  );
  const error = thrown(() => verify(tampered, HEADER, WEBHOOK_SECRET));
  assert.ok(error instanceof SignatureVerificationError);
  assert.match(error.message, /body crudo/);
});

for (const skew of [-300, 300, -1, 1]) {
  test(`dentro de la tolerancia (${skew} s)`, () => {
    timing.now = () => T + skew;
    assert.ok(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET));
  });
}

for (const skew of [-301, 301, 3600]) {
  test(`la tolerancia es simétrica (${skew} s)`, () => {
    timing.now = () => T + skew;
    const error = thrown(() => verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET));
    assert.ok(error instanceof SignatureVerificationError);
    assert.match(error.message, /300 s/);
    assert.ok(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, null));
    assert.ok(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, 0));
    assert.ok(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, 4000));
  });
}

test("las formas del payload", () => {
  const text = WEBHOOK_TEST_BODY.toString();
  assert.ok(verify(text, HEADER, WEBHOOK_SECRET));
  assert.ok(verify(new Uint8Array(WEBHOOK_TEST_BODY), HEADER, WEBHOOK_SECRET));
  const arrayBuffer = new Uint8Array(WEBHOOK_TEST_BODY).buffer;
  assert.ok(verify(arrayBuffer, HEADER, WEBHOOK_SECRET));
  assert.ok(verify(new DataView(arrayBuffer) as unknown as Uint8Array, HEADER, WEBHOOK_SECRET));
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien que ya parseó el JSON.
  const error = thrown(() => verify({ id: "evt_test" } as any, HEADER, WEBHOOK_SECRET));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /body crudo/);
});

const PROGRAMMING_ERRORS: Array<[Record<string, unknown>, typeof TypeError | typeof RangeError]> = [
  [{ secret: "" }, RangeError],
  [{ secret: null }, TypeError],
  [{ tolerance: -1 }, RangeError],
  [{ tolerance: Number.NaN }, RangeError],
  [{ tolerance: "300" }, TypeError],
  [{ header: Buffer.from("t=1,v1=x") }, TypeError],
];

for (const [args, ErrorType] of PROGRAMMING_ERRORS) {
  test(`errores de programación: ${Object.keys(args)[0]} → ${ErrorType.name}`, () => {
    const all = { header: HEADER, secret: WEBHOOK_SECRET, tolerance: 300, ...args };
    const error = thrown(() =>
      untypedVerify(WEBHOOK_TEST_BODY, all.header, all.secret, all.tolerance),
    );
    assert.equal(error.constructor, ErrorType);
  });
}

// NaN apagaría el chequeo del reloj (la protección contra replays) sin avisar.
for (const tolerance of [Number.NaN, -1, Number.NEGATIVE_INFINITY]) {
  test(`tolerance ${tolerance} falla con el mismo mensaje que en Python y PHP`, () => {
    for (const run of [
      () => verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, tolerance),
      () => Webhook.constructEvent(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, tolerance),
    ]) {
      const error = thrown(run);
      assert.equal(error.constructor, RangeError);
      assert.equal(error.message, "tolerance tiene que ser un número de segundos, 0 o más.");
    }
  });
}

test("tolerance Infinity vale: acepta cualquier t", () => {
  timing.now = () => T + 10 ** 9;
  assert.ok(verify(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET, Number.POSITIVE_INFINITY));
});

test("constructEvent", () => {
  const body = Buffer.from(JSON.stringify(EVENT_PAYMENT_SUCCEEDED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  assert.equal(header, `t=${T},v1=${WebhookSignature.computeSignature(body, WEBHOOK_SECRET, T)}`);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.constructor, Event);
  assert.equal(event.id, "evt_4mQ8sT2vX7bN1kR5wZ9cH3jL");
  assert.equal(event.type, "payment.succeeded");
  assert.equal(event.data.object.constructor, Payment);
  assert.equal((event.data.object as Payment).status, "succeeded");
});

test("constructEvent con webhook.test y con tipos desconocidos", () => {
  const event = Webhook.constructEvent(WEBHOOK_TEST_BODY, HEADER, WEBHOOK_SECRET);
  assert.equal(event.type, "webhook.test");
  const body = JSON.stringify({
    id: "evt_x",
    object: "event",
    type: "algo.nuevo",
    data: { object: { object: "nuevo" } },
  });
  const unknown = Webhook.constructEvent(
    body,
    WebhookSignature.generateHeader(body, WEBHOOK_SECRET),
    WEBHOOK_SECRET,
  );
  assert.equal(unknown.type, "algo.nuevo"); // un tipo que el SDK todavía no conoce
  assert.equal(unknown.data.object.constructor, RayaObject);
});

test("constructEvent rechaza una firma mala antes de parsear", () => {
  const error = thrown(() => Webhook.constructEvent("no es json", HEADER, WEBHOOK_SECRET));
  assert.ok(error instanceof SignatureVerificationError);
});

for (const body of ["[1, 2]", "no es json"]) {
  test(`constructEvent necesita un objeto JSON (${body})`, () => {
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const error = thrown(() => Webhook.constructEvent(body, header, WEBHOOK_SECRET));
    assert.ok(error instanceof RangeError);
    assert.match(error.message, /objeto JSON/);
  });
}

/** Los bytes de `before`, `middle` y `after`, en ese orden. */
function bytes(before: string, middle: number[], after: string): Uint8Array {
  const encoder = new TextEncoder();
  return new Uint8Array([...encoder.encode(before), ...middle, ...encoder.encode(after)]);
}

// Lo que no es UTF-8 válido no es un objeto JSON, como en Python y PHP: Buffer.toString lo leía
// con U+FFFD en lugar de los bytes inválidos. Un BOM tampoco pasa, como hasta ahora.
const NOT_UTF8: Array<[string, Uint8Array]> = [
  ["un byte inválido", bytes('{"id":"evt_', [0xff], '","object":"event"}')],
  ["un surrogate codificado", bytes('{"id":"evt_', [0xed, 0xa0, 0x80], '","object":"event"}')],
  ["un BOM", bytes("", [0xef, 0xbb, 0xbf], '{"id":"evt_x","object":"event"}')],
];

for (const [label, body] of NOT_UTF8) {
  test(`constructEvent rechaza un body con ${label}`, () => {
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const error = thrown(() => Webhook.constructEvent(body, header, WEBHOOK_SECRET));
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "El body del webhook no es un objeto JSON.");
  });
}

test("constructEvent con un JSON muy anidado: el mismo error que un JSON inválido", () => {
  // JSON.parse lo lee, pero armar el evento desbordaba la pila con un RangeError sin mensaje propio.
  const deep = 100_000;
  const body = `{"id":"evt_x","object":"event","data":${"[".repeat(deep)}${"]".repeat(deep)}}`;
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const error = thrown(() => Webhook.constructEvent(body, header, WEBHOOK_SECRET));
  assert.ok(error instanceof RangeError);
  assert.equal(error.message, "El body del webhook no es un objeto JSON.");
  assert.ok(error.cause instanceof RangeError);
});

test("generateHeader con un timestamp explícito", () => {
  assert.equal(
    WebhookSignature.generateHeader(WEBHOOK_TEST_BODY, WEBHOOK_SECRET, { timestamp: T }),
    HEADER,
  );
  for (const bad of [-1, true, 1.5, "1700000000", 2 ** 60]) {
    const error = thrown(() =>
      // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
      WebhookSignature.generateHeader(WEBHOOK_TEST_BODY, WEBHOOK_SECRET, { timestamp: bad as any }),
    );
    assert.ok(error instanceof RangeError);
    assert.match(error.message, /timestamp/);
  }
  assert.ok(
    thrown(() => untypedGenerate(WEBHOOK_TEST_BODY, WEBHOOK_SECRET, T)) instanceof TypeError,
  );
});

// --- Identidad --------------------------------------------------------------------------------

test("constructEvent con identity.verification.verified: una IdentityVerification sin person", () => {
  const body = Buffer.from(JSON.stringify(EVENT_VERIFICATION_VERIFIED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.constructor, Event);
  assert.equal(event.id, "evt_7cW2pL9xT4bN6kR1mZ8vH3jQ");
  assert.equal(event.type, "identity.verification.verified");
  const verification = event.data.object;
  assert.ok(verification instanceof IdentityVerification);
  assert.equal(verification.status, "verified");
  assert.equal(verification.checks.registry.face_match, "hit");
  assert.equal(verification.person, null); // en los eventos, siempre null: pedila con retrieve
  assert.deepEqual(verification.metadata, { plan: "pro" });
});

const IDENTITY_EVENTS: Array<[string, Record<string, unknown>]> = [
  ["identity.verification.verified", { ...VERIFICATION_VERIFIED, person: null }],
  ["identity.verification.declined", VERIFICATION_DECLINED],
  [
    "identity.verification.expired",
    { ...VERIFICATION_PENDING, status: "expired", completed_at: VERIFICATION_PENDING.expires_at },
  ],
  ["identity.verification.canceled", VERIFICATION_CANCELED],
];

for (const [type, object] of IDENTITY_EVENTS) {
  test(`constructEvent con ${type}: data.object es una IdentityVerification`, () => {
    const body = JSON.stringify({ ...EVENT_VERIFICATION_VERIFIED, type, data: { object } });
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
    assert.equal(event.type, type);
    const verification = event.data.object;
    assert.ok(verification instanceof IdentityVerification);
    assert.equal(verification.status, object.status);
    assert.equal(verification.person, null);
    assert.deepEqual(JSON.parse(JSON.stringify(verification)), object);
  });
}

// --- Sandbox ----------------------------------------------------------------------------------

test("constructEvent con un evento de un sandbox: livemode en false", () => {
  const body = Buffer.from(JSON.stringify(EVENT_SANDBOX_PAYMENT_SUCCEEDED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.constructor, Event);
  assert.equal(event.livemode, false);
  assert.equal(event.type, "payment.succeeded");
  const payment = event.data.object;
  assert.ok(payment instanceof Payment);
  assert.equal(payment.bank_transfer.alias, "sandbox.no.transferir");
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_SANDBOX_PAYMENT_SUCCEEDED);
});

test("constructEvent con un evento sin livemode (de antes de que existiera): undefined", () => {
  // Un reenvío lleva el body guardado: sin livemode. Se arma igual, y es de una cuenta real.
  const body = Buffer.from(JSON.stringify(EVENT_PAYMENT_SUCCEEDED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.livemode, undefined);
  assert.equal(event.livemode ?? true, true);
  assert.equal(event.data.object.constructor, Payment);
  // Tampoco trae merchant, que llegó después: payment.merchant ?? null.
  const payment = event.data.object as Payment;
  assert.equal(payment.merchant, undefined);
  assert.equal(payment.merchant ?? null, null);
});

// --- Merchants --------------------------------------------------------------------------------

test("constructEvent con un payment.* de un pago con merchant: payment.merchant es su id", () => {
  // No hay eventos merchant.*: el merchant de un cobro llega en el Payment de los payment.*.
  const event = {
    id: "evt_7nK2pW5xQ9cV3mT8rZ1bL6jH",
    object: "event",
    type: "payment.created",
    api_version: "2026-10-23",
    created_at: "2026-11-27T14:05:00Z",
    livemode: true,
    data: { object: PAYMENT_WITH_MERCHANT },
  };
  const body = Buffer.from(JSON.stringify(event));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const constructed = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  const payment = constructed.data.object;
  assert.ok(payment instanceof Payment);
  assert.equal(payment.merchant, MERCHANT_ID);
  assert.deepEqual(JSON.parse(JSON.stringify(constructed)), event);
});

test("constructEvent con los payment.* de un pago de monto abierto: amount en null, y después lo recibido", () => {
  // payment.created sale sin transferencia (amount en null); payment.succeeded, con lo que llegó.
  for (const [type, object, amount] of [
    ["payment.created", PAYMENT_OPEN_PENDING, null],
    ["payment.succeeded", PAYMENT_OPEN_SUCCEEDED, 2750.5],
  ] as const) {
    const event = {
      id: "evt_2hT6vN9qK4xB7mR1cW5zL8pJ",
      object: "event",
      type,
      api_version: "2026-10-23",
      created_at: "2026-10-24T14:12:09Z",
      livemode: true,
      data: { object },
    };
    const body = Buffer.from(JSON.stringify(event));
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const constructed = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
    const payment = constructed.data.object;
    assert.ok(payment instanceof Payment, type);
    assert.equal(payment.amount, amount, type);
    assert.equal(payment.amount_received, amount, type);
    assert.deepEqual(JSON.parse(JSON.stringify(constructed)), event);
  }
});

// --- Cuentas dedicadas ------------------------------------------------------------------------

test("constructEvent con dedicated_account.transfer_received: una DedicatedAccountTransfer, como estaba", () => {
  const body = Buffer.from(JSON.stringify(EVENT_DEDICATED_TRANSFER_RECEIVED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.constructor, Event);
  assert.equal(event.type, "dedicated_account.transfer_received");
  assert.equal(event.livemode, true);
  const transfer = event.data.object;
  assert.ok(transfer instanceof DedicatedAccountTransfer);
  // El id (dat_…) es la clave para deduplicar; dedicated_account, el CVU de la cuenta.
  assert.equal(transfer.id, DEDICATED_TRANSFER_RECEIVED_ID);
  assert.equal(transfer.dedicated_account, DEDICATED_ACCOUNT_CVU);
  assert.equal(transfer.status, "received");
  assert.equal(transfer.amount, 45000);
  assert.equal(transfer.payer?.name, "Juan Ejemplo");
  assert.equal(transfer.external_reference, "cliente-8812");
  assert.deepEqual(transfer.metadata, { cliente_id: "8812" });
  assert.equal(transfer.return_reason, null);
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_DEDICATED_TRANSFER_RECEIVED);
});

// Los 4 de las cuentas dedicadas (webhooks/events.py de la API, grupo «Cuentas dedicadas», justo
// después de payment.refunded), con su objeto.
const DEDICATED_ACCOUNT_EVENTS: Array<[EventType, Record<string, unknown>, typeof RayaObject]> = [
  ["dedicated_account.created", DEDICATED_ACCOUNT_ACTIVE, DedicatedAccount],
  ["dedicated_account.transfer_received", DEDICATED_TRANSFER_RECEIVED, DedicatedAccountTransfer],
  ["dedicated_account.transfer_returned", DEDICATED_TRANSFER_RETURNED, DedicatedAccountTransfer],
  ["dedicated_account.closed", DEDICATED_ACCOUNT_CLOSED, DedicatedAccount],
];

test("los 4 tipos de las cuentas dedicadas, justo después de payment.refunded en EventType", () => {
  assert.equal(DEDICATED_ACCOUNT_EVENTS.length, 4);
  // El orden de EventType es el de la API: los 4 van después de los de los pagos y antes de los
  // de Raya Connect.
  const source = readFileSync(new URL("../src/event.ts", import.meta.url), "utf8");
  const begin = source.indexOf("export type EventType =");
  const union = source.slice(begin, source.indexOf(";\n", begin));
  const types = [...union.matchAll(/\| "([^"]+)"/g)].map((match) => match[1]);
  assert.ok(types.length > 30, String(types.length));
  const start = types.indexOf("payment.refunded") + 1;
  assert.deepEqual(types.slice(start, start + 5), [
    ...DEDICATED_ACCOUNT_EVENTS.map(([type]) => type),
    "connect.order.created",
  ]);
});

for (const [type, object, cls] of DEDICATED_ACCOUNT_EVENTS) {
  test(`constructEvent con ${type}: data.object es ${cls.name}`, () => {
    const body = JSON.stringify({ ...EVENT_DEDICATED_TRANSFER_RECEIVED, type, data: { object } });
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
    assert.equal(event.type, type);
    assert.equal(event.data.object.constructor, cls);
    assert.equal(event.data.object.object, object.object);
    assert.deepEqual(JSON.parse(JSON.stringify(event.data.object)), object);
  });
}

test("constructEvent con dedicated_account.transfer_returned: status y return_reason abiertos", () => {
  // Un valor que el SDK no conoce pasa tal cual: status y return_reason son strings abiertos.
  const object = { ...DEDICATED_TRANSFER_RETURNED, status: "reviewing", return_reason: "otro" };
  const body = JSON.stringify({
    ...EVENT_DEDICATED_TRANSFER_RECEIVED,
    type: "dedicated_account.transfer_returned",
    data: { object },
  });
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const transfer = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(transfer instanceof DedicatedAccountTransfer);
  assert.equal(transfer.status, "reviewing");
  assert.equal(transfer.return_reason, "otro");
});

test("constructEvent con dedicated_account.closed de una de un solo uso: closed_by en single_use", () => {
  // La cerramos sola al aceptar su transferencia: este evento llega junto con el
  // dedicated_account.transfer_received de esa transferencia, en cualquier orden.
  const body = Buffer.from(JSON.stringify(EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.type, "dedicated_account.closed");
  assert.equal(event.livemode, true);
  const account = event.data.object;
  assert.ok(account instanceof DedicatedAccount);
  assert.equal(account.cvu, DEDICATED_ACCOUNT_SINGLE_USE_CVU);
  assert.equal(account.single_use, true);
  assert.equal(account.status, "closed");
  assert.equal(account.closed_by, "single_use");
  assert.equal(account.closed_at, event.created_at); // cuándo aceptamos su transferencia
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE);
  // closed_by es un string abierto: un valor que el SDK no conoce pasa tal cual.
  const other = JSON.stringify({
    ...EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE,
    data: { object: { ...DEDICATED_ACCOUNT_SINGLE_USE_USED, closed_by: "otro_motivo" } },
  });
  const otherHeader = WebhookSignature.generateHeader(other, WEBHOOK_SECRET);
  const closed = Webhook.constructEvent(other, otherHeader, WEBHOOK_SECRET).data.object;
  assert.ok(closed instanceof DedicatedAccount);
  assert.equal(closed.closed_by, "otro_motivo");
});

// --- Raya PSP ---------------------------------------------------------------------------------

test("constructEvent con psp.transfer.received: una PspTransfer, con el objeto como estaba", () => {
  const body = Buffer.from(JSON.stringify(EVENT_PSP_TRANSFER_RECEIVED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.constructor, Event);
  assert.equal(event.type, "psp.transfer.received");
  assert.equal(event.livemode, true);
  const transfer = event.data.object;
  assert.ok(transfer instanceof PspTransfer);
  assert.equal(transfer.direction, "inbound");
  assert.equal(transfer.amount, 42000);
  assert.equal(transfer.counterparty.name, "Juan Ejemplo");
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_PSP_TRANSFER_RECEIVED);
});

// Los 12 de Raya PSP (webhooks/events.py de la API, grupo «Raya PSP»), con su objeto.
const PSP_EVENTS: Array<[EventType, Record<string, unknown>, typeof RayaObject]> = [
  ["psp.customer.activated", PSP_CUSTOMER_ACTIVE, PspCustomer],
  ["psp.customer.updated", PSP_CUSTOMER_WITH_BALANCE, PspCustomer],
  ["psp.customer.failed", PSP_CUSTOMER_FAILED, PspCustomer],
  ["psp.customer.rejected", PSP_CUSTOMER_REJECTED, PspCustomer],
  ["psp.customer.blocked", PSP_CUSTOMER_BLOCKED, PspCustomer],
  ["psp.customer.unblocked", PSP_CUSTOMER_WITH_BALANCE, PspCustomer],
  ["psp.customer.closed", PSP_CUSTOMER_CLOSED, PspCustomer],
  ["psp.transfer.received", PSP_TRANSFER_INBOUND, PspTransfer],
  ["psp.transfer.sent", PSP_TRANSFER_OUTBOUND_COMPLETED, PspTransfer],
  ["psp.transfer.failed", { ...PSP_TRANSFER_OUTBOUND_PENDING, status: "failed" }, PspTransfer],
  ["psp.document_request.created", PSP_DOCUMENT_REQUEST, PspDocumentRequest],
  [
    "psp.document_request.closed",
    { ...PSP_DOCUMENT_REQUEST, status: "closed", closed_at: "2026-10-26T12:00:00Z" },
    PspDocumentRequest,
  ],
];

test("los 12 tipos de Raya PSP", () => {
  assert.equal(PSP_EVENTS.length, 12);
  assert.equal(new Set(PSP_EVENTS.map(([type]) => type)).size, 12);
});

for (const [type, object, cls] of PSP_EVENTS) {
  test(`constructEvent con ${type}: data.object es ${cls.name}`, () => {
    const body = JSON.stringify({ ...EVENT_PSP_TRANSFER_RECEIVED, type, data: { object } });
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
    assert.equal(event.type, type);
    assert.equal(event.data.object.constructor, cls);
    assert.equal(event.data.object.object, object.object);
    assert.deepEqual(JSON.parse(JSON.stringify(event.data.object)), object);
  });
}

// --- Facturador -------------------------------------------------------------------------------

test("constructEvent con invoice.issued: una Invoice, con su número y su CAE", () => {
  const body = Buffer.from(JSON.stringify(EVENT_INVOICE_ISSUED));
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
  assert.equal(event.constructor, Event);
  assert.equal(event.type, "invoice.issued");
  assert.equal(event.livemode, true);
  const invoice = event.data.object;
  assert.ok(invoice instanceof Invoice);
  assert.equal(invoice.status, "issued");
  assert.equal(invoice.number, 1234);
  assert.equal(invoice.cae, INVOICE_ISSUED.cae);
  assert.equal(invoice.issued_on, "2026-11-18");
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_INVOICE_ISSUED);
});

// Los 3 del Facturador (webhooks/events.py de la API, grupo «Facturador», antes de los de Raya
// PSP), con la factura como quedó.
const INVOICE_EVENTS: Array<[EventType, Record<string, unknown>]> = [
  ["invoice.issued", INVOICE_ISSUED],
  ["invoice.rejected", INVOICE_REJECTED],
  ["invoice.failed", INVOICE_FAILED],
];

test("los 3 tipos del Facturador", () => {
  assert.equal(INVOICE_EVENTS.length, 3);
  assert.deepEqual(
    INVOICE_EVENTS.map(([type, object]) => [type.split(".")[1], object.status]),
    [
      ["issued", "issued"],
      ["rejected", "rejected"],
      ["failed", "failed"],
    ],
  );
});

for (const [type, object] of INVOICE_EVENTS) {
  test(`constructEvent con ${type}: data.object es Invoice`, () => {
    const body = JSON.stringify({ ...EVENT_INVOICE_ISSUED, type, data: { object } });
    const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
    const event = Webhook.constructEvent(body, header, WEBHOOK_SECRET);
    assert.equal(event.type, type);
    assert.equal(event.data.object.constructor, Invoice);
    assert.equal(event.data.object.object, "invoice");
    assert.deepEqual(JSON.parse(JSON.stringify(event.data.object)), object);
  });
}
