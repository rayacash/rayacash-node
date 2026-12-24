// Los 56 endpoints: método, ruta, query, body y headers exactos.

import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  type Amount,
  APIConnectionError,
  APIError,
  AuthenticationError,
  Balance,
  ConflictError,
  ConnectOrder,
  type ConnectOrderCreateParams,
  ConnectPayout,
  DedicatedAccount,
  type DedicatedAccountCreateParams,
  DedicatedAccountTransfer,
  IdempotencyError,
  IdentityVerification,
  IdentityVerificationFiles,
  InvalidRequestError,
  Invoice,
  ListObject,
  Merchant,
  type MerchantCreateParams,
  type MerchantUpdateParams,
  NotFoundError,
  OAuthToken,
  Payment,
  type PaymentCreateParams,
  PaymentLink,
  type PaymentLinkCreateParams,
  type PaymentLinkUpdateParams,
  type PaymentSimulateTransferParams,
  PermissionDeniedError,
  Product,
  type ProductCreateParams,
  type ProductUpdateParams,
  PspBalance,
  PspCustomer,
  PspCustomerBalance,
  type PspCustomerCreateParams,
  PspTransfer,
  RateLimitError,
  type RayaClient,
  RayaObject,
  Reconciliation,
  Transfer,
  UnprocessableEntityError,
  User,
} from "../src/index.ts";
import {
  ACCESS_TOKEN,
  BALANCE,
  BIOMETRIC_VERIFICATION_ID,
  CLIENT_ID,
  CLIENT_SECRET,
  DEDICATED_ACCOUNT_ACTIVE,
  DEDICATED_ACCOUNT_ANY_AMOUNT,
  DEDICATED_ACCOUNT_CLOSED,
  DEDICATED_ACCOUNT_CLOSED_BY_RAYA,
  DEDICATED_ACCOUNT_CVU,
  DEDICATED_ACCOUNT_OTHER_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE,
  DEDICATED_ACCOUNT_SINGLE_USE_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_USED,
  DEDICATED_TRANSFER_RECEIVED,
  DEDICATED_TRANSFER_RECEIVED_ID,
  EVENT_VERIFICATION_VERIFIED,
  INVOICE_CAE,
  INVOICE_DNI,
  INVOICE_FAILED,
  INVOICE_FAILED_ID,
  INVOICE_ID,
  INVOICE_ISSUED,
  INVOICE_LIST,
  INVOICE_PENDING,
  INVOICE_REJECTED,
  INVOICE_REJECTED_ID,
  INVOICE_TYPE_C_ID,
  INVOICE_TYPE_C_ISSUED,
  LINK_PAYMENT,
  LINK_PAYMENT_METADATA,
  linkPaymentPage,
  MERCHANT_ACTIVE,
  MERCHANT_DEACTIVATED_BY_RAYA,
  MERCHANT_ID,
  MERCHANT_INACTIVE,
  MERCHANT_LIST,
  MERCHANT_OTHER_ID,
  MERCHANT_TAX_ID,
  MERCHANT_UPDATED,
  NOTIFICATION_URL,
  OAUTH_CODE,
  OAUTH_TOKEN,
  OPEN_PAYMENT_ID,
  ORDER_BACK_URLS,
  ORDER_ID,
  ORDER_ITEMS,
  ORDER_PENDING,
  ORDER_REFUNDED,
  ORDER_SUCCEEDED,
  PAYMENT_ID,
  PAYMENT_LINK,
  PAYMENT_LINK_ID,
  PAYMENT_LINK_INACTIVE,
  PAYMENT_LINK_OPEN_AMOUNT,
  PAYMENT_LINK_ORDER,
  PAYMENT_LINK_SUBSCRIPTION,
  PAYMENT_OPEN_PENDING,
  PAYMENT_OPEN_SUCCEEDED,
  PAYMENT_PENDING,
  PAYMENT_REFUNDED,
  PAYMENT_SUCCEEDED,
  PAYMENT_SUCCEEDED_WITHOUT_MERCHANT,
  PAYMENT_WITH_MERCHANT,
  PAYOUT_COMPLETED,
  PAYOUT_DESTINATION,
  PAYOUT_ID,
  PAYOUT_LIST,
  PAYOUT_PENDING,
  PRODUCT,
  PRODUCT_ARCHIVED,
  PRODUCT_ID,
  PRODUCT_WITH_IMAGE,
  PSP_ACCOUNT,
  PSP_BALANCE,
  PSP_COMPANY_ID,
  PSP_COMPANY_TAX_ID,
  PSP_COMPANY_VERIFYING,
  PSP_CUSTOMER_ACTIVE,
  PSP_CUSTOMER_BALANCE,
  PSP_CUSTOMER_BLOCKED,
  PSP_CUSTOMER_CLOSED,
  PSP_CUSTOMER_FAILED,
  PSP_CUSTOMER_ID,
  PSP_CUSTOMER_LIST,
  PSP_CUSTOMER_PENDING,
  PSP_CUSTOMER_REJECTED,
  PSP_CUSTOMER_VERIFYING,
  PSP_CUSTOMER_WITH_BALANCE,
  PSP_DESTINATION,
  PSP_INBOUND_ID,
  PSP_OUTBOUND_ID,
  PSP_PHOTO_URLS,
  PSP_TAX_ID,
  PSP_TRANSFER_INBOUND,
  PSP_TRANSFER_LIST,
  PSP_TRANSFER_OUTBOUND_COMPLETED,
  PSP_TRANSFER_OUTBOUND_PENDING,
  paymentLinkPage,
  productPage,
  RECONCILIATION_COELSA_ID,
  RECONCILIATION_LISTED_ACCOUNT,
  RECONCILIATION_LISTED_DEDICATED_ACCOUNT,
  RECONCILIATION_LISTED_PAYMENT,
  RECONCILIATION_NOT_FOUND,
  RECONCILIATION_RECEIVED_DEDICATED_ACCOUNT,
  RECONCILIATION_RECEIVED_PAYMENT,
  RECONCILIATION_RETURNED_PAYMENT,
  RECONCILIATIONS,
  REDIRECT_URI,
  SANDBOX_MERCHANT,
  SANDBOX_MERCHANT_ID,
  SANDBOX_ORDER_ID,
  SANDBOX_ORDER_SUCCEEDED,
  SANDBOX_PAYER,
  SANDBOX_PAYMENT_FAILED,
  SANDBOX_PAYMENT_ID,
  SANDBOX_PAYMENT_OPEN_PENDING,
  SANDBOX_PAYMENT_OPEN_SUCCEEDED,
  SANDBOX_PAYMENT_PENDING,
  SANDBOX_PAYMENT_SUCCEEDED,
  SANDBOX_PAYMENT_WITH_MERCHANT,
  SANDBOX_SECRET_KEY,
  SANDBOX_TEST_USER_ID,
  TRANSFER_INBOUND,
  TRANSFER_LIST,
  TRANSFER_OUTBOUND_PENDING,
  USER,
  USER_ID,
  VERIFICATION_BIOMETRIC_VERIFIED,
  VERIFICATION_CANCELED,
  VERIFICATION_DECLINED,
  VERIFICATION_FILES,
  VERIFICATION_ID,
  VERIFICATION_LIST,
  VERIFICATION_PENDING,
  VERIFICATION_VERIFIED,
} from "./fixtures.ts";
import { isolate, MockAPI, networkError, OTHER_KEY, rejection, TEST_KEY } from "./helpers.ts";

const isolation = isolate();

const IDEMPOTENCY_KEY = "9b2f6c4e-1d3a-4e8b-a5c7-0f9e8d7c6b5a";
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Un decimal exacto como el de decimal.js o Prisma. */
class FakeDecimal {
  readonly #text: string;

  constructor(text: string) {
    this.#text = text;
  }

  toFixed(): string {
    return this.#text;
  }
}

test("balance.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, BALANCE);
  const balance = await api.client().balance.retrieve();
  assert.equal(balance.constructor, Balance);
  assert.equal(balance.available, 152340.5);
  assert.equal(balance.currency, "ARS");
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["GET", "https://api.raya.cash/v1/balance"]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(balance.lastResponse?.requestId, "req_test00000000000000000001");
  assert.equal(balance.lastResponse?.httpStatus, 200);
  assert.equal(balance.lastResponse?.idempotencyKey, null);
});

test("transfers.create", async () => {
  const api = new MockAPI();
  api.add(201, TRANSFER_OUTBOUND_PENDING);
  const transfer = await api
    .client()
    .transfers.create(
      { amount: new FakeDecimal("25000.00"), destination: "0000123380736153041182" },
      { idempotencyKey: IDEMPOTENCY_KEY },
    );
  assert.equal(transfer.constructor, Transfer);
  assert.equal(transfer.status, "pending");
  assert.equal(transfer.counterparty.name, "Proveedora Ejemplo S. A.");
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["POST", "https://api.raya.cash/v1/transfers"],
  );
  assert.equal(request.body, '{"amount":25000,"destination":"0000123380736153041182"}');
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(transfer.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

for (const [amount, expected] of [
  [25000.5, "25000.5"],
  ["25000.50", "25000.5"],
  [1, "1"],
  [25000n, "25000"],
] as const) {
  test(`transfers.create con el monto ${String(amount)}`, async () => {
    const api = new MockAPI();
    api.add(201, TRANSFER_OUTBOUND_PENDING);
    await api
      .client()
      .transfers.create({ amount, destination: "proveedor.ejemplo" }, { idempotencyKey: "k" });
    assert.equal(api.last.body, `{"amount":${expected},"destination":"proveedor.ejemplo"}`);
  });
}

test("transfers.create exige la idempotencyKey y valida antes de mandar", async () => {
  const api = new MockAPI();
  const transfers = api.client().transfers;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = transfers as any;
  let error = await rejection(untyped.create({ amount: 1, destination: "x" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /idempotencyKey/);
  error = await rejection(
    untyped.create({ amount: 1, destination: "x" }, { idempotencyKey: null }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /idempotencyKey/);
  error = await rejection(
    transfers.create({ amount: 1, destination: "x" }, { idempotencyKey: "con espacios" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /idempotencyKey/);
  error = await rejection(untyped.create({ amount: 1, destination: 123 }, { idempotencyKey: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /destination/);
  error = await rejection(
    untyped.create({ amount: true, destination: "x" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /amount/);
  error = await rejection(
    untyped.create({ amount: 1, destination: "x", idempotencyKey: "k" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /va en las opciones/);
  assert.deepEqual(api.requests, []);
});

test("transfers.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, TRANSFER_INBOUND);
  const transfer = await api.client().transfers.retrieve(TRANSFER_INBOUND.id);
  assert.equal(transfer.constructor, Transfer);
  assert.equal(transfer.direction, "inbound");
  assert.equal(transfer.net_amount, 48169.59);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["GET", `/v1/transfers/${TRANSFER_INBOUND.id}`],
  );
});

test("los ids se codifican y nunca van vacíos", async () => {
  const api = new MockAPI();
  const client = api.client();
  api.add(404, { error: { code: "TRANSFER_NOT_FOUND", message: "x", data: null } });
  assert.ok((await rejection(client.transfers.retrieve("../balance"))) instanceof NotFoundError);
  assert.equal(api.last.url.pathname, "/v1/transfers/..%2Fbalance");
  let error = await rejection(client.transfers.retrieve(""));
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /transferId/);
  error = await rejection(client.payments.refund(" "));
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /paymentId/);
  assert.equal(api.requests.length, 1);
});

test("un id «.» o «..» falla sin mandar nada", async () => {
  const api = new MockAPI();
  const client = api.client();
  const calls: Array<[() => Promise<unknown>, string]> = [
    [() => client.transfers.retrieve("."), "transferId"],
    [() => client.transfers.retrieve(".."), "transferId"],
    [() => client.payments.retrieve("."), "paymentId"],
    [() => client.payments.retrieve(".."), "paymentId"],
    [() => client.payments.refund(".."), "paymentId"],
    [() => client.users.retrieve("."), "userId"],
    [() => client.connect.orders.retrieve(".."), "orderId"],
    [() => client.connect.orders.refund("."), "orderId"],
    [() => client.connect.payouts.retrieve("."), "payoutId"],
    [() => client.connect.payouts.retrieve(".."), "payoutId"],
  ];
  for (const [call, name] of calls) {
    const error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, `${name} no puede ser "." ni "..".`);
  }
  assert.deepEqual(api.requests, []);
});

test("transfers.list", async () => {
  const api = new MockAPI();
  api.add(200, TRANSFER_LIST);
  const page = await api.client().transfers.list({
    direction: "inbound",
    created_gte: new Date(Date.UTC(2026, 9, 23, 3)),
    created_lt: "2026-10-24T00:00:00-03:00",
    limit: 2,
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((transfer) => transfer.constructor),
    [Transfer, Transfer],
  );
  assert.equal(page.has_more, true);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/transfers"]);
  assert.deepEqual(Object.fromEntries(request.url.searchParams), {
    direction: "inbound",
    created_gte: "2026-10-23T03:00:00.000Z",
    created_lt: "2026-10-24T00:00:00-03:00",
    limit: "2",
  });
  // El "+" de un offset viaja codificado: si no, el servidor lo leería como un espacio.
  api.add(200, { ...TRANSFER_LIST, has_more: false, next_cursor: null });
  await api.client().transfers.list({ created_gte: "2026-10-23T00:00:00+00:00" });
  assert.match(api.last.url.search, /created_gte=2026-10-23T00%3A00%3A00%2B00%3A00/);
});

test("transfers.list sin filtros", async () => {
  const api = new MockAPI();
  api.add(200, { ...TRANSFER_LIST, has_more: false, next_cursor: null });
  await api.client().transfers.list();
  assert.equal(api.last.url.href, "https://api.raya.cash/v1/transfers");
});

test("payments.create", async () => {
  const api = new MockAPI();
  api.add(201, PAYMENT_PENDING);
  const payment = await api.client().payments.create({
    amount: 15000,
    description: "Pedido #1042",
    external_reference: "pedido-1042",
    return_url: "https://tienda.example.com/pedidos/1042",
    metadata: { cliente_id: "8812" },
  });
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.bank_transfer.cvu, "0000123322813466534007");
  assert.ok(payment.checkout_url.endsWith(PAYMENT_ID));
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["POST", "/v1/payments"]);
  assert.deepEqual(api.lastJson(), {
    amount: 15000,
    description: "Pedido #1042",
    external_reference: "pedido-1042",
    return_url: "https://tienda.example.com/pedidos/1042",
    metadata: { cliente_id: "8812" },
  });
  // Sin clave propia, generamos un UUID v4 para esta llamada.
  assert.match(request.headers.get("idempotency-key") ?? "", UUID_V4);
});

test("sin clave propia, cada llamada genera la suya", async () => {
  const api = new MockAPI();
  const client = api.client();
  api.add(201, PAYMENT_PENDING);
  api.add(201, PAYMENT_PENDING);
  api.add(200, PAYMENT_REFUNDED);
  api.add(200, PAYMENT_REFUNDED);
  const results = [
    await client.payments.create({ amount: 15000 }),
    await client.payments.create({ amount: 15000 }),
    await client.payments.refund(PAYMENT_ID),
    await client.payments.refund(PAYMENT_ID),
  ];
  const keys = api.requests.map((request) => request.headers.get("idempotency-key") ?? "");
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, 4);
  assert.deepEqual(
    results.map((payment) => payment.lastResponse?.idempotencyKey),
    keys,
  );
});

test("payments.create manda solo lo que pasás", async () => {
  const api = new MockAPI();
  const client = api.client();
  api.add(201, PAYMENT_PENDING);
  await client.payments.create(
    { amount: new FakeDecimal("15000.50"), description: undefined, return_url: null },
    { idempotencyKey: "pedido-1042-pago" },
  );
  assert.equal(api.last.body, '{"amount":15000.5}');
  assert.equal(api.last.headers.get("idempotency-key"), "pedido-1042-pago");
  const badParams = { amount: 1, metadata: [["a", "b"]] } as unknown as PaymentCreateParams;
  const error = await rejection(client.payments.create(badParams));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /metadata/);
  assert.equal(api.requests.length, 1);
});

test("payments.create sin amount (o con amount en null): un pago de monto abierto, con body {}", async () => {
  const api = new MockAPI();
  const client = api.client();
  api.add(201, PAYMENT_OPEN_PENDING);
  const payment = await client.payments.create({}, { idempotencyKey: "donacion-731-pago" });
  // Nunca sin body: {} es lo mismo que {"amount": null} para la API (y para la idempotencia).
  assert.equal(api.last.body, "{}");
  assert.equal(api.last.headers.get("content-type"), "application/json");
  assert.equal(api.last.headers.get("idempotency-key"), "donacion-731-pago");
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/payments"]);
  for (const params of [
    { amount: null },
    { amount: undefined },
    { amount: null, merchant: null },
  ]) {
    api.add(201, PAYMENT_OPEN_PENDING);
    await client.payments.create(params);
    assert.equal(api.last.body, "{}", JSON.stringify(params));
    assert.match(api.last.headers.get("idempotency-key") ?? "", UUID_V4);
  }
  api.add(201, PAYMENT_OPEN_PENDING);
  await client.payments.create({
    amount: null,
    description: "Donación",
    external_reference: "donacion-731",
  });
  assert.equal(
    api.last.body,
    '{"description":"Donaci\\u00f3n","external_reference":"donacion-731"}',
  );
  // El pago: amount en null mientras está pending y la página de pago de monto abierto.
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.status, "pending");
  assert.equal(payment.amount, null);
  assert.equal(payment.amount_received, null);
  assert.equal(payment.checkout_url, `https://raya.cash/pago/${OPEN_PAYMENT_ID}`);
  assert.deepEqual(payment.toJSON(), PAYMENT_OPEN_PENDING);
  assert.equal(api.requests.length, 5);
});

test("payments.create con amount en 0: viaja tal cual y lo rechaza la API (0 no es monto abierto)", async () => {
  const api = new MockAPI();
  const message =
    "amount tiene que ser un número con hasta 2 decimales (por ejemplo, 1500 o 1500.5).";
  api.addError(400, "PARAMETER_INVALID", message, { field: "amount" });
  const error = await rejection(api.client().payments.create({ amount: 0 }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_INVALID");
  assert.equal(error.param, "amount");
  assert.equal(api.last.body, '{"amount":0}');
  assert.equal(api.requests.length, 1); // los 4xx no se reintentan
});

test("payments.create sigue validando el amount que viene, y el resto de los montos es obligatorio", async () => {
  const api = new MockAPI();
  const client = api.client();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = client as any;
  const key = { idempotencyKey: "k" };
  // El de un pago, si viene, pasa por la misma validación que siempre.
  for (const amount of [true, "1500,50", Number.NaN, {}]) {
    const error = await rejection(untyped.payments.create({ amount }));
    assert.ok(error instanceof TypeError || error instanceof RangeError, String(amount));
    assert.match(error.message, /^amount /);
  }
  // El null se resuelve en payments.create: canonicalAmount (la comparten las transferencias, los
  // payouts, las facturas y Raya PSP) lo sigue rechazando, sin mandar nada.
  for (const create of [
    () => untyped.transfers.create({ destination: "alias.prueba" }, key),
    () => untyped.transfers.create({ amount: null, destination: "alias.prueba" }, key),
    () => untyped.connect.payouts.create({ amount: null, destination: PAYOUT_DESTINATION }, key),
    () => untyped.invoices.create({ dni: INVOICE_DNI, amount: null }, key),
    () =>
      untyped.psp.transfers.create(
        { customer: PSP_CUSTOMER_ID, amount: null, destination: PSP_DESTINATION },
        key,
      ),
  ]) {
    const error = await rejection(create());
    assert.ok(error instanceof TypeError);
    assert.match(error.message, /^amount tiene que ser un número en pesos/);
  }
  assert.deepEqual(api.requests, []);
});

test("un pago de monto abierto ya pagado: amount es lo recibido, igual a amount_received", async () => {
  const api = new MockAPI();
  api.add(200, PAYMENT_OPEN_SUCCEEDED);
  const payment = await api.client().payments.retrieve(OPEN_PAYMENT_ID);
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.status, "succeeded");
  assert.equal(payment.amount, 2750.5);
  assert.equal(payment.amount, payment.amount_received);
  assert.equal(payment.failure_code, null);
  assert.deepEqual(payment.toJSON(), PAYMENT_OPEN_SUCCEEDED);
});

test("payments.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, PAYMENT_SUCCEEDED);
  const payment = await api.client().payments.retrieve(PAYMENT_ID);
  assert.equal(payment.status, "succeeded");
  assert.equal(payment.payer?.account, "0000123300602983525937");
  assert.deepEqual([api.last.method, api.last.url.pathname], ["GET", `/v1/payments/${PAYMENT_ID}`]);
});

test("payments.refund", async () => {
  const api = new MockAPI();
  api.add(200, PAYMENT_REFUNDED);
  const payment = await api.client().payments.refund(PAYMENT_ID, { idempotencyKey: "reembolso-1" });
  assert.equal(payment.status, "refunded");
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.pathname],
    ["POST", `/v1/payments/${PAYMENT_ID}/refund`],
  );
  assert.equal(request.body, undefined); // el reembolso va sin body
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), "reembolso-1");
});

test("los errores traen el request id", async () => {
  const api = new MockAPI();
  api.addError(422, "INSUFFICIENT_BALANCE", "El monto supera tu saldo disponible.");
  const error = await rejection(
    api
      .client()
      .transfers.create({ amount: 10 ** 9, destination: "alias.prueba" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "INSUFFICIENT_BALANCE");
  assert.equal(error.requestId, "req_test00000000000000000001");
  assert.equal(error.idempotencyKey, "k");
  assert.equal(api.requests.length, 1); // los 4xx no se reintentan
});

// --- Raya Connect -----------------------------------------------------------------------------

const TOKEN_PARAMS = {
  client_id: CLIENT_ID,
  client_secret: CLIENT_SECRET,
  code: OAUTH_CODE,
  redirect_uri: REDIRECT_URI,
};

const ORDER_PARAMS: ConnectOrderCreateParams = {
  items: ORDER_ITEMS,
  fee: 500,
  external_reference: "pedido-1042",
  back_urls: ORDER_BACK_URLS,
  auto_return: "approved",
  notification_url: NOTIFICATION_URL,
  metadata: { pedido_id: "1042" },
};

test("oauth.token", async () => {
  const api = new MockAPI();
  api.add(200, OAUTH_TOKEN);
  // Sin clave: la app se identifica con client_id y client_secret.
  const token = await api.client(null).oauth.token(TOKEN_PARAMS);
  assert.equal(token.constructor, OAuthToken);
  assert.equal(token.access_token, ACCESS_TOKEN);
  assert.equal(token.user_id, USER_ID);
  assert.equal(token.scope, "orders profile");
  assert.equal(token.expires_in, null);
  assert.equal(token.refresh_token, null);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["POST", "https://api.raya.cash/v1/oauth/token"],
  );
  assert.equal(request.headers.get("authorization"), null);
  assert.equal(request.headers.get("content-type"), "application/json");
  // El SDK pone grant_type solo.
  assert.deepEqual(api.lastJson(), { ...TOKEN_PARAMS, grant_type: "authorization_code" });
  // Y sin Idempotency-Key: el code se canjea una sola vez y el servidor no la usa ahí.
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(token.lastResponse?.idempotencyKey, null);
  assert.equal(token.lastResponse?.requestId, "req_test00000000000000000001");
});

test("oauth.token nunca manda la clave del cliente ni una Idempotency-Key", async () => {
  const api = new MockAPI();
  api.add(200, OAUTH_TOKEN);
  // Con la clave en el cliente y con las opciones que sí acepta: igual no va Authorization.
  await api.client().oauth.token(TOKEN_PARAMS, { timeout: 5_000, maxNetworkRetries: 0 });
  assert.equal(api.last.headers.get("authorization"), null);
  assert.equal(api.last.headers.get("idempotency-key"), null);
  assert.deepEqual([...api.last.headers.keys()].sort(), ["accept", "content-type", "user-agent"]);
});

test("oauth.token valida antes de mandar", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client(null).oauth as any;
  let error = await rejection(untyped.token({ ...TOKEN_PARAMS, client_id: 7650337728110670 }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^client_id tiene que ser un string, no number \(.*entre comillas/);
  const { redirect_uri: _omitted, ...withoutRedirect } = TOKEN_PARAMS;
  error = await rejection(untyped.token(withoutRedirect));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^redirect_uri tiene que ser un string, no undefined/);
  error = await rejection(untyped.token({ ...TOKEN_PARAMS, grant_type: "authorization_code" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /oauth.token no acepta "grant_type"/);
  error = await rejection(untyped.token(TOKEN_PARAMS, { apiKey: ACCESS_TOKEN }));
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /oauth.token no acepta apiKey/);
  // Tampoco lleva Idempotency-Key: pasarla es un error, como pasar apiKey.
  error = await rejection(untyped.token(TOKEN_PARAMS, { idempotencyKey: "canje-1" }));
  assert.ok(error instanceof RangeError);
  assert.equal(
    error.message,
    "oauth.token no acepta idempotencyKey en las opciones: no lleva Idempotency-Key, el code se " +
      "canjea una sola vez.",
  );
  error = await rejection(untyped.token(TOKEN_PARAMS, { idempotency_key: "canje-1" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  error = await rejection(untyped.token(OAUTH_CODE));
  assert.ok(error instanceof TypeError);
  assert.deepEqual(api.requests, []);
});

test("oauth.token: los errores del canje", async () => {
  const api = new MockAPI();
  const oauth = api.client(null).oauth;
  api.addError(401, "OAUTH_CLIENT_INVALID", "El client_id o el client_secret no son válidos.");
  let error = await rejection(oauth.token(TOKEN_PARAMS));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "OAUTH_CLIENT_INVALID");
  assert.equal(error.httpStatus, 401);
  assert.equal(error.idempotencyKey, null); // la request no llevó ninguna
  api.addError(400, "OAUTH_GRANT_INVALID");
  error = await rejection(oauth.token(TOKEN_PARAMS));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "OAUTH_GRANT_INVALID");
  assert.equal(error.idempotencyKey, null);
  assert.equal(api.requests.length, 2); // los 4xx no se reintentan
});

test("users.retrieve con el access_token", async () => {
  const api = new MockAPI();
  api.add(200, USER);
  const user = await api.client(ACCESS_TOKEN).users.retrieve(USER_ID);
  assert.equal(user.constructor, User);
  assert.equal(user.type, "personal");
  assert.equal(user.identification?.number, "34567890");
  assert.equal(user.address?.city, "Rosario");
  assert.equal(user.business, null);
  assert.equal(user.merchant?.name, "Almacén Ejemplo");
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", `/v1/users/${USER_ID}`]);
  assert.equal(request.headers.get("authorization"), `Bearer ${ACCESS_TOKEN}`);
  assert.equal(request.headers.get("idempotency-key"), null);
  api.add(200, USER);
  await api.client(ACCESS_TOKEN).users.retrieve("me");
  assert.equal(api.last.url.pathname, "/v1/users/me");
});

test("users.retrieve de otra cuenta da USER_NOT_FOUND", async () => {
  const api = new MockAPI();
  api.addError(404, "USER_NOT_FOUND");
  const error = await rejection(api.client(ACCESS_TOKEN).users.retrieve(PAYMENT_ID));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "USER_NOT_FOUND");
});

test("connect.orders.create", async () => {
  const api = new MockAPI();
  api.add(201, ORDER_PENDING);
  const order = await api.client(ACCESS_TOKEN).connect.orders.create(ORDER_PARAMS);
  assert.equal(order.constructor, ConnectOrder);
  assert.equal(order.status, "pending");
  assert.equal(order.fee, 500);
  assert.equal(order.net_amount, 44500);
  assert.equal(order.account, USER_ID);
  assert.equal(order.items[0]?.unit_price, 45000);
  assert.equal(order.bank_transfer.cvu, "0000123390456538582824");
  assert.ok(order.checkout_url.endsWith(ORDER_ID));
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["POST", "/v1/connect/orders"]);
  assert.equal(request.headers.get("authorization"), `Bearer ${ACCESS_TOKEN}`);
  assert.deepEqual(api.lastJson(), {
    items: [{ title: "Pedido 1042", quantity: 1, unit_price: 45000 }],
    fee: 500,
    external_reference: "pedido-1042",
    metadata: { pedido_id: "1042" },
    back_urls: ORDER_BACK_URLS,
    auto_return: "approved",
    notification_url: NOTIFICATION_URL,
  });
  // Sin clave propia, generamos un UUID v4 para esta llamada.
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(order.lastResponse?.idempotencyKey, key);
});

test("connect.orders.create manda los montos exactos y solo lo que pasás", async () => {
  const api = new MockAPI();
  api.add(201, ORDER_PENDING);
  await api.client(ACCESS_TOKEN).connect.orders.create(
    {
      items: [
        { title: "Remera", quantity: 2, unit_price: new FakeDecimal("22500.50") },
        { title: "Envio", quantity: 1, unit_price: "1500.00" },
      ],
      fee: "500.00",
      description: undefined,
      external_reference: null,
      back_urls: { success: null },
      expires_in: 3600,
    },
    { idempotencyKey: "pedido-1042-pago" },
  );
  assert.equal(
    api.last.body,
    '{"items":[{"title":"Remera","quantity":2,"unit_price":22500.5},' +
      '{"title":"Envio","quantity":1,"unit_price":1500}],"fee":500,"expires_in":3600}',
  );
  assert.equal(api.last.headers.get("idempotency-key"), "pedido-1042-pago");
});

const ORDER_INVALID: Array<
  [Record<string, unknown>, typeof TypeError | typeof RangeError, RegExp]
> = [
  [{}, TypeError, /^items tiene que ser una lista de ítems/],
  [{ items: ORDER_ITEMS[0] }, TypeError, /^items tiene que ser una lista de ítems/],
  [{ items: ["Pedido 1042"] }, TypeError, /^items\[0\] tiene que ser un objeto/],
  [{ items: [{ ...ORDER_ITEMS[0], price: 1 }] }, TypeError, /^items\[0\] no acepta "price"/],
  [{ items: [{ ...ORDER_ITEMS[0], unit_price: true }] }, TypeError, /^items\[0\]\.unit_price/],
  [{ items: [{ ...ORDER_ITEMS[0], unit_price: "mil" }] }, RangeError, /^items\[0\]\.unit_price/],
  [{ items: ORDER_ITEMS, fee: "mil" }, RangeError, /^fee/],
  [{ items: ORDER_ITEMS, fee: false }, TypeError, /^fee/],
  [{ items: ORDER_ITEMS, back_urls: "https://tienda.example.com" }, TypeError, /^back_urls/],
  [
    { items: ORDER_ITEMS, back_urls: { cancel: "https://tienda.example.com" } },
    TypeError,
    /^back_urls no acepta "cancel"/,
  ],
  [{ items: ORDER_ITEMS, metadata: "pedido 1042" }, TypeError, /^metadata/],
  [{ items: ORDER_ITEMS, marketplace_fee: 500 }, TypeError, /no acepta "marketplace_fee"/],
];

for (const [params, ErrorType, message] of ORDER_INVALID) {
  test(`connect.orders.create valida antes de mandar: ${JSON.stringify(params)}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client(ACCESS_TOKEN).connect.orders as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("connect.orders.create: la idempotencyKey va en las opciones", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client(ACCESS_TOKEN).connect.orders as any;
  let error = await rejection(untyped.create({ items: ORDER_ITEMS, idempotencyKey: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /va en las opciones/);
  error = await rejection(untyped.create({ items: ORDER_ITEMS }, { idempotency_key: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  assert.deepEqual(api.requests, []);
});

test("connect.orders.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, ORDER_SUCCEEDED);
  const order = await api.client(ACCESS_TOKEN).connect.orders.retrieve(ORDER_ID);
  assert.equal(order.status, "succeeded");
  assert.equal(order.amount_received, 45000);
  assert.equal(order.payer?.account, "0000123300602983525937");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["GET", `/v1/connect/orders/${ORDER_ID}`],
  );
  api.addError(404, "ORDER_NOT_FOUND", "No encontramos ese pago.");
  const error = await rejection(api.client(ACCESS_TOKEN).connect.orders.retrieve(PAYMENT_ID));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "ORDER_NOT_FOUND");
});

test("connect.orders.refund", async () => {
  const api = new MockAPI();
  api.add(200, ORDER_REFUNDED);
  const order = await api
    .client(ACCESS_TOKEN)
    .connect.orders.refund(ORDER_ID, { idempotencyKey: "reembolso-1" });
  assert.equal(order.status, "refunded");
  assert.equal(order.refunded_at, "2026-10-24T17:20:00Z");
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.pathname],
    ["POST", `/v1/connect/orders/${ORDER_ID}/refund`],
  );
  assert.equal(request.body, undefined); // el reembolso va sin body
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), "reembolso-1");
});

test("los errores de la cuenta conectada", async () => {
  const api = new MockAPI();
  const client = api.client(ACCESS_TOKEN);
  api.addError(401, "ACCESS_TOKEN_REVOKED");
  let error = await rejection(client.connect.orders.create(ORDER_PARAMS));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "ACCESS_TOKEN_REVOKED");
  api.addError(403, "CONNECTED_ACCOUNT_LOCKED", undefined, { reason: "kyc_required" });
  error = await rejection(client.connect.orders.create(ORDER_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.deepEqual(error.data, { reason: "kyc_required" });
  api.addError(403, "CONNECTED_ACCOUNT_NOT_CONFIGURED");
  error = await rejection(client.connect.orders.create(ORDER_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "CONNECTED_ACCOUNT_NOT_CONFIGURED");
  assert.equal(api.requests.length, 3); // los 4xx no se reintentan
});

// --- Raya Connect: payouts --------------------------------------------------------------------

const PAYOUT_PARAMS = { amount: 60000, destination: PAYOUT_DESTINATION };
const ORIGIN_UNAVAILABLE_MESSAGE =
  "Para enviar payouts, primero configurá el descriptor del comercio en Configuración › Negocio.";
const PAYOUTS_NOT_ACTIVATED_MESSAGE =
  "Los payouts todavía no están activados para tu cuenta. Activalos o mirá el estado de tu " +
  "solicitud en Negocios › Connect › Transferencias.";

test("connect.payouts.create", async () => {
  const api = new MockAPI();
  api.add(201, PAYOUT_PENDING);
  const payout = await api
    .client()
    .connect.payouts.create(
      { amount: new FakeDecimal("60000.00"), destination: PAYOUT_DESTINATION },
      { idempotencyKey: IDEMPOTENCY_KEY },
    );
  assert.equal(payout.constructor, ConnectPayout);
  assert.equal(payout.object, "connect.payout");
  assert.equal(payout.status, "pending");
  assert.equal(payout.amount, 60000);
  assert.equal(payout.processing_fee, 870.25);
  assert.equal(payout.net_amount, 59129.75);
  assert.equal(payout.origin.name, "Tienda Ejemplo");
  assert.equal(payout.counterparty.tax_id, "20345678902");
  assert.equal(payout.reference, null);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["POST", "https://api.raya.cash/v1/connect/payouts"],
  );
  // Solo amount y destination, y con la clave secreta: no lleva un access_token.
  assert.equal(request.body, `{"amount":60000,"destination":"${PAYOUT_DESTINATION}"}`);
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(payout.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

for (const [amount, expected] of [
  [60000.5, "60000.5"],
  ["60000.50", "60000.5"],
  [1, "1"],
  [60000n, "60000"],
] as const) {
  test(`connect.payouts.create con el monto ${String(amount)}`, async () => {
    const api = new MockAPI();
    api.add(201, PAYOUT_PENDING);
    await api
      .client()
      .connect.payouts.create({ amount, destination: "ana.ejemplo" }, { idempotencyKey: "k" });
    assert.equal(api.last.body, `{"amount":${expected},"destination":"ana.ejemplo"}`);
  });
}

test("connect.payouts.create exige la idempotencyKey y valida antes de mandar", async () => {
  const api = new MockAPI();
  const payouts = api.client().connect.payouts;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = payouts as any;
  let error = await rejection(untyped.create(PAYOUT_PARAMS));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^connect\.payouts\.create necesita idempotencyKey/);
  error = await rejection(untyped.create(PAYOUT_PARAMS, { idempotencyKey: null }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /idempotencyKey/);
  error = await rejection(payouts.create(PAYOUT_PARAMS, { idempotencyKey: "con espacios" }));
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /idempotencyKey/);
  error = await rejection(untyped.create({ amount: 1, destination: 123 }, { idempotencyKey: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /destination/);
  error = await rejection(untyped.create({ destination: "x" }, { idempotencyKey: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /amount/);
  error = await rejection(
    untyped.create({ amount: true, destination: "x" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /amount/);
  error = await rejection(
    untyped.create({ ...PAYOUT_PARAMS, idempotencyKey: "k" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /va en las opciones/);
  assert.deepEqual(api.requests, []);
});

for (const field of ["external_reference", "description", "metadata"]) {
  test(`connect.payouts.create no acepta ${field}: el body es amount y destination`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().connect.payouts as any;
    const error = await rejection(
      untyped.create({ ...PAYOUT_PARAMS, [field]: "x" }, { idempotencyKey: "k" }),
    );
    assert.ok(error instanceof TypeError);
    assert.equal(
      error.message,
      `connect.payouts.create no acepta "${field}": los parámetros son amount y destination.`,
    );
    assert.deepEqual(api.requests, []);
  });
}

test("connect.payouts.create reintenta con la misma Idempotency-Key y el mismo body", async () => {
  const api = new MockAPI();
  api.addError(503, "TEMPORARILY_UNAVAILABLE");
  api.add(201, PAYOUT_PENDING);
  const payout = await api
    .client()
    .connect.payouts.create(PAYOUT_PARAMS, { idempotencyKey: IDEMPOTENCY_KEY });
  assert.equal(payout.id, PAYOUT_ID);
  assert.equal(api.requests.length, 2);
  for (const request of api.requests) {
    assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
    assert.equal(request.body, `{"amount":60000,"destination":"${PAYOUT_DESTINATION}"}`);
  }
});

test("connect.payouts.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, PAYOUT_COMPLETED);
  const payout = await api.client().connect.payouts.retrieve(PAYOUT_ID);
  assert.equal(payout.constructor, ConnectPayout);
  assert.equal(payout.status, "completed");
  assert.equal(payout.reference, "M7Q2X9T4K1V6N3B8R5W0ZD");
  assert.equal(payout.origin.account, "0000123368198805021689");
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.pathname],
    ["GET", `/v1/connect/payouts/${PAYOUT_ID}`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(payout.lastResponse?.idempotencyKey, null);

  api.addError(404, "PAYOUT_NOT_FOUND", "No encontramos ese payout.");
  const error = await rejection(api.client().connect.payouts.retrieve("../balance"));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PAYOUT_NOT_FOUND");
  assert.equal(error.message, "No encontramos ese payout.");
  assert.equal(error.data, null);
  assert.equal(api.last.url.pathname, "/v1/connect/payouts/..%2Fbalance"); // el id va codificado
});

test("connect.payouts.list", async () => {
  const api = new MockAPI();
  api.add(200, PAYOUT_LIST);
  const page = await api.client().connect.payouts.list({
    status: "completed",
    created_gte: new Date(Date.UTC(2026, 9, 23, 3)),
    created_lt: "2026-10-24T00:00:00-03:00",
    limit: 2,
    cursor: "c1",
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((payout) => payout.constructor),
    [ConnectPayout],
  );
  assert.equal(page.has_more, false);
  assert.equal(page.next_cursor, null);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/connect/payouts"]);
  assert.deepEqual(Object.fromEntries(request.url.searchParams), {
    status: "completed",
    created_gte: "2026-10-23T03:00:00.000Z",
    created_lt: "2026-10-24T00:00:00-03:00",
    limit: "2",
    cursor: "c1",
  });
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // El "+" de un offset viaja codificado: si no, el servidor lo leería como un espacio.
  api.add(200, PAYOUT_LIST);
  await api.client().connect.payouts.list({ created_gte: "2026-10-23T00:00:00+00:00" });
  assert.match(api.last.url.search, /created_gte=2026-10-23T00%3A00%3A00%2B00%3A00/);
});

test("connect.payouts.list sin filtros", async () => {
  const api = new MockAPI();
  api.add(200, PAYOUT_LIST);
  await api.client().connect.payouts.list();
  assert.equal(api.last.url.href, "https://api.raya.cash/v1/connect/payouts");
});

test("connect.payouts.list no acepta direction ni otros filtros", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().connect.payouts as any;
  const error = await rejection(untyped.list({ direction: "outbound" }));
  assert.ok(error instanceof TypeError);
  assert.equal(
    error.message,
    'connect.payouts.list no acepta "direction": los parámetros son status, created_gte, ' +
      "created_lt, limit y cursor.",
  );
  assert.deepEqual(api.requests, []);
});

test("los errores de un payout", async () => {
  const api = new MockAPI();
  const client = api.client();
  const create = () => client.connect.payouts.create(PAYOUT_PARAMS, { idempotencyKey: "k" });

  api.addError(403, "PAYOUT_ORIGIN_UNAVAILABLE", ORIGIN_UNAVAILABLE_MESSAGE);
  let error = await rejection(create());
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "PAYOUT_ORIGIN_UNAVAILABLE");
  assert.equal(error.httpStatus, 403);
  assert.equal(error.message, ORIGIN_UNAVAILABLE_MESSAGE);
  assert.equal(error.data, null);
  assert.equal(error.idempotencyKey, "k");

  api.addError(403, "TRANSFERS_BLOCKED");
  error = await rejection(create());
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "TRANSFERS_BLOCKED");

  api.addError(422, "INSUFFICIENT_BALANCE");
  error = await rejection(create());
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "INSUFFICIENT_BALANCE");

  api.addError(422, "DESTINATION_NOT_FOUND");
  error = await rejection(create());
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "DESTINATION_NOT_FOUND");

  api.addError(409, "IDEMPOTENCY_KEY_REUSED");
  error = await rejection(create());
  assert.ok(error instanceof IdempotencyError);
  assert.equal(error.code, "IDEMPOTENCY_KEY_REUSED");

  assert.equal(api.requests.length, 5); // los 4xx (salvo IN_USE) no se reintentan
});

test("connect.payouts.create sin los payouts activados", async () => {
  // La cuenta todavía no los activó (o no aprobamos su solicitud): 403, sin descontar nada.
  const api = new MockAPI();
  api.addError(403, "PAYOUTS_NOT_ACTIVATED", PAYOUTS_NOT_ACTIVATED_MESSAGE);
  const error = await rejection(
    api.client().connect.payouts.create(PAYOUT_PARAMS, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "PAYOUTS_NOT_ACTIVATED");
  assert.equal(error.httpStatus, 403);
  assert.equal(error.message, PAYOUTS_NOT_ACTIVATED_MESSAGE);
  assert.equal(error.data, null);
  assert.equal(error.retryAfter, null);
  assert.equal(error.idempotencyKey, "k");
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["POST", "/v1/connect/payouts"]);
  assert.equal(request.headers.get("idempotency-key"), "k");
  assert.equal(api.requests.length, 1); // un 403 no se reintenta
});

// --- Identidad --------------------------------------------------------------------------------

const VERIFICATIONS_URL = "https://api.raya.cash/v1/identity/verifications";

test("identity.verifications.create manda el body en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(201, VERIFICATION_PENDING);
  const verification = await api.client().identity.verifications.create({
    expires_in: 86400,
    return_url: "https://tienda.example.com/cuenta",
    metadata: { plan: "pro" },
    external_reference: "cliente-8812",
    type: "document",
  });
  assert.equal(verification.constructor, IdentityVerification);
  assert.equal(verification.object, "identity.verification");
  assert.equal(verification.status, "pending");
  assert.equal(verification.url, VERIFICATION_PENDING.url);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", VERIFICATIONS_URL]);
  // El orden de identity/api_params.py, no el de los parámetros que pasaste.
  assert.equal(
    request.body,
    '{"type":"document","external_reference":"cliente-8812","metadata":{"plan":"pro"},' +
      '"return_url":"https://tienda.example.com/cuenta","expires_in":86400}',
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // Sin clave propia, generamos un UUID v4 para esta llamada.
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(verification.lastResponse?.idempotencyKey, key);
});

test("identity.verifications.create: una biometric manda su reference", async () => {
  const api = new MockAPI();
  api.add(201, VERIFICATION_BIOMETRIC_VERIFIED);
  const verification = await api
    .client()
    .identity.verifications.create({ type: "biometric", reference: VERIFICATION_ID });
  assert.equal(api.last.body, `{"type":"biometric","reference":"${VERIFICATION_ID}"}`);
  assert.equal(verification.id, BIOMETRIC_VERIFICATION_ID);
  assert.equal(verification.type, "biometric");
  assert.equal(verification.reference, VERIFICATION_ID);
  assert.equal(verification.checks.document.status, "not_applicable");
});

test("identity.verifications.create manda solo lo que pasás, con tu idempotencyKey", async () => {
  const api = new MockAPI();
  api.add(201, VERIFICATION_PENDING);
  const verification = await api.client().identity.verifications.create(
    {
      type: "document",
      external_reference: undefined,
      metadata: null,
      return_url: null,
      expires_in: undefined,
      reference: null,
    },
    { idempotencyKey: "alta-cliente-8812" },
  );
  assert.equal(api.last.body, '{"type":"document"}');
  assert.equal(api.last.headers.get("idempotency-key"), "alta-cliente-8812");
  assert.equal(verification.lastResponse?.idempotencyKey, "alta-cliente-8812");
});

const VERIFICATION_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    "document",
    TypeError,
    "identity.verifications.create recibe un objeto con sus parámetros (type, " +
      "external_reference, metadata, return_url, expires_in y reference).",
  ],
  [
    "un parámetro desconocido",
    { type: "document", expires: 3600 },
    TypeError,
    'identity.verifications.create no acepta "expires": los parámetros son type, ' +
      "external_reference, metadata, return_url, expires_in y reference.",
  ],
  [
    "la idempotencyKey entre los parámetros",
    { type: "document", idempotencyKey: "k" },
    TypeError,
    /^identity\.verifications\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
  [
    "metadata que es un array",
    { type: "document", metadata: ["a"] },
    TypeError,
    'metadata tiene que ser un objeto de string a string, como { plan: "pro" }.',
  ],
  ["metadata que es un string", { type: "document", metadata: "plan=pro" }, TypeError, /^metadata/],
];

for (const [label, params, ErrorType, message] of VERIFICATION_CREATE_INVALID) {
  test(`identity.verifications.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().identity.verifications as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("identity.verifications: las opciones se validan antes de mandar", async () => {
  const api = new MockAPI();
  const verifications = api.client().identity.verifications;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = verifications as any;
  let error = await rejection(
    verifications.create({ type: "document" }, { idempotencyKey: "con espacios" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^idempotencyKey tiene que tener de 1 a 255 caracteres/);
  error = await rejection(untyped.cancel(VERIFICATION_ID, { idempotency_key: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  // Los GET no llevan Idempotency-Key.
  for (const call of [
    () => untyped.retrieve(VERIFICATION_ID, { idempotencyKey: "k" }),
    () => untyped.files(VERIFICATION_ID, { idempotencyKey: "k" }),
    () => untyped.list({ status: "verified" }, { idempotencyKey: "k" }),
  ]) {
    error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "La Idempotency-Key solo va en los POST.");
  }
  assert.deepEqual(api.requests, []);
});

test("lo demás lo valida la API: identity.verifications.create({}) llega y vuelve PARAMETER_MISSING", async () => {
  const api = new MockAPI();
  api.addError(400, "PARAMETER_MISSING", "Falta el parámetro type.", { field: "type" });
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().identity.verifications as any;
  const error = await rejection(untyped.create({}));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_MISSING");
  assert.equal(error.param, "type");
  assert.equal(api.requests.length, 1); // los 4xx no se reintentan
  assert.equal(api.last.body, "{}");
});

test("identity.verifications.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, VERIFICATION_VERIFIED);
  const verification = await api.client().identity.verifications.retrieve(VERIFICATION_ID);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", `${VERIFICATIONS_URL}/${VERIFICATION_ID}`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(verification.constructor, IdentityVerification);
  assert.equal(verification.status, "verified");
  assert.equal(verification.person?.first_name, "María Laura");
  assert.equal(verification.person?.address.city, "Rosario");
  assert.equal(verification.person?.document.copy, "A");
  assert.equal(verification.checks.registry.face_match, "hit");
  assert.equal(verification.checks.liveness.confidence, 99.1);
  assert.equal(verification.amount, 1000);
  assert.equal(verification.lastResponse?.idempotencyKey, null);
});

test("identity.verifications.retrieve: una rechazada trae su motivo y nunca person", async () => {
  const api = new MockAPI();
  api.add(200, VERIFICATION_DECLINED);
  const verification = await api.client().identity.verifications.retrieve(VERIFICATION_ID);
  assert.equal(verification.status, "declined");
  assert.equal(verification.decline_reason?.code, "registry_data_mismatch");
  assert.equal(verification.checks.registry.data_match, false);
  assert.equal(verification.person, null);
  assert.equal(verification.amount, null);
});

test("identity.verifications: los ids van codificados en la ruta y con la clave de la llamada", async () => {
  const api = new MockAPI();
  api.add(200, VERIFICATION_PENDING);
  await api.client().identity.verifications.retrieve("../cancel");
  assert.equal(api.last.url.href, `${VERIFICATIONS_URL}/..%2Fcancel`);
  api.add(200, VERIFICATION_FILES);
  await api.client().identity.verifications.files("idv x/y", { apiKey: OTHER_KEY });
  assert.equal(api.last.url.pathname, "/v1/identity/verifications/idv%20x%2Fy/files");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

for (const method of ["retrieve", "cancel", "files"]) {
  for (const [value, message] of [
    ["", "verificationId no puede estar vacío."],
    ["   ", "verificationId no puede estar vacío."],
    [".", 'verificationId no puede ser "." ni "..".'],
    ["..", 'verificationId no puede ser "." ni "..".'],
  ]) {
    test(`identity.verifications.${method} rechaza el id ${JSON.stringify(value)}`, async () => {
      const api = new MockAPI();
      // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
      const untyped = api.client().identity.verifications as any;
      const error = await rejection(untyped[method](value));
      assert.ok(error instanceof RangeError);
      assert.equal(error.message, message);
      assert.deepEqual(api.requests, []);
    });
  }

  test(`identity.verifications.${method}: el id tiene que ser un string`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().identity.verifications as any;
    const error = await rejection(untyped[method](1234));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "verificationId tiene que ser un string, no number.");
    assert.deepEqual(api.requests, []);
  });
}

test("identity.verifications.list con todos los filtros, en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(200, VERIFICATION_LIST);
  const page = await api.client().identity.verifications.list({
    limit: 50,
    cursor: "c1",
    created_lt: "2026-10-25T00:00:00+00:00",
    created_gte: new Date("2026-11-10T03:00:00Z"),
    external_reference: "cliente 8812",
    type: "document",
    status: "verified",
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((verification) => verification.constructor),
    [IdentityVerification, IdentityVerification],
  );
  assert.equal(page.has_more, true);
  assert.equal(page.next_cursor, VERIFICATION_LIST.next_cursor);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/identity/verifications"]);
  assert.equal(request.body, undefined);
  // El "+" de un offset viaja codificado: si no, el servidor lo leería como un espacio.
  assert.equal(
    request.url.search,
    "?status=verified&type=document&external_reference=cliente+8812" +
      "&created_gte=2026-11-10T03%3A00%3A00.000Z&created_lt=2026-10-25T00%3A00%3A00%2B00%3A00" +
      "&limit=50&cursor=c1",
  );
});

test("identity.verifications.list sin filtros pide la URL pelada", async () => {
  const api = new MockAPI();
  api.add(200, { ...VERIFICATION_LIST, has_more: false, next_cursor: null });
  await api.client().identity.verifications.list();
  assert.equal(api.last.url.href, VERIFICATIONS_URL);
});

const VERIFICATION_LIST_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string]
> = [
  [
    "un filtro desconocido",
    { estado: "verified" },
    TypeError,
    'identity.verifications.list no acepta "estado": los parámetros son status, type, ' +
      "external_reference, created_gte, created_lt, limit y cursor.",
  ],
  [
    "direction, que es de las transferencias",
    { direction: "inbound" },
    TypeError,
    'identity.verifications.list no acepta "direction": los parámetros son status, type, ' +
      "external_reference, created_gte, created_lt, limit y cursor.",
  ],
  [
    "params que no son un objeto",
    "verified",
    TypeError,
    "identity.verifications.list recibe un objeto con sus parámetros (status, type, " +
      "external_reference, created_gte, created_lt, limit y cursor).",
  ],
  ["limit con decimales", { limit: 1.5 }, TypeError, "limit no acepta un número con decimales."],
  ["un boolean", { status: true }, TypeError, "status no puede ser un boolean."],
  [
    "un Date inválido",
    { created_gte: new Date("x") },
    RangeError,
    "created_gte es una fecha inválida.",
  ],
];

for (const [label, params, ErrorType, message] of VERIFICATION_LIST_INVALID) {
  test(`identity.verifications.list valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().identity.verifications as any;
    const error = await rejection(untyped.list(params));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("identity.verifications.cancel va sin body y con una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(200, VERIFICATION_CANCELED);
  const verification = await api.client().identity.verifications.cancel(VERIFICATION_ID);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["POST", `${VERIFICATIONS_URL}/${VERIFICATION_ID}/cancel`],
  );
  assert.equal(request.body, undefined); // sin body, como un reembolso
  assert.equal(request.headers.get("content-type"), null);
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(verification.lastResponse?.idempotencyKey, key);
  assert.equal(verification.constructor, IdentityVerification);
  assert.equal(verification.status, "canceled");
  assert.equal(verification.completed_at, "2026-10-24T18:30:00Z");
});

test("identity.verifications.cancel con tu idempotencyKey; repetido, devuelve la misma", async () => {
  const api = new MockAPI();
  const verifications = api.client().identity.verifications;
  api.add(200, VERIFICATION_CANCELED);
  api.add(200, VERIFICATION_CANCELED);
  const first = await verifications.cancel(VERIFICATION_ID, { idempotencyKey: "cancelar-1" });
  // Cancelar una que ya está canceled no es un error: la API la devuelve igual.
  const again = await verifications.cancel(VERIFICATION_ID);
  assert.equal(api.requests[0]?.headers.get("idempotency-key"), "cancelar-1");
  assert.equal(first.lastResponse?.idempotencyKey, "cancelar-1");
  assert.deepEqual([first.status, again.status], ["canceled", "canceled"]);
});

test("identity.verifications.files", async () => {
  const api = new MockAPI();
  api.add(200, VERIFICATION_FILES);
  const files = await api.client().identity.verifications.files(VERIFICATION_ID);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", `${VERIFICATIONS_URL}/${VERIFICATION_ID}/files`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(files.constructor, IdentityVerificationFiles);
  assert.equal(files.object, "identity.verification_files");
  assert.equal(files.front?.url, VERIFICATION_FILES.front.url);
  assert.equal(files.back?.url, VERIFICATION_FILES.back.url);
  assert.equal(files.selfie?.expires_at, VERIFICATION_FILES.selfie.expires_at);
  assert.equal(Object.getPrototypeOf(files.front), Object.prototype);
});

test("identity.verifications: sin clave propia, cada create y cada cancel genera la suya", async () => {
  const api = new MockAPI();
  const verifications = api.client().identity.verifications;
  api.add(201, VERIFICATION_PENDING);
  api.add(201, VERIFICATION_PENDING);
  api.add(200, VERIFICATION_CANCELED);
  api.add(200, VERIFICATION_CANCELED);
  const results = [
    await verifications.create({ type: "document" }),
    await verifications.create({ type: "document" }),
    await verifications.cancel(VERIFICATION_ID),
    await verifications.cancel(VERIFICATION_ID),
  ];
  const keys = api.requests.map((request) => request.headers.get("idempotency-key") ?? "");
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, 4);
  assert.deepEqual(
    results.map((verification) => verification.lastResponse?.idempotencyKey),
    keys,
  );
});

test("identity.verifications.create reintenta con la misma Idempotency-Key y el mismo body", async () => {
  const api = new MockAPI();
  api.addError(503, "TEMPORARILY_UNAVAILABLE");
  api.add(201, VERIFICATION_PENDING);
  const verification = await api
    .client()
    .identity.verifications.create({ type: "document", external_reference: "cliente-8812" });
  assert.equal(verification.id, VERIFICATION_ID);
  assert.equal(api.requests.length, 2);
  const [first, second] = api.requests;
  assert.match(first?.headers.get("idempotency-key") ?? "", UUID_V4);
  assert.equal(second?.headers.get("idempotency-key"), first?.headers.get("idempotency-key"));
  assert.equal(second?.body, first?.body);
  assert.equal(verification.lastResponse?.idempotencyKey, first?.headers.get("idempotency-key"));
});

test("identity.verifications: VERIFICATION_NOT_FOUND es NotFoundError", async () => {
  const api = new MockAPI();
  api.addError(404, "VERIFICATION_NOT_FOUND", "No encontramos esa verificación.");
  const error = await rejection(api.client().identity.verifications.retrieve(VERIFICATION_ID));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "VERIFICATION_NOT_FOUND");
  assert.equal(error.message, "No encontramos esa verificación.");
  assert.equal(error.requestId, "req_test00000000000000000001");
  assert.equal(api.requests.length, 1);
});

test("identity.verifications.cancel: VERIFICATION_NOT_CANCELABLE, una sola request y el estado en data", async () => {
  const api = new MockAPI();
  api.addError(
    409,
    "VERIFICATION_NOT_CANCELABLE",
    "Solo podés cancelar verificaciones pending o in_progress.",
    { status: "processing" },
  );
  const error = await rejection(
    api.client().identity.verifications.cancel(VERIFICATION_ID, { idempotencyKey: "c-1" }),
  );
  assert.ok(error instanceof ConflictError);
  assert.equal(error.code, "VERIFICATION_NOT_CANCELABLE");
  assert.deepEqual(error.data, { status: "processing" });
  assert.equal(error.idempotencyKey, "c-1");
  assert.equal(api.requests.length, 1); // un 409 que no es de idempotencia no se reintenta
});

test("identity.verifications.create: el tope de verificaciones (429 con Retry-After: 3600) no se reintenta", async () => {
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Llegaste al máximo de verificaciones por día.",
    { limit: "daily" },
    { headers: { "Retry-After": "3600" } },
  );
  const error = await rejection(api.client().identity.verifications.create({ type: "document" }));
  assert.ok(error instanceof RateLimitError);
  assert.equal(error.retryAfter, 3600);
  assert.deepEqual(error.data, { limit: "daily" });
  assert.equal(api.requests.length, 1); // más de 60 s: el SDK no espera, lanza el error
});

test("identity.verifications: una cuenta sin Identidad activada o una clave de prueba dan PermissionDeniedError", async () => {
  const api = new MockAPI();
  const verifications = api.client().identity.verifications;
  api.addError(403, "IDENTITY_NOT_ACTIVATED");
  let error = await rejection(verifications.create({ type: "document" }));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "IDENTITY_NOT_ACTIVATED");
  api.addError(
    403,
    "SANDBOX_NOT_SUPPORTED",
    "Este endpoint todavía no está disponible en un sandbox.",
  );
  error = await rejection(verifications.list());
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "SANDBOX_NOT_SUPPORTED");
  assert.equal(api.requests.length, 2); // los 4xx no se reintentan
});

// --- Raya PSP ---------------------------------------------------------------------------------

const PSP_CUSTOMERS_URL = "https://api.raya.cash/v1/psp/customers";
const PSP_TRANSFERS_URL = "https://api.raya.cash/v1/psp/transfers";
const PSP_NAME = "María Laura Ejemplo";
// Como lo escribe el SDK: JSON en ASCII, como json.dumps de Python.
const PSP_NAME_JSON = '"Mar\\u00eda Laura Ejemplo"';
const PSP_TRANSFER_PARAMS = {
  customer: PSP_CUSTOMER_ID,
  amount: 18350.5,
  destination: PSP_DESTINATION,
};
const PSP_TRANSFER_BODY = `{"customer":"${PSP_CUSTOMER_ID}","amount":18350.5,"destination":"${PSP_DESTINATION}"}`;
const PSP_KEY_MESSAGE =
  "psp.transfers.create necesita idempotencyKey: generá un UUID v4 con crypto.randomUUID(), " +
  "guardalo con la transferencia antes de llamar y reusalo en cada reintento: " +
  "psp.transfers.create({ customer, amount, destination }, { idempotencyKey }).";

test("psp.customers.create con una verificación de Identidad: solo identity_verification, 201 y el body en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(201, PSP_CUSTOMER_ACTIVE);
  const customer = await api.client().psp.customers.create({
    metadata: { plan: "pro" },
    external_reference: "cliente-8812",
    identity_verification: VERIFICATION_ID,
  });
  assert.equal(customer.constructor, PspCustomer);
  assert.equal(customer.object, "psp.customer");
  assert.equal(customer.id, PSP_CUSTOMER_ID);
  assert.equal(customer.status, "active");
  assert.equal(customer.cvu?.account, PSP_ACCOUNT);
  assert.equal(customer.cvu?.alias, "maria_ejemplo");
  assert.equal(customer.identity_verification, VERIFICATION_ID);
  // El CUIL, el nombre y person_type los toma la API de la verificación.
  assert.deepEqual(
    [customer.tax_id, customer.name, customer.person_type],
    [PSP_TAX_ID, PSP_NAME, "F"],
  );
  assert.equal(customer.lastResponse?.httpStatus, 201);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", PSP_CUSTOMERS_URL]);
  // El orden de pspexternal/api_params.py (CREATE_FIELDS), no el de los parámetros que pasaste.
  assert.equal(
    request.body,
    '{"identity_verification":"idv_3kT9vQ2mXw7Lp0aBcD4eF6gH","external_reference":"cliente-8812",' +
      '"metadata":{"plan":"pro"}}',
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // Sin clave propia, generamos un UUID v4 para esta llamada.
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(customer.lastResponse?.idempotencyKey, key);
});

test("psp.customers.create con las fotos: 202 verifying, con los datos y las tres URLs en orden, sin gender", async () => {
  const api = new MockAPI();
  api.add(202, PSP_CUSTOMER_VERIFYING);
  const customer = await api.client().psp.customers.create({
    selfie_url: PSP_PHOTO_URLS.selfie_url,
    document_back_url: PSP_PHOTO_URLS.document_back_url,
    document_front_url: PSP_PHOTO_URLS.document_front_url,
    person_type: "F",
    name: PSP_NAME,
    tax_id: PSP_TAX_ID,
    identity_verification: null,
  });
  // El sexo lo lee la API del frente del DNI: el body no lleva gender.
  assert.equal(
    api.last.body,
    `{"tax_id":"${PSP_TAX_ID}","name":${PSP_NAME_JSON},"person_type":"F",` +
      `"document_front_url":"${PSP_PHOTO_URLS.document_front_url}",` +
      `"document_back_url":"${PSP_PHOTO_URLS.document_back_url}",` +
      `"selfie_url":"${PSP_PHOTO_URLS.selfie_url}"}`,
  );
  // 202: seguimos en segundo plano y avisamos con psp.customer.activated o psp.customer.rejected.
  assert.equal(customer.lastResponse?.httpStatus, 202);
  assert.equal(customer.constructor, PspCustomer);
  assert.equal(customer.status, "verifying");
  assert.equal(customer.cvu, null);
  assert.equal(customer.identity_verification, null);
});

test("psp.customers.create de una persona jurídica: sin prueba de identidad, 202 verifying", async () => {
  const api = new MockAPI();
  api.add(202, PSP_COMPANY_VERIFYING);
  const company = await api.client().psp.customers.create(
    {
      tax_id: PSP_COMPANY_TAX_ID,
      name: "Distribuidora Ejemplo S. A.",
      person_type: "J",
      external_reference: "empresa-42",
    },
    { idempotencyKey: "alta-empresa-42" },
  );
  assert.equal(
    api.last.body,
    `{"tax_id":"${PSP_COMPANY_TAX_ID}","name":"Distribuidora Ejemplo S. A.","person_type":"J",` +
      '"external_reference":"empresa-42"}',
  );
  assert.equal(api.last.headers.get("idempotency-key"), "alta-empresa-42");
  assert.equal(company.lastResponse?.httpStatus, 202);
  assert.equal(company.id, PSP_COMPANY_ID);
  assert.equal(company.person_type, "J");
  assert.equal(company.status, "verifying");
  assert.deepEqual(company.metadata, {});
});

test("psp.customers.create manda solo lo que pasás, con tu idempotencyKey", async () => {
  const api = new MockAPI();
  api.add(201, PSP_CUSTOMER_ACTIVE);
  const customer = await api.client().psp.customers.create(
    {
      identity_verification: VERIFICATION_ID,
      tax_id: null,
      name: undefined,
      person_type: null,
      document_front_url: undefined,
      document_back_url: null,
      selfie_url: undefined,
      external_reference: null,
      metadata: null,
    },
    { idempotencyKey: "alta-cliente-8812" },
  );
  assert.equal(api.last.body, `{"identity_verification":"${VERIFICATION_ID}"}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-cliente-8812");
  assert.equal(customer.lastResponse?.idempotencyKey, "alta-cliente-8812");
});

const PSP_CREATE_NAMES =
  "identity_verification, tax_id, name, person_type, document_front_url, document_back_url, " +
  "selfie_url, external_reference y metadata";
// Sin identity_verification, los TypeError de tax_id y name terminan con esta pista.
const PSP_IDENTITY_HINT =
  " Si tu cliente se verificó con Raya Identity, mandá solo identity_verification.";
const PSP_TAX_ID_MESSAGE =
  "tax_id tiene que ser un string con el CUIL o CUIT de tu cliente, 11 dígitos sin guiones " +
  '(como "27123456781"), no';
const PSP_VERIFICATION_MESSAGE =
  "identity_verification tiene que ser un string con el id de una verificación de Identidad " +
  "(idv_…), no";

const PSP_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    PSP_TAX_ID,
    TypeError,
    `psp.customers.create recibe un objeto con sus parámetros (${PSP_CREATE_NAMES}).`,
  ],
  [
    "terms_accepted_at, que la API no tiene",
    { identity_verification: VERIFICATION_ID, terms_accepted_at: "2026-10-24T13:05:00-03:00" },
    TypeError,
    `psp.customers.create no acepta "terms_accepted_at": los parámetros son ${PSP_CREATE_NAMES}.`,
  ],
  [
    "gender, que la API ya no tiene (el sexo sale del frente del DNI)",
    { tax_id: PSP_TAX_ID, name: PSP_NAME, person_type: "F", gender: "F", ...PSP_PHOTO_URLS },
    TypeError,
    `psp.customers.create no acepta "gender": los parámetros son ${PSP_CREATE_NAMES}.`,
  ],
  [
    "la idempotencyKey entre los parámetros",
    { identity_verification: VERIFICATION_ID, idempotencyKey: "k" },
    TypeError,
    /^psp\.customers\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
  [
    "la verificación entera en identity_verification, en vez de su id",
    { identity_verification: IdentityVerification.constructFrom(VERIFICATION_VERIFIED) },
    TypeError,
    `${PSP_VERIFICATION_MESSAGE} IdentityVerification.`,
  ],
  [
    "un identity_verification numérico",
    { identity_verification: 1234 },
    TypeError,
    `${PSP_VERIFICATION_MESSAGE} number.`,
  ],
  [
    "un identity_verification que es un objeto",
    { identity_verification: { id: VERIFICATION_ID }, tax_id: PSP_TAX_ID },
    TypeError,
    `${PSP_VERIFICATION_MESSAGE} un objeto.`,
  ],
  [
    "sin parámetros: falta tax_id, con la pista de Identidad",
    {},
    TypeError,
    `${PSP_TAX_ID_MESSAGE} undefined.${PSP_IDENTITY_HINT}`,
  ],
  ["sin params", undefined, TypeError, `${PSP_TAX_ID_MESSAGE} undefined.${PSP_IDENTITY_HINT}`],
  [
    "un tax_id numérico",
    { tax_id: 27123456781, name: PSP_NAME, person_type: "F", ...PSP_PHOTO_URLS },
    TypeError,
    `${PSP_TAX_ID_MESSAGE} number.${PSP_IDENTITY_HINT}`,
  ],
  [
    "sin tax_id",
    { name: PSP_NAME, person_type: "F", ...PSP_PHOTO_URLS },
    TypeError,
    `${PSP_TAX_ID_MESSAGE} undefined.${PSP_IDENTITY_HINT}`,
  ],
  [
    "identity_verification en null, que es como no mandarlo",
    { identity_verification: null, name: PSP_NAME, person_type: "F" },
    TypeError,
    `${PSP_TAX_ID_MESSAGE} undefined.${PSP_IDENTITY_HINT}`,
  ],
  [
    "un name que no es un string",
    { tax_id: PSP_COMPANY_TAX_ID, name: null, person_type: "J" },
    TypeError,
    "name tiene que ser un string con el nombre y apellido o la razón social de tu cliente, " +
      `no null.${PSP_IDENTITY_HINT}`,
  ],
  [
    "metadata que es un array",
    { identity_verification: VERIFICATION_ID, metadata: ["a"] },
    TypeError,
    'metadata tiene que ser un objeto de string a string, como { plan: "pro" }.',
  ],
  [
    "metadata que es un string",
    {
      tax_id: PSP_COMPANY_TAX_ID,
      name: "Distribuidora Ejemplo S. A.",
      person_type: "J",
      metadata: "plan=pro",
    },
    TypeError,
    /^metadata tiene que ser un objeto/,
  ],
];

for (const [label, params, ErrorType, message] of PSP_CREATE_INVALID) {
  test(`psp.customers.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().psp.customers as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("lo demás lo valida la API: un person_type que falta o un tax_id con guiones llegan", async () => {
  const api = new MockAPI();
  const customers = api.client().psp.customers;
  api.addError(400, "PARAMETER_MISSING", "Falta el parámetro person_type.", {
    field: "person_type",
  });
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  let error = await rejection((customers as any).create({ tax_id: PSP_TAX_ID, name: PSP_NAME }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_MISSING");
  assert.equal(error.param, "person_type");
  assert.equal(api.last.body, `{"tax_id":"${PSP_TAX_ID}","name":${PSP_NAME_JSON}}`);
  api.addError(
    400,
    "PARAMETER_INVALID",
    "tax_id tiene que ser un CUIL o CUIT válido: 11 dígitos, sin guiones.",
    { field: "tax_id" },
  );
  error = await rejection(
    customers.create({
      tax_id: "27-12345678-1",
      name: PSP_NAME,
      person_type: "F",
      ...PSP_PHOTO_URLS,
    }),
  );
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, "tax_id");
  assert.equal(api.requests.length, 2); // los 4xx no se reintentan
});

test("la forma de psp.customers.create la responde la API: datos de más con identity_verification, fotos que faltan o sobran", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().psp.customers as any;
  const extra =
    "Con identity_verification no mandes tax_id, name, person_type ni fotos: los tomamos de la " +
    "verificación.";

  // Con identity_verification, un dato de más (aunque no sea un string) viaja igual: la API
  // responde con el primero en el orden de CREATE_FIELDS.
  api.addError(400, "PARAMETER_INVALID", extra, { field: "tax_id" });
  let error = await rejection(
    untyped.create({
      person_type: "F",
      name: PSP_NAME,
      tax_id: 27123456781,
      identity_verification: VERIFICATION_ID,
    }),
  );
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_INVALID");
  assert.equal(error.param, "tax_id");
  assert.equal(error.message, extra);
  assert.equal(
    api.last.body,
    `{"identity_verification":"${VERIFICATION_ID}","tax_id":27123456781,` +
      `"name":${PSP_NAME_JSON},"person_type":"F"}`,
  );

  api.addError(400, "PARAMETER_INVALID", extra, { field: "selfie_url" });
  error = await rejection(
    untyped.create({
      identity_verification: VERIFICATION_ID,
      selfie_url: PSP_PHOTO_URLS.selfie_url,
    }),
  );
  assert.equal(error.param, "selfie_url");
  assert.equal(
    api.last.body,
    `{"identity_verification":"${VERIFICATION_ID}","selfie_url":"${PSP_PHOTO_URLS.selfie_url}"}`,
  );

  // Una persona humana sin identity_verification necesita las tres fotos.
  api.addError(400, "PARAMETER_MISSING", "Falta el parámetro document_front_url.", {
    field: "document_front_url",
  });
  error = await rejection(untyped.create({ tax_id: PSP_TAX_ID, name: PSP_NAME, person_type: "F" }));
  assert.equal(error.code, "PARAMETER_MISSING");
  assert.equal(error.param, "document_front_url");
  assert.equal(
    api.last.body,
    `{"tax_id":"${PSP_TAX_ID}","name":${PSP_NAME_JSON},"person_type":"F"}`,
  );

  // Y una persona jurídica no lleva fotos.
  api.addError(400, "PARAMETER_INVALID", "document_front_url solo se usa con person_type F.", {
    field: "document_front_url",
  });
  error = await rejection(
    untyped.create({
      tax_id: PSP_COMPANY_TAX_ID,
      name: "Distribuidora Ejemplo S. A.",
      person_type: "J",
      document_front_url: PSP_PHOTO_URLS.document_front_url,
    }),
  );
  assert.equal(error.param, "document_front_url");
  assert.equal(api.requests.length, 4); // los 4xx no se reintentan
});

test("los chequeos de la verificación los responde la API, en identity_verification", async () => {
  const api = new MockAPI();
  const customers = api.client().psp.customers;
  const messages = [
    // Sin un CUIL válido (por ejemplo, sexo X sin CUIL en el RENAPER) no hay tax_id que tomar.
    "Esa verificación no tiene un CUIL válido: creá el cliente con tax_id, name, person_type y " +
      "las fotos.",
    "identity_verification no puede ser de la persona titular de tu cuenta.",
  ];
  for (const message of messages) {
    api.addError(400, "PARAMETER_INVALID", message, { field: "identity_verification" });
    const error = await rejection(customers.create({ identity_verification: VERIFICATION_ID }));
    assert.ok(error instanceof InvalidRequestError);
    assert.equal(error.code, "PARAMETER_INVALID");
    assert.equal(error.param, "identity_verification");
    assert.equal(error.message, message);
  }
  // Una verificación que ya usaste para otro cliente: el id de ese cliente, en error.data.customer.
  api.addError(409, "CUSTOMER_ALREADY_EXISTS", "Ya tenés un cliente con ese CUIL o CUIT.", {
    customer: PSP_CUSTOMER_ID,
  });
  const error = await rejection(customers.create({ identity_verification: VERIFICATION_ID }));
  assert.ok(error instanceof ConflictError);
  assert.equal(error.code, "CUSTOMER_ALREADY_EXISTS");
  assert.equal(error.data?.customer, PSP_CUSTOMER_ID);
  assert.equal(api.requests.length, 3);
  for (const request of api.requests) {
    assert.equal(request.body, `{"identity_verification":"${VERIFICATION_ID}"}`);
  }
});

test("psp: las opciones se validan antes de mandar y los GET no llevan Idempotency-Key", async () => {
  const api = new MockAPI();
  const psp = api.client().psp;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = psp as any;
  const params: PspCustomerCreateParams = { tax_id: PSP_TAX_ID, name: PSP_NAME, person_type: "J" };
  let error = await rejection(psp.customers.create(params, { idempotencyKey: "con espacios" }));
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^idempotencyKey tiene que tener de 1 a 255 caracteres/);
  error = await rejection(untyped.customers.block(PSP_CUSTOMER_ID, { idempotency_key: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  for (const call of [
    () => untyped.customers.retrieve(PSP_CUSTOMER_ID, { idempotencyKey: "k" }),
    () => untyped.customers.retrieveBalance(PSP_CUSTOMER_ID, { idempotencyKey: "k" }),
    () => untyped.customers.list({ status: "active" }, { idempotencyKey: "k" }),
    () => untyped.transfers.retrieve(PSP_OUTBOUND_ID, { idempotencyKey: "k" }),
    () => untyped.transfers.list({ customer: PSP_CUSTOMER_ID }, { idempotencyKey: "k" }),
    () => untyped.balance.retrieve({ idempotencyKey: "k" }),
  ]) {
    error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "La Idempotency-Key solo va en los POST.");
  }
  assert.deepEqual(api.requests, []);
});

test("psp.customers.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, PSP_CUSTOMER_WITH_BALANCE);
  const customer = await api.client().psp.customers.retrieve(PSP_CUSTOMER_ID);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", `${PSP_CUSTOMERS_URL}/${PSP_CUSTOMER_ID}`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(customer.constructor, PspCustomer);
  assert.equal(customer.balance, 23649.5);
  assert.equal(customer.cvu?.holder_name, "MARIA LAURA EJEMPLO");
  assert.equal(customer.cvu?.status, "active");
  assert.equal(customer.blocked_by, null);
  assert.equal(customer.decline_reason, null);
  assert.equal(Object.getPrototypeOf(customer.cvu), Object.prototype);
  assert.equal(customer.lastResponse?.httpStatus, 200);
  assert.equal(customer.lastResponse?.idempotencyKey, null);
});

test("psp.customers.retrieve: rejected y failed traen su motivo", async () => {
  const api = new MockAPI();
  api.add(200, PSP_CUSTOMER_REJECTED);
  api.add(200, PSP_CUSTOMER_FAILED);
  const rejected = await api.client().psp.customers.retrieve(PSP_CUSTOMER_ID);
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.decline_reason?.code, "face_mismatch");
  assert.equal(rejected.cvu, null);
  const failed = await api.client().psp.customers.retrieve(PSP_CUSTOMER_ID);
  assert.equal(failed.status, "failed");
  assert.equal(failed.decline_reason?.code, "bank_rejected");
});

test("psp: los ids van codificados en la ruta y con la clave de la llamada", async () => {
  const api = new MockAPI();
  api.add(200, PSP_CUSTOMER_ACTIVE);
  await api.client().psp.customers.retrieve("../balance");
  assert.equal(api.last.url.href, `${PSP_CUSTOMERS_URL}/..%2Fbalance`);
  api.add(200, PSP_CUSTOMER_BLOCKED);
  await api.client().psp.customers.block("pspc x/y", { apiKey: OTHER_KEY });
  assert.equal(api.last.url.pathname, "/v1/psp/customers/pspc%20x%2Fy/block");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  api.add(200, PSP_TRANSFER_INBOUND);
  await api.client().psp.transfers.retrieve("pspt_1?x=#y");
  assert.equal(api.last.url.pathname, "/v1/psp/transfers/pspt_1%3Fx%3D%23y");
  assert.equal(api.last.url.search, "");
});

for (const method of ["retrieve", "retrieveBalance", "block", "unblock", "close", "recreate"]) {
  for (const [value, message] of [
    ["", "customerId no puede estar vacío."],
    ["   ", "customerId no puede estar vacío."],
    [".", 'customerId no puede ser "." ni "..".'],
    ["..", 'customerId no puede ser "." ni "..".'],
  ]) {
    test(`psp.customers.${method} rechaza el id ${JSON.stringify(value)}`, async () => {
      const api = new MockAPI();
      // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
      const untyped = api.client().psp.customers as any;
      const error = await rejection(untyped[method](value));
      assert.ok(error instanceof RangeError);
      assert.equal(error.message, message);
      assert.deepEqual(api.requests, []);
    });
  }

  test(`psp.customers.${method}: el id tiene que ser un string`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().psp.customers as any;
    const error = await rejection(untyped[method](1234));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "customerId tiene que ser un string, no number.");
    assert.deepEqual(api.requests, []);
  });
}

test("psp.transfers.retrieve rechaza los ids vacíos, «.» y «..» y los que no son string", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().psp.transfers as any;
  for (const [value, ErrorType, message] of [
    ["", RangeError, "transferId no puede estar vacío."],
    ["..", RangeError, 'transferId no puede ser "." ni "..".'],
    [42, TypeError, "transferId tiene que ser un string, no number."],
  ] as const) {
    const error = await rejection(untyped.retrieve(value));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
  }
  assert.deepEqual(api.requests, []);
});

test("psp.customers.list con todos los filtros, en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(200, PSP_CUSTOMER_LIST);
  const page = await api.client().psp.customers.list({
    cursor: "c1",
    limit: 50,
    created_lt: "2026-11-01T00:00:00-03:00",
    created_gte: new Date("2026-10-01T03:00:00Z"),
    external_reference: "cliente 8812",
    status: "active",
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((customer) => customer.constructor),
    [PspCustomer, PspCustomer],
  );
  assert.equal(page.has_more, true);
  assert.equal(page.next_cursor, PSP_CUSTOMER_LIST.next_cursor);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/psp/customers"]);
  assert.equal(request.body, undefined);
  // El orden de LIST_CUSTOMER_FIELDS de la API.
  assert.equal(
    request.url.search,
    "?status=active&external_reference=cliente+8812&created_gte=2026-10-01T03%3A00%3A00.000Z" +
      "&created_lt=2026-11-01T00%3A00%3A00-03%3A00&limit=50&cursor=c1",
  );
});

test("psp.customers.list sin filtros pide la URL pelada", async () => {
  const api = new MockAPI();
  api.add(200, { ...PSP_CUSTOMER_LIST, has_more: false, next_cursor: null });
  await api.client().psp.customers.list();
  assert.equal(api.last.url.href, PSP_CUSTOMERS_URL);
});

const PSP_LIST_INVALID: Array<
  [string, string, unknown, typeof TypeError | typeof RangeError, string]
> = [
  [
    "customers",
    "tax_id, que iría en la URL (es un dato personal)",
    { tax_id: PSP_TAX_ID },
    TypeError,
    'psp.customers.list no acepta "tax_id": los parámetros son status, external_reference, ' +
      "created_gte, created_lt, limit y cursor.",
  ],
  [
    "customers",
    "direction, que es de las transferencias",
    { direction: "inbound" },
    TypeError,
    'psp.customers.list no acepta "direction": los parámetros son status, external_reference, ' +
      "created_gte, created_lt, limit y cursor.",
  ],
  [
    "customers",
    "params que no son un objeto",
    "active",
    TypeError,
    "psp.customers.list recibe un objeto con sus parámetros (status, external_reference, " +
      "created_gte, created_lt, limit y cursor).",
  ],
  [
    "customers",
    "limit con decimales",
    { limit: 1.5 },
    TypeError,
    "limit no acepta un número con decimales.",
  ],
  ["customers", "un boolean", { status: true }, TypeError, "status no puede ser un boolean."],
  [
    "customers",
    "un Date inválido",
    { created_gte: new Date("x") },
    RangeError,
    "created_gte es una fecha inválida.",
  ],
  [
    "transfers",
    "external_reference, que es de los clientes",
    { external_reference: "cliente-8812" },
    TypeError,
    'psp.transfers.list no acepta "external_reference": los parámetros son customer, direction, ' +
      "status, created_gte, created_lt, limit y cursor.",
  ],
  [
    "transfers",
    "params que no son un objeto",
    PSP_CUSTOMER_ID,
    TypeError,
    "psp.transfers.list recibe un objeto con sus parámetros (customer, direction, status, " +
      "created_gte, created_lt, limit y cursor).",
  ],
  [
    "transfers",
    "un customer que es un objeto",
    { customer: {} },
    TypeError,
    "customer no acepta un objeto.",
  ],
];

for (const [service, label, params, ErrorType, message] of PSP_LIST_INVALID) {
  test(`psp.${service}.list valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().psp as any;
    const error = await rejection(untyped[service].list(params));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("psp.customers.retrieveBalance", async () => {
  const api = new MockAPI();
  api.add(200, PSP_CUSTOMER_BALANCE);
  const balance = await api.client().psp.customers.retrieveBalance(PSP_CUSTOMER_ID);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", `${PSP_CUSTOMERS_URL}/${PSP_CUSTOMER_ID}/balance`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(balance.constructor, PspCustomerBalance);
  assert.equal(balance.object, "psp.customer_balance");
  assert.equal(balance.customer, PSP_CUSTOMER_ID);
  assert.equal(balance.available, 23649.5);
  assert.equal(balance.transferable, 23649.5);
  assert.equal(balance.currency, "ARS");
});

const PSP_ACTIONS: Array<["block" | "unblock" | "close" | "recreate", Record<string, unknown>]> = [
  ["block", PSP_CUSTOMER_BLOCKED],
  ["unblock", PSP_CUSTOMER_WITH_BALANCE],
  ["close", PSP_CUSTOMER_CLOSED],
  ["recreate", PSP_CUSTOMER_ACTIVE],
];

for (const [action, response] of PSP_ACTIONS) {
  test(`psp.customers.${action} va sin body y con una Idempotency-Key generada`, async () => {
    const api = new MockAPI();
    api.add(200, response);
    const customer = await api.client().psp.customers[action](PSP_CUSTOMER_ID);
    const request = api.last;
    assert.deepEqual(
      [request.method, request.url.href],
      ["POST", `${PSP_CUSTOMERS_URL}/${PSP_CUSTOMER_ID}/${action}`],
    );
    assert.equal(request.body, undefined); // sin body, como un reembolso
    assert.equal(request.headers.get("content-type"), null);
    assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
    const key = request.headers.get("idempotency-key") ?? "";
    assert.match(key, UUID_V4);
    assert.equal(customer.lastResponse?.idempotencyKey, key);
    assert.equal(customer.constructor, PspCustomer);
    assert.equal(customer.status, response.status);
  });

  test(`psp.customers.${action} con tu idempotencyKey`, async () => {
    const api = new MockAPI();
    api.add(200, response);
    const customer = await api
      .client()
      .psp.customers[action](PSP_CUSTOMER_ID, { idempotencyKey: `${action}-1` });
    assert.equal(api.last.headers.get("idempotency-key"), `${action}-1`);
    assert.equal(customer.lastResponse?.idempotencyKey, `${action}-1`);
  });
}

test("psp.customers.close: el CVU queda closing, con el saldo intacto", async () => {
  const api = new MockAPI();
  api.add(200, PSP_CUSTOMER_CLOSED);
  const customer = await api.client().psp.customers.close(PSP_CUSTOMER_ID);
  assert.equal(customer.status, "closed");
  assert.equal(customer.balance, 23649.5);
  assert.equal(customer.cvu?.status, "closing");
  assert.equal(customer.cvu?.closed_at, "2026-10-24T19:00:00Z");
});

test("psp.customers.recreate: 202 pending mientras creamos el CVU", async () => {
  const api = new MockAPI();
  api.add(202, PSP_CUSTOMER_PENDING);
  const customer = await api.client().psp.customers.recreate(PSP_CUSTOMER_ID);
  assert.equal(customer.lastResponse?.httpStatus, 202);
  assert.equal(customer.status, "pending");
  assert.equal(customer.cvu?.account, PSP_ACCOUNT);
  assert.equal(customer.cvu?.alias, null);
});

test("psp.customers: CUSTOMER_STATUS_CONFLICT es ConflictError, con status y blocked_by, sin reintentos", async () => {
  const api = new MockAPI();
  const customers = api.client().psp.customers;
  const message = "El cliente no está en un estado que permita esta operación. Revisá su status.";
  api.addError(409, "CUSTOMER_STATUS_CONFLICT", message, { status: "blocked", blocked_by: "raya" });
  let error = await rejection(customers.unblock(PSP_CUSTOMER_ID, { idempotencyKey: "u-1" }));
  assert.ok(error instanceof ConflictError);
  assert.ok(!(error instanceof IdempotencyError));
  assert.equal(error.code, "CUSTOMER_STATUS_CONFLICT");
  assert.equal(error.message, message);
  assert.deepEqual(error.data, { status: "blocked", blocked_by: "raya" });
  assert.equal(error.idempotencyKey, "u-1");
  api.addError(409, "CUSTOMER_STATUS_CONFLICT", message, { status: "verifying", blocked_by: null });
  error = await rejection(customers.block(PSP_CUSTOMER_ID));
  assert.ok(error instanceof ConflictError);
  assert.deepEqual(error.data, { status: "verifying", blocked_by: null });
  api.addError(404, "CUSTOMER_NOT_FOUND", "No encontramos ese cliente.");
  error = await rejection(customers.close(PSP_CUSTOMER_ID));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "CUSTOMER_NOT_FOUND");
  assert.equal(error.data, null);
  assert.equal(api.requests.length, 3); // un 409 que no es de idempotencia no se reintenta
});

test("psp: sin clave propia, cada create y cada acción genera la suya", async () => {
  const api = new MockAPI();
  const customers = api.client().psp.customers;
  api.add(201, PSP_CUSTOMER_ACTIVE);
  api.add(201, PSP_CUSTOMER_ACTIVE);
  api.add(200, PSP_CUSTOMER_BLOCKED);
  api.add(200, PSP_CUSTOMER_BLOCKED);
  const params: PspCustomerCreateParams = { identity_verification: VERIFICATION_ID };
  const results = [
    await customers.create(params),
    await customers.create(params),
    await customers.block(PSP_CUSTOMER_ID),
    await customers.block(PSP_CUSTOMER_ID),
  ];
  const keys = api.requests.map((request) => request.headers.get("idempotency-key") ?? "");
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, 4);
  assert.deepEqual(
    results.map((customer) => customer.lastResponse?.idempotencyKey),
    keys,
  );
});

test("psp.customers.create reintenta con la misma Idempotency-Key y el mismo body", async () => {
  const api = new MockAPI();
  // El banco no respondió y no se creó nada: el SDK reintenta (Retry-After de 60 s o menos).
  api.addError(503, "BANK_UNAVAILABLE", "No pudimos completar la operación.", null, {
    headers: { "Retry-After": "60" },
  });
  api.add(201, PSP_CUSTOMER_ACTIVE);
  const customer = await api.client().psp.customers.create({
    identity_verification: VERIFICATION_ID,
    external_reference: "cliente-8812",
  });
  assert.equal(customer.id, PSP_CUSTOMER_ID);
  assert.equal(api.requests.length, 2);
  const [first, second] = api.requests;
  assert.match(first?.headers.get("idempotency-key") ?? "", UUID_V4);
  assert.equal(second?.headers.get("idempotency-key"), first?.headers.get("idempotency-key"));
  assert.equal(
    first?.body,
    `{"identity_verification":"${VERIFICATION_ID}","external_reference":"cliente-8812"}`,
  );
  assert.equal(second?.body, first?.body);
});

test("psp.transfers.create: el body en el orden del contrato y la idempotencyKey tuya", async () => {
  const api = new MockAPI();
  api.add(201, PSP_TRANSFER_OUTBOUND_PENDING);
  const transfer = await api.client().psp.transfers.create(
    {
      destination: PSP_DESTINATION,
      amount: new FakeDecimal("18350.50"),
      customer: PSP_CUSTOMER_ID,
    },
    { idempotencyKey: IDEMPOTENCY_KEY },
  );
  assert.equal(transfer.constructor, PspTransfer);
  assert.equal(transfer.object, "psp.transfer");
  assert.equal(transfer.id, PSP_OUTBOUND_ID);
  assert.equal(transfer.customer, PSP_CUSTOMER_ID);
  assert.equal(transfer.direction, "outbound");
  assert.equal(transfer.status, "pending");
  assert.equal(transfer.amount, 18350.5);
  assert.equal(transfer.fee, 61.37);
  assert.equal(transfer.net_amount, 18289.13);
  assert.equal(transfer.account, PSP_ACCOUNT);
  assert.equal(transfer.counterparty.name, "Proveedora Ejemplo S. A.");
  assert.equal(Object.getPrototypeOf(transfer.counterparty), Object.prototype);
  assert.equal(transfer.reference, null);
  assert.equal(transfer.lastResponse?.httpStatus, 201);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", PSP_TRANSFERS_URL]);
  // customer, amount y destination: el orden de TRANSFER_FIELDS, con el monto exacto.
  assert.equal(request.body, PSP_TRANSFER_BODY);
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(transfer.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

for (const [amount, expected] of [
  [18350.5, "18350.5"],
  ["18350.50", "18350.5"],
  [" 1500 ", "1500"],
  [1, "1"],
  [18350n, "18350"],
] as const) {
  test(`psp.transfers.create con el monto ${JSON.stringify(String(amount))}`, async () => {
    const api = new MockAPI();
    api.add(201, PSP_TRANSFER_OUTBOUND_PENDING);
    await api
      .client()
      .psp.transfers.create(
        { customer: PSP_CUSTOMER_ID, amount, destination: "proveedor.ejemplo" },
        { idempotencyKey: "k" },
      );
    assert.equal(
      api.last.body,
      `{"customer":"${PSP_CUSTOMER_ID}","amount":${expected},"destination":"proveedor.ejemplo"}`,
    );
  });
}

test("psp.transfers.create a una cuenta de Raya vuelve completed, con reference", async () => {
  const api = new MockAPI();
  api.add(201, PSP_TRANSFER_OUTBOUND_COMPLETED);
  const transfer = await api
    .client()
    .psp.transfers.create(PSP_TRANSFER_PARAMS, { idempotencyKey: "k" });
  assert.equal(transfer.status, "completed");
  assert.equal(transfer.reference, "P5W9K2T7N4X1R8M3V6B0QH");
});

test("psp.transfers.create exige la idempotencyKey y valida antes de mandar", async () => {
  const api = new MockAPI();
  const transfers = api.client().psp.transfers;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = transfers as any;
  let error = await rejection(untyped.create(PSP_TRANSFER_PARAMS));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, PSP_KEY_MESSAGE);
  error = await rejection(untyped.create(PSP_TRANSFER_PARAMS, {}));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, PSP_KEY_MESSAGE);
  error = await rejection(untyped.create(PSP_TRANSFER_PARAMS, { idempotencyKey: null }));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, PSP_KEY_MESSAGE);
  error = await rejection(untyped.create(PSP_TRANSFER_PARAMS, { idempotencyKey: 123 }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^idempotencyKey tiene que ser un string/);
  error = await rejection(
    transfers.create(PSP_TRANSFER_PARAMS, { idempotencyKey: "con espacios" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /idempotencyKey/);
  error = await rejection(
    untyped.create({ ...PSP_TRANSFER_PARAMS, customer: 42 }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.equal(
    error.message,
    "customer tiene que ser un string con el id del cliente (pspc_…), no number.",
  );
  error = await rejection(
    untyped.create({ amount: 1, destination: PSP_DESTINATION }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^customer tiene que ser un string/);
  error = await rejection(
    untyped.create({ ...PSP_TRANSFER_PARAMS, destination: 123 }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^destination tiene que ser un string/);
  error = await rejection(
    untyped.create({ customer: PSP_CUSTOMER_ID, destination: "x" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^amount/);
  error = await rejection(
    untyped.create({ ...PSP_TRANSFER_PARAMS, amount: true }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^amount no puede ser un boolean/);
  error = await rejection(
    untyped.create({ ...PSP_TRANSFER_PARAMS, amount: "NaN" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^amount tiene que ser un número finito/);
  error = await rejection(
    untyped.create({ ...PSP_TRANSFER_PARAMS, idempotencyKey: "k" }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /va en las opciones/);
  assert.deepEqual(api.requests, []);
});

for (const field of ["description", "external_reference", "tax_id"]) {
  test(`psp.transfers.create no acepta ${field}: el body es customer, amount y destination`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().psp.transfers as any;
    const error = await rejection(
      untyped.create({ ...PSP_TRANSFER_PARAMS, [field]: "x" }, { idempotencyKey: "k" }),
    );
    assert.ok(error instanceof TypeError);
    assert.equal(
      error.message,
      `psp.transfers.create no acepta "${field}": los parámetros son customer, amount y destination.`,
    );
    assert.deepEqual(api.requests, []);
  });
}

test("psp.transfers.create reintenta con la misma Idempotency-Key y el mismo body", async () => {
  const api = new MockAPI();
  api.failWith(networkError("ECONNRESET"));
  api.addError(503, "TEMPORARILY_UNAVAILABLE");
  api.add(201, PSP_TRANSFER_OUTBOUND_PENDING);
  const transfer = await api
    .client()
    .psp.transfers.create(PSP_TRANSFER_PARAMS, { idempotencyKey: IDEMPOTENCY_KEY });
  assert.equal(transfer.id, PSP_OUTBOUND_ID);
  assert.equal(api.requests.length, 3);
  for (const request of api.requests) {
    assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
    assert.equal(request.body, PSP_TRANSFER_BODY);
  }
});

test("psp.transfers.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, PSP_TRANSFER_INBOUND);
  const transfer = await api.client().psp.transfers.retrieve(PSP_INBOUND_ID);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", `${PSP_TRANSFERS_URL}/${PSP_INBOUND_ID}`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(transfer.constructor, PspTransfer);
  assert.equal(transfer.direction, "inbound");
  assert.equal(transfer.status, "completed");
  assert.equal(transfer.net_amount, 41866.1);
  assert.equal(transfer.counterparty.alias, null);
  assert.equal(transfer.description, "Alquiler noviembre");

  api.addError(404, "TRANSFER_NOT_FOUND", "No encontramos esa transferencia.");
  const error = await rejection(api.client().psp.transfers.retrieve(PSP_OUTBOUND_ID));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "TRANSFER_NOT_FOUND");
  assert.equal(api.requests.length, 2);
});

test("psp.transfers.list con todos los filtros, en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(200, PSP_TRANSFER_LIST);
  const page = await api.client().psp.transfers.list({
    cursor: "c1",
    limit: 2,
    created_lt: "2026-10-25T00:00:00+00:00",
    created_gte: new Date(Date.UTC(2026, 9, 24, 3)),
    status: "completed",
    direction: "outbound",
    customer: PSP_CUSTOMER_ID,
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((transfer) => transfer.constructor),
    [PspTransfer, PspTransfer],
  );
  assert.equal(page.has_more, false);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/psp/transfers"]);
  // El orden de LIST_TRANSFER_FIELDS de la API; el "+" de un offset viaja codificado.
  assert.equal(
    request.url.search,
    `?customer=${PSP_CUSTOMER_ID}&direction=outbound&status=completed` +
      "&created_gte=2026-10-24T03%3A00%3A00.000Z&created_lt=2026-10-25T00%3A00%3A00%2B00%3A00" +
      "&limit=2&cursor=c1",
  );
  api.add(200, PSP_TRANSFER_LIST);
  await api.client().psp.transfers.list();
  assert.equal(api.last.url.href, PSP_TRANSFERS_URL);
});

test("psp.balance.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, PSP_BALANCE);
  const balance = await api.client().psp.balance.retrieve();
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", "https://api.raya.cash/v1/psp/balance"],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(balance.constructor, PspBalance);
  assert.equal(balance.object, "psp.balance");
  assert.equal(balance.available, 640200.5);
  assert.equal(balance.customers_balance, 512875.25);
  assert.equal(balance.currency, "ARS");
  api.add(200, PSP_BALANCE);
  await api.client().psp.balance.retrieve({ apiKey: OTHER_KEY, timeout: 5_000 });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

test("los errores de Raya PSP: la clase sale del status y ninguno se reintenta", async () => {
  const api = new MockAPI();
  const psp = api.client().psp;
  const create = () => psp.customers.create({ identity_verification: VERIFICATION_ID });
  // CUSTOMER_DATA_MISMATCH y TAX_ID_NOT_REGISTERED son de una persona jurídica (el RNS).
  const createCompany = () =>
    psp.customers.create({
      tax_id: PSP_COMPANY_TAX_ID,
      name: "Distribuidora Ejemplo S. A.",
      person_type: "J",
    });
  const transfer = () => psp.transfers.create(PSP_TRANSFER_PARAMS, { idempotencyKey: "t-1" });

  api.addError(403, "PSP_NOT_ACTIVATED");
  let error = await rejection(create());
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "PSP_NOT_ACTIVATED");

  api.addError(409, "CUSTOMER_ALREADY_EXISTS", "Ya tenés un cliente con ese CUIL o CUIT.", {
    customer: PSP_CUSTOMER_ID,
  });
  error = await rejection(create());
  assert.ok(error instanceof ConflictError);
  assert.equal(error.data?.customer, PSP_CUSTOMER_ID);

  api.addError(422, "CUSTOMER_DATA_MISMATCH", "Mensaje.", { field: "name" });
  error = await rejection(createCompany());
  assert.ok(error instanceof UnprocessableEntityError);
  assert.deepEqual(error.data, { field: "name" });

  api.addError(422, "TAX_ID_NOT_REGISTERED");
  error = await rejection(createCompany());
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "TAX_ID_NOT_REGISTERED");

  api.addError(404, "CUSTOMER_NOT_FOUND", "No encontramos ese cliente.", { field: "customer" });
  error = await rejection(transfer());
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.param, "customer");
  assert.equal(error.idempotencyKey, "t-1");

  for (const code of [
    "INSUFFICIENT_BALANCE",
    "CUSTOMER_INSUFFICIENT_BALANCE",
    "DESTINATION_INACTIVE",
    "DESTINATION_NOT_SUPPORTED",
  ]) {
    api.addError(422, code);
    error = await rejection(transfer());
    assert.ok(error instanceof UnprocessableEntityError, code);
    assert.equal(error.code, code);
  }

  api.addError(403, "TRANSFERS_BLOCKED");
  error = await rejection(transfer());
  assert.ok(error instanceof PermissionDeniedError);

  api.addError(
    403,
    "SANDBOX_NOT_SUPPORTED",
    "Este endpoint todavía no está disponible en un sandbox.",
  );
  error = await rejection(psp.customers.list());
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "SANDBOX_NOT_SUPPORTED");

  // 503 API_UNAVAILABLE es un interruptor: tampoco se reintenta.
  api.addError(503, "API_UNAVAILABLE");
  error = await rejection(psp.balance.retrieve());
  assert.ok(error instanceof APIError);
  assert.equal(error.code, "API_UNAVAILABLE");

  assert.equal(api.requests.length, 12);
});

test("psp.customers.create: el tope de rechazos por CUIL (429 con Retry-After largo) no se reintenta", async () => {
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Hiciste demasiadas requests. Esperá unos segundos y probá de nuevo.",
    { limit: "kyc_per_tax_id" },
    { headers: { "Retry-After": "3600" } },
  );
  const error = await rejection(
    api.client().psp.customers.create({
      tax_id: PSP_TAX_ID,
      name: PSP_NAME,
      person_type: "F",
      ...PSP_PHOTO_URLS,
    }),
  );
  assert.ok(error instanceof RateLimitError);
  assert.equal(error.retryAfter, 3600);
  assert.deepEqual(error.data, { limit: "kyc_per_tax_id" });
  assert.equal(api.requests.length, 1); // más de 60 s: el SDK no espera, lanza el error
});

// --- Facturador -------------------------------------------------------------------------------

const INVOICES_URL = "https://api.raya.cash/v1/invoices";
const INVOICE_PARAMS = { dni: INVOICE_DNI, amount: 15000 };
const INVOICE_BODY = `{"dni":"${INVOICE_DNI}","amount":15000}`;
const INVOICE_KEY_MESSAGE =
  "invoices.create necesita idempotencyKey: generá un UUID v4 con crypto.randomUUID(), " +
  "guardalo con la factura antes de llamar y reusalo en cada reintento: " +
  "invoices.create({ dni, amount }, { idempotencyKey }).";
// El texto de la API para un dni inválido: el SDK dice lo mismo si dni no es un string.
const DNI_MESSAGE =
  'dni tiene que ser un DNI de 6 a 8 dígitos, como texto (por ejemplo, "12345678").';
const NOT_READY_MESSAGE =
  "El Facturador todavía no está listo para emitir facturas. Configuralo o mirá su estado en " +
  "Negocios › Facturador.";
// La regla del DNI, la misma de la API, de la base y del handler de ARCA.
const DNI_RULE = /^[1-9][0-9]{5,7}$/;

test("invoices.create: 202 pending, el body en el orden del contrato y la idempotencyKey tuya", async () => {
  const api = new MockAPI();
  api.add(202, INVOICE_PENDING);
  const invoice = await api
    .client()
    .invoices.create(
      { metadata: { pedido_id: "1042" }, amount: new FakeDecimal("15000.00"), dni: INVOICE_DNI },
      { idempotencyKey: IDEMPOTENCY_KEY },
    );
  assert.equal(invoice.constructor, Invoice);
  assert.equal(invoice.object, "invoice");
  assert.equal(invoice.id, INVOICE_ID);
  assert.equal(invoice.status, "pending");
  assert.equal(invoice.type, "B");
  assert.deepEqual(
    [invoice.amount, invoice.net_amount, invoice.vat_amount],
    [15000, 12396.69, 2603.31],
  );
  assert.equal(invoice.currency, "ARS");
  assert.equal(invoice.dni, INVOICE_DNI);
  assert.equal(invoice.point_of_sale, 5);
  assert.equal(invoice.concept, "products");
  // Mientras la emitimos: sin número, sin CAE y sin motivo.
  assert.deepEqual(
    [invoice.number, invoice.cae, invoice.cae_expires_on, invoice.issued_on, invoice.issued_at],
    [null, null, null, null, null],
  );
  assert.equal(invoice.failure_reason, null);
  assert.deepEqual(invoice.arca_messages, []);
  assert.deepEqual(invoice.metadata, { pedido_id: "1042" });
  // 202: la emitimos en segundo plano y avisamos con invoice.issued, .rejected o .failed.
  assert.equal(invoice.lastResponse?.httpStatus, 202);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", INVOICES_URL]);
  // dni, amount y metadata: el orden de la API, no el de los parámetros, con el monto exacto.
  assert.equal(
    request.body,
    `{"dni":"${INVOICE_DNI}","amount":15000,"metadata":{"pedido_id":"1042"}}`,
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(invoice.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

for (const [amount, expected] of [
  [15000, "15000"],
  ["15000.50", "15000.5"],
  [" 1210 ", "1210"],
  [0.01, "0.01"],
  [12100n, "12100"],
] as const) {
  test(`invoices.create con el monto ${JSON.stringify(String(amount))}`, async () => {
    const api = new MockAPI();
    api.add(202, INVOICE_PENDING);
    await api.client().invoices.create({ dni: INVOICE_DNI, amount }, { idempotencyKey: "k" });
    assert.equal(api.last.body, `{"dni":"${INVOICE_DNI}","amount":${expected}}`);
  });
}

test("invoices.create manda solo lo que pasás: sin metadata, solo dni y amount", async () => {
  const api = new MockAPI();
  api.add(202, INVOICE_PENDING);
  api.add(202, INVOICE_PENDING);
  const invoices = api.client().invoices;
  await invoices.create({ ...INVOICE_PARAMS, metadata: null }, { idempotencyKey: "f-1" });
  assert.equal(api.last.body, INVOICE_BODY);
  await invoices.create({ ...INVOICE_PARAMS, metadata: undefined }, { idempotencyKey: "f-2" });
  assert.equal(api.last.body, INVOICE_BODY);
  assert.deepEqual(
    api.requests.map((request) => request.headers.get("idempotency-key")),
    ["f-1", "f-2"],
  );
});

test("invoices.create exige la idempotencyKey y la valida antes de mandar", async () => {
  const api = new MockAPI();
  const invoices = api.client().invoices;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = invoices as any;
  let error = await rejection(untyped.create(INVOICE_PARAMS));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, INVOICE_KEY_MESSAGE);
  error = await rejection(untyped.create(INVOICE_PARAMS, {}));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, INVOICE_KEY_MESSAGE);
  error = await rejection(untyped.create(INVOICE_PARAMS, { idempotencyKey: null }));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, INVOICE_KEY_MESSAGE);
  error = await rejection(untyped.create(INVOICE_PARAMS, { timeout: 5_000 }));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, INVOICE_KEY_MESSAGE);
  error = await rejection(untyped.create(INVOICE_PARAMS, { idempotencyKey: 123 }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^idempotencyKey tiene que ser un string/);
  error = await rejection(invoices.create(INVOICE_PARAMS, { idempotencyKey: "con espacios" }));
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^idempotencyKey tiene que tener de 1 a 255 caracteres/);
  error = await rejection(untyped.create(INVOICE_PARAMS, { idempotency_key: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  error = await rejection(untyped.create(INVOICE_PARAMS, "k"));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^options tiene que ser un objeto/);
  assert.deepEqual(api.requests, []);
});

const INVOICE_CREATE_NAMES = "dni, amount y metadata";

const INVOICE_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    INVOICE_DNI,
    TypeError,
    `invoices.create recibe un objeto con sus parámetros (${INVOICE_CREATE_NAMES}).`,
  ],
  ["sin params", undefined, TypeError, DNI_MESSAGE],
  ["sin dni", { amount: 15000 }, TypeError, DNI_MESSAGE],
  ["un dni numérico", { dni: 12345678, amount: 15000 }, TypeError, DNI_MESSAGE],
  ["un dni en null", { dni: null, amount: 15000 }, TypeError, DNI_MESSAGE],
  [
    "un dni que es un objeto",
    { dni: { number: INVOICE_DNI }, amount: 15000 },
    TypeError,
    DNI_MESSAGE,
  ],
  [
    "sin amount",
    { dni: INVOICE_DNI },
    TypeError,
    /^amount tiene que ser un número en pesos \(number, string decimal, bigint o un decimal/,
  ],
  [
    "un amount boolean",
    { dni: INVOICE_DNI, amount: true },
    TypeError,
    /^amount no puede ser un boolean/,
  ],
  [
    "un amount NaN",
    { dni: INVOICE_DNI, amount: "NaN" },
    RangeError,
    /^amount tiene que ser un número finito/,
  ],
  [
    "un amount con coma decimal",
    { dni: INVOICE_DNI, amount: "15000,50" },
    RangeError,
    'amount "15000,50" no es un número: usá punto decimal y nada más, como "1500.50".',
  ],
  [
    "metadata que es un array",
    { ...INVOICE_PARAMS, metadata: ["pedido-1042"] },
    TypeError,
    'metadata tiene que ser un objeto de string a string, como { pedido_id: "1042" }.',
  ],
  [
    "metadata que es un string",
    { ...INVOICE_PARAMS, metadata: "pedido_id=1042" },
    TypeError,
    /^metadata tiene que ser un objeto/,
  ],
  [
    "type, que sale de tu condición frente al IVA",
    { ...INVOICE_PARAMS, type: "B" },
    TypeError,
    `invoices.create no acepta "type": los parámetros son ${INVOICE_CREATE_NAMES}.`,
  ],
  [
    "point_of_sale, que sale de tu Facturador",
    { ...INVOICE_PARAMS, point_of_sale: 5 },
    TypeError,
    `invoices.create no acepta "point_of_sale": los parámetros son ${INVOICE_CREATE_NAMES}.`,
  ],
  [
    "concept, que sale de tu Facturador",
    { ...INVOICE_PARAMS, concept: "services" },
    TypeError,
    `invoices.create no acepta "concept": los parámetros son ${INVOICE_CREATE_NAMES}.`,
  ],
  [
    "un CUIT de receptor, que la API no tiene",
    { ...INVOICE_PARAMS, tax_id: "20123456785" },
    TypeError,
    `invoices.create no acepta "tax_id": los parámetros son ${INVOICE_CREATE_NAMES}.`,
  ],
  [
    "external_reference, que la API no tiene",
    { ...INVOICE_PARAMS, external_reference: "pedido-1042" },
    TypeError,
    `invoices.create no acepta "external_reference": los parámetros son ${INVOICE_CREATE_NAMES}.`,
  ],
  [
    "la idempotencyKey entre los parámetros",
    { ...INVOICE_PARAMS, idempotencyKey: "k" },
    TypeError,
    /^invoices\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
];

for (const [label, params, ErrorType, message] of INVOICE_CREATE_INVALID) {
  test(`invoices.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().invoices as any;
    const error = await rejection(untyped.create(params, { idempotencyKey: "k" }));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("los parámetros se validan antes que la idempotencyKey, como en transfers.create", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().invoices as any;
  const error = await rejection(untyped.create({ dni: 12345678, amount: 15000 }));
  assert.ok(error instanceof TypeError);
  assert.equal(error.message, DNI_MESSAGE);
  assert.deepEqual(api.requests, []);
});

test("lo demás lo valida la API: el formato del DNI y el rango del monto llegan tal cual", async () => {
  const api = new MockAPI();
  const invoices = api.client().invoices;
  api.addError(400, "PARAMETER_INVALID", DNI_MESSAGE, { field: "dni" });
  let error = await rejection(
    invoices.create({ dni: "1234", amount: 15000 }, { idempotencyKey: "a" }),
  );
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_INVALID");
  assert.equal(error.param, "dni");
  assert.equal(error.message, DNI_MESSAGE);
  assert.equal(api.last.body, '{"dni":"1234","amount":15000}');
  // Los puntos y los ceros de adelante los saca la API: el SDK no toca el dni.
  api.add(202, INVOICE_PENDING);
  await invoices.create({ dni: "12.345.678", amount: 15000 }, { idempotencyKey: "b" });
  assert.equal(api.last.body, '{"dni":"12.345.678","amount":15000}');
  // Más de 2 decimales: el SDK nunca redondea, responde la API.
  api.addError(
    400,
    "PARAMETER_INVALID",
    "amount tiene que ser un número con hasta 2 decimales (por ejemplo, 1500 o 1500.5).",
    { field: "amount" },
  );
  error = await rejection(
    invoices.create({ dni: INVOICE_DNI, amount: "15000.005" }, { idempotencyKey: "c" }),
  );
  assert.equal(error.param, "amount");
  assert.equal(api.last.body, `{"dni":"${INVOICE_DNI}","amount":15000.005}`);
  assert.equal(api.requests.length, 3); // los 4xx no se reintentan
});

test("el DNI de los ejemplos cumple la regla de la API", () => {
  for (const fixture of [
    INVOICE_PENDING,
    INVOICE_ISSUED,
    INVOICE_REJECTED,
    INVOICE_FAILED,
    INVOICE_TYPE_C_ISSUED,
  ]) {
    assert.match(fixture.dni, DNI_RULE, fixture.id);
  }
  for (const dni of ["012345678", "1234", "123456789", "12.345.678", "1234567a"]) {
    assert.doesNotMatch(dni, DNI_RULE, dni);
  }
});

test("invoices.create reintenta con la misma Idempotency-Key y el mismo body", async () => {
  const api = new MockAPI();
  api.failWith(networkError("ECONNRESET"));
  api.addError(503, "TEMPORARILY_UNAVAILABLE");
  api.add(202, INVOICE_PENDING);
  const invoice = await api
    .client()
    .invoices.create(INVOICE_PARAMS, { idempotencyKey: IDEMPOTENCY_KEY });
  assert.equal(invoice.id, INVOICE_ID);
  assert.equal(invoice.lastResponse?.httpStatus, 202);
  assert.equal(api.requests.length, 3);
  for (const request of api.requests) {
    assert.equal(request.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
    assert.equal(request.body, INVOICE_BODY);
  }
});

const FACTURADOR_NOT_READY_REASONS = [
  "not_configured",
  "checking",
  "action_required",
  "certificate_expired",
  "disabled",
];

test("invoices.create: FACTURADOR_NOT_READY es PermissionDeniedError, con el motivo en data.reason y sin reintentos", async () => {
  const api = new MockAPI();
  const invoices = api.client().invoices;
  for (const reason of FACTURADOR_NOT_READY_REASONS) {
    api.addError(403, "FACTURADOR_NOT_READY", NOT_READY_MESSAGE, { reason });
    const error = await rejection(
      invoices.create(INVOICE_PARAMS, { idempotencyKey: `factura-${reason}` }),
    );
    assert.ok(error instanceof PermissionDeniedError, reason);
    assert.equal(error.code, "FACTURADOR_NOT_READY");
    assert.equal(error.httpStatus, 403);
    assert.equal(error.message, NOT_READY_MESSAGE);
    assert.deepEqual(error.data, { reason });
    assert.equal(error.idempotencyKey, `factura-${reason}`);
    assert.equal(error.retryAfter, null);
  }
  assert.equal(api.requests.length, FACTURADOR_NOT_READY_REASONS.length);
});

test("invoices: el Facturador es solo de tu cuenta real (con una clave de prueba, SANDBOX_NOT_SUPPORTED)", async () => {
  const api = new MockAPI();
  const invoices = api.client(SANDBOX_SECRET_KEY).invoices;
  const message = "Este endpoint todavía no está disponible en un sandbox.";
  api.addError(403, "SANDBOX_NOT_SUPPORTED", message);
  api.addError(403, "SANDBOX_NOT_SUPPORTED", message);
  api.addError(403, "SANDBOX_NOT_SUPPORTED", message);
  for (const call of [
    () => invoices.create(INVOICE_PARAMS, { idempotencyKey: "k" }),
    () => invoices.retrieve(INVOICE_ID),
    () => invoices.list(),
  ]) {
    const error = await rejection(call());
    assert.ok(error instanceof PermissionDeniedError);
    assert.equal(error.code, "SANDBOX_NOT_SUPPORTED");
  }
  // La misma URL que en tu cuenta real: la clave decide el entorno.
  assert.deepEqual(
    api.requests.map((request) => [request.url.origin, request.headers.get("authorization")]),
    Array(3).fill(["https://api.raya.cash", `Bearer ${SANDBOX_SECRET_KEY}`]),
  );
});

test("invoices.create: el tope de facturas abiertas (429 con Retry-After: 300) no se reintenta", async () => {
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Hiciste demasiadas requests. Esperá unos segundos y probá de nuevo.",
    null,
    { headers: { "Retry-After": "300" } },
  );
  const error = await rejection(
    api.client().invoices.create(INVOICE_PARAMS, { idempotencyKey: "tope-1" }),
  );
  assert.ok(error instanceof RateLimitError);
  assert.equal(error.retryAfter, 300);
  assert.equal(error.idempotencyKey, "tope-1");
  assert.equal(api.requests.length, 1); // más de 60 s: el SDK no espera, lanza el error
});

test("invoices.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, INVOICE_ISSUED);
  const invoice = await api.client().invoices.retrieve(INVOICE_ID);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["GET", `${INVOICES_URL}/${INVOICE_ID}`]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(invoice.constructor, Invoice);
  assert.equal(invoice.status, "issued");
  assert.equal(invoice.number, 1234);
  assert.equal(invoice.cae, INVOICE_CAE);
  assert.equal(invoice.cae_expires_on, "2026-11-28");
  assert.equal(invoice.issued_on, "2026-11-18");
  assert.equal(invoice.issued_at, "2026-11-18T14:30:09Z");
  assert.equal(invoice.failure_reason, null);
  assert.equal(Object.getPrototypeOf(invoice.metadata), Object.prototype);
  assert.equal(invoice.lastResponse?.httpStatus, 200);
  assert.equal(invoice.lastResponse?.idempotencyKey, null);
});

test("invoices.retrieve: rejected y failed traen su motivo, y los mensajes de ARCA tal cual", async () => {
  const api = new MockAPI();
  api.add(200, INVOICE_REJECTED);
  api.add(200, INVOICE_FAILED);
  const rejected = await api.client().invoices.retrieve(INVOICE_REJECTED_ID);
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.failure_reason?.code, "arca_rejected");
  assert.equal(
    rejected.failure_reason?.message,
    "ARCA rechazó la factura: arca_messages dice por qué.",
  );
  assert.equal(rejected.cae, null);
  assert.deepEqual(rejected.arca_messages, INVOICE_REJECTED.arca_messages);
  assert.equal(Object.getPrototypeOf(rejected.arca_messages[0]), Object.prototype);
  const failed = await api.client().invoices.retrieve(INVOICE_FAILED_ID);
  assert.equal(failed.status, "failed");
  assert.equal(failed.failure_reason?.code, "not_issued");
  assert.deepEqual(failed.arca_messages, []);
  assert.deepEqual(
    api.requests.map((request) => request.url.pathname),
    [`/v1/invoices/${INVOICE_REJECTED_ID}`, `/v1/invoices/${INVOICE_FAILED_ID}`],
  );
});

test("invoices.retrieve: una Factura C no discrimina IVA", async () => {
  const api = new MockAPI();
  api.add(200, INVOICE_TYPE_C_ISSUED);
  const invoice = await api.client().invoices.retrieve(INVOICE_TYPE_C_ID);
  assert.equal(invoice.type, "C");
  assert.equal(invoice.vat_amount, null);
  assert.equal(invoice.net_amount, invoice.amount);
  assert.equal(invoice.concept, "services");
  // Una emitida también puede traer observaciones de ARCA.
  assert.equal(invoice.status, "issued");
  assert.equal(invoice.arca_messages[0]?.type, "observation");
});

test("invoices: los ids van codificados en la ruta y con la clave de la llamada", async () => {
  const api = new MockAPI();
  api.add(200, INVOICE_ISSUED);
  await api.client().invoices.retrieve("../balance");
  assert.equal(api.last.url.href, `${INVOICES_URL}/..%2Fbalance`);
  api.add(200, INVOICE_ISSUED);
  await api.client().invoices.retrieve("inv x/y?z=#w", { apiKey: OTHER_KEY });
  assert.equal(api.last.url.pathname, "/v1/invoices/inv%20x%2Fy%3Fz%3D%23w");
  assert.equal(api.last.url.search, "");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

test("invoices.retrieve rechaza los ids vacíos, «.» y «..» y los que no son string", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().invoices as any;
  for (const [value, ErrorType, message] of [
    ["", RangeError, "invoiceId no puede estar vacío."],
    ["   ", RangeError, "invoiceId no puede estar vacío."],
    [".", RangeError, 'invoiceId no puede ser "." ni "..".'],
    ["..", RangeError, 'invoiceId no puede ser "." ni "..".'],
    [42, TypeError, "invoiceId tiene que ser un string, no number."],
    [undefined, TypeError, "invoiceId tiene que ser un string, no undefined."],
  ] as const) {
    const error = await rejection(untyped.retrieve(value));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
  }
  assert.deepEqual(api.requests, []);
});

test("invoices.retrieve: INVOICE_NOT_FOUND es NotFoundError y no se reintenta", async () => {
  const api = new MockAPI();
  api.addError(404, "INVOICE_NOT_FOUND", "No encontramos esa factura.");
  const error = await rejection(api.client().invoices.retrieve(INVOICE_ID));
  assert.ok(error instanceof NotFoundError);
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "INVOICE_NOT_FOUND");
  assert.equal(error.message, "No encontramos esa factura.");
  assert.equal(error.data, null);
  assert.equal(error.requestId, "req_test00000000000000000001");
  assert.equal(api.requests.length, 1);
});

test("invoices.list con todos los filtros, en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(200, INVOICE_LIST);
  const page = await api.client().invoices.list({
    cursor: "c1",
    limit: 50,
    created_lt: "2026-12-01T00:00:00-03:00",
    created_gte: new Date("2026-11-01T03:00:00Z"),
    status: "issued",
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((invoice) => invoice.constructor),
    [Invoice, Invoice],
  );
  assert.deepEqual(
    page.data.map((invoice) => invoice.status),
    ["rejected", "issued"],
  );
  assert.equal(page.has_more, true);
  assert.equal(page.next_cursor, INVOICE_LIST.next_cursor);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/invoices"]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  // status, created_gte, created_lt, limit y cursor: el orden de la API.
  assert.equal(
    request.url.search,
    "?status=issued&created_gte=2026-11-01T03%3A00%3A00.000Z" +
      "&created_lt=2026-12-01T00%3A00%3A00-03%3A00&limit=50&cursor=c1",
  );
});

test("invoices.list sin filtros pide la URL pelada", async () => {
  const api = new MockAPI();
  api.add(200, { ...INVOICE_LIST, has_more: false, next_cursor: null });
  await api.client().invoices.list();
  assert.equal(api.last.url.href, INVOICES_URL);
  api.add(200, { ...INVOICE_LIST, has_more: false, next_cursor: null });
  await api.client().invoices.list({ status: null, limit: undefined });
  assert.equal(api.last.url.href, INVOICES_URL);
});

const INVOICE_LIST_NAMES = "status, created_gte, created_lt, limit y cursor";

const INVOICE_LIST_INVALID: Array<[string, unknown, typeof TypeError | typeof RangeError, string]> =
  [
    [
      "dni, que iría en la URL (es un dato personal)",
      { dni: INVOICE_DNI },
      TypeError,
      `invoices.list no acepta "dni": los parámetros son ${INVOICE_LIST_NAMES}.`,
    ],
    [
      "direction, que es de las transferencias",
      { direction: "inbound" },
      TypeError,
      `invoices.list no acepta "direction": los parámetros son ${INVOICE_LIST_NAMES}.`,
    ],
    [
      "params que no son un objeto",
      "issued",
      TypeError,
      `invoices.list recibe un objeto con sus parámetros (${INVOICE_LIST_NAMES}).`,
    ],
    ["limit con decimales", { limit: 1.5 }, TypeError, "limit no acepta un número con decimales."],
    ["un boolean", { status: true }, TypeError, "status no puede ser un boolean."],
    [
      "un Date inválido",
      { created_lt: new Date("x") },
      RangeError,
      "created_lt es una fecha inválida.",
    ],
  ];

for (const [label, params, ErrorType, message] of INVOICE_LIST_INVALID) {
  test(`invoices.list valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().invoices as any;
    const error = await rejection(untyped.list(params));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("invoices: los GET no llevan Idempotency-Key", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().invoices as any;
  for (const call of [
    () => untyped.retrieve(INVOICE_ID, { idempotencyKey: "k" }),
    () => untyped.list({ status: "issued" }, { idempotencyKey: "k" }),
  ]) {
    const error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "La Idempotency-Key solo va en los POST.");
  }
  assert.deepEqual(api.requests, []);
});

// --- Merchants --------------------------------------------------------------------------------

const MERCHANTS_URL = "https://api.raya.cash/v1/payments/merchants";
// Como lo escribe el SDK: JSON en ASCII, como json.dumps de Python.
const MERCHANT_NAME_JSON = '"Panader\\u00eda Ejemplo"';
const MERCHANT_PARAMS: MerchantCreateParams = {
  name: "Panadería Ejemplo",
  descriptor: "PANADERIA EJEMPLO",
  tax_id: MERCHANT_TAX_ID,
};
const MERCHANT_BODY = `{"name":${MERCHANT_NAME_JSON},"descriptor":"PANADERIA EJEMPLO","tax_id":"${MERCHANT_TAX_ID}"}`;
// Los textos de la API: el catálogo (publicapi/errors.py) y los de los parámetros.
const MERCHANT_NOT_FOUND_MESSAGE = "No encontramos ese merchant.";
const MERCHANT_STATUS_MESSAGE =
  "El merchant no está en un estado que permita esta operación. Revisá su status.";
const DESCRIPTOR_REJECTED_MESSAGE = "No aceptamos ese descriptor. Probá con otro.";
const DESCRIPTOR_FORMAT_MESSAGE =
  "descriptor tiene que tener de 3 a 40 caracteres (letras, números, espacios y . & -), al " +
  "menos una letra y ningún número de 6 cifras o más.";
const BANK_UNAVAILABLE_MESSAGE =
  "No pudimos completar la operación. Probá de nuevo en unos minutos.";

test("payments.merchants.create: 201, el body en el orden del contrato y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(201, MERCHANT_ACTIVE);
  const merchant = await api.client().payments.merchants.create({
    tax_id: MERCHANT_TAX_ID,
    descriptor: "Panadería Ejemplo",
    name: "Panadería Ejemplo",
  });
  assert.equal(merchant.constructor, Merchant);
  assert.equal(merchant.object, "merchant");
  assert.equal(merchant.id, MERCHANT_ID);
  assert.equal(merchant.name, "Panadería Ejemplo");
  // El descriptor como lo registró el banco: en mayúsculas y sin tildes.
  assert.equal(merchant.descriptor, "PANADERIA EJEMPLO");
  assert.equal(merchant.tax_id, MERCHANT_TAX_ID);
  assert.equal(merchant.status, "active");
  assert.equal(merchant.deactivated_by, null);
  assert.equal(merchant.created_at, "2026-11-27T14:00:00Z");
  assert.equal(merchant.lastResponse?.httpStatus, 201);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", MERCHANTS_URL]);
  // name, descriptor y tax_id: el orden de la API, no el de los parámetros. El descriptor viaja
  // como lo pasaste: lo normaliza la API.
  assert.equal(
    request.body,
    `{"name":${MERCHANT_NAME_JSON},"descriptor":${MERCHANT_NAME_JSON},"tax_id":"${MERCHANT_TAX_ID}"}`,
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // Sin clave propia, generamos un UUID v4 para esta llamada, como en payments.create.
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(merchant.lastResponse?.idempotencyKey, key);
});

test("payments.merchants.create con tu idempotencyKey", async () => {
  const api = new MockAPI();
  api.add(201, MERCHANT_ACTIVE);
  const merchant = await api
    .client()
    .payments.merchants.create(MERCHANT_PARAMS, { idempotencyKey: IDEMPOTENCY_KEY });
  assert.equal(api.last.body, MERCHANT_BODY);
  assert.equal(api.last.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(merchant.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

const MERCHANT_CREATE_NAMES = "name, descriptor y tax_id";
const MERCHANT_NAME_TYPE = "name tiene que ser un string con el nombre del merchant, no";
const MERCHANT_DESCRIPTOR_TYPE =
  "descriptor tiene que ser un string con el descriptor del merchant (el nombre que ve quien " +
  "paga), no";
const MERCHANT_TAX_ID_TYPE =
  "tax_id tiene que ser un string con el CUIT o CUIL del merchant, 11 dígitos sin guiones " +
  '(como "30715986423"), no';

const MERCHANT_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    "Panadería Ejemplo",
    TypeError,
    `payments.merchants.create recibe un objeto con sus parámetros (${MERCHANT_CREATE_NAMES}).`,
  ],
  ["sin params", undefined, TypeError, `${MERCHANT_NAME_TYPE} undefined.`],
  [
    "sin name",
    { descriptor: "PANADERIA EJEMPLO", tax_id: MERCHANT_TAX_ID },
    TypeError,
    `${MERCHANT_NAME_TYPE} undefined.`,
  ],
  ["un name en null", { ...MERCHANT_PARAMS, name: null }, TypeError, `${MERCHANT_NAME_TYPE} null.`],
  [
    "un name numérico",
    { ...MERCHANT_PARAMS, name: 1042 },
    TypeError,
    `${MERCHANT_NAME_TYPE} number.`,
  ],
  [
    "sin descriptor",
    { name: "Panadería Ejemplo", tax_id: MERCHANT_TAX_ID },
    TypeError,
    `${MERCHANT_DESCRIPTOR_TYPE} undefined.`,
  ],
  [
    "un descriptor que es un objeto",
    { ...MERCHANT_PARAMS, descriptor: { text: "PANADERIA EJEMPLO" } },
    TypeError,
    `${MERCHANT_DESCRIPTOR_TYPE} un objeto.`,
  ],
  [
    "sin tax_id",
    { name: "Panadería Ejemplo", descriptor: "PANADERIA EJEMPLO" },
    TypeError,
    `${MERCHANT_TAX_ID_TYPE} undefined.`,
  ],
  [
    "un tax_id numérico",
    { ...MERCHANT_PARAMS, tax_id: 30715986423 },
    TypeError,
    `${MERCHANT_TAX_ID_TYPE} number.`,
  ],
  [
    "status, que no se elige al crear",
    { ...MERCHANT_PARAMS, status: "active" },
    TypeError,
    `payments.merchants.create no acepta "status": los parámetros son ${MERCHANT_CREATE_NAMES}.`,
  ],
  [
    "external_reference, que la API no tiene",
    { ...MERCHANT_PARAMS, external_reference: "cliente-8812" },
    TypeError,
    `payments.merchants.create no acepta "external_reference": los parámetros son ${MERCHANT_CREATE_NAMES}.`,
  ],
  [
    "metadata, que la API no tiene",
    { ...MERCHANT_PARAMS, metadata: { plan: "pro" } },
    TypeError,
    `payments.merchants.create no acepta "metadata": los parámetros son ${MERCHANT_CREATE_NAMES}.`,
  ],
  [
    "la idempotencyKey entre los parámetros",
    { ...MERCHANT_PARAMS, idempotencyKey: "k" },
    TypeError,
    /^payments\.merchants\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
];

for (const [label, params, ErrorType, message] of MERCHANT_CREATE_INVALID) {
  test(`payments.merchants.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().payments.merchants as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("lo demás lo valida la API: los largos, el descriptor y el CUIT llegan tal cual", async () => {
  const api = new MockAPI();
  const merchants = api.client().payments.merchants;
  api.addError(
    400,
    "PARAMETER_INVALID",
    "name tiene que tener de 2 a 120 caracteres, en una sola línea.",
    { field: "name" },
  );
  let error = await rejection(merchants.create({ ...MERCHANT_PARAMS, name: "P" }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_INVALID");
  assert.equal(error.param, "name");
  assert.equal(
    api.last.body,
    `{"name":"P","descriptor":"PANADERIA EJEMPLO","tax_id":"${MERCHANT_TAX_ID}"}`,
  );
  // Los caracteres, los números largos y los nombres reservados del descriptor los mira la API.
  api.addError(400, "PARAMETER_INVALID", DESCRIPTOR_FORMAT_MESSAGE, { field: "descriptor" });
  error = await rejection(merchants.create({ ...MERCHANT_PARAMS, descriptor: "Panadería #1" }));
  assert.equal(error.param, "descriptor");
  assert.equal(error.message, DESCRIPTOR_FORMAT_MESSAGE);
  assert.match(api.last.body ?? "", /"descriptor":"Panader\\u00eda #1"/);
  const reserved = "descriptor no puede incluir «RAYA CASH»: es un nombre reservado.";
  api.addError(400, "PARAMETER_INVALID", reserved, { field: "descriptor" });
  error = await rejection(merchants.create({ ...MERCHANT_PARAMS, descriptor: "Raya Cash Pagos" }));
  assert.equal(error.param, "descriptor");
  assert.equal(error.message, reserved);
  // Un CUIT con guiones viaja como lo pasaste; el de tu propia cuenta también lo rechaza la API.
  const taxIdInvalid = "tax_id tiene que ser un CUIL o CUIT válido: 11 dígitos, sin guiones.";
  api.addError(400, "PARAMETER_INVALID", taxIdInvalid, { field: "tax_id" });
  error = await rejection(merchants.create({ ...MERCHANT_PARAMS, tax_id: "30-71598642-3" }));
  assert.equal(error.param, "tax_id");
  assert.equal(error.message, taxIdInvalid);
  assert.match(api.last.body ?? "", /"tax_id":"30-71598642-3"\}$/);
  const ownTaxId = "tax_id no puede ser el CUIT o CUIL de tu propia cuenta.";
  api.addError(400, "PARAMETER_INVALID", ownTaxId, { field: "tax_id" });
  error = await rejection(merchants.create(MERCHANT_PARAMS));
  assert.equal(error.param, "tax_id");
  assert.equal(error.message, ownTaxId);
  // Un string vacío es un string: llega, y la API lo da por faltante.
  api.addError(400, "PARAMETER_MISSING", "Falta el parámetro name.", { field: "name" });
  error = await rejection(merchants.create({ ...MERCHANT_PARAMS, name: "" }));
  assert.equal(error.code, "PARAMETER_MISSING");
  assert.equal(error.param, "name");
  assert.equal(api.requests.length, 6); // los 4xx no se reintentan
});

test("payments.merchants.create: DESCRIPTOR_REJECTED es UnprocessableEntityError, en descriptor y sin reintentos", async () => {
  const api = new MockAPI();
  api.addError(422, "DESCRIPTOR_REJECTED", DESCRIPTOR_REJECTED_MESSAGE, { field: "descriptor" });
  const error = await rejection(
    api.client().payments.merchants.create(MERCHANT_PARAMS, { idempotencyKey: "alta-1" }),
  );
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "DESCRIPTOR_REJECTED");
  assert.equal(error.httpStatus, 422);
  assert.equal(error.message, DESCRIPTOR_REJECTED_MESSAGE);
  assert.deepEqual(error.data, { field: "descriptor" });
  assert.equal(error.idempotencyKey, "alta-1");
  assert.equal(api.requests.length, 1);
});

test("payments.merchants.create: BANK_UNAVAILABLE con Retry-After 120 da el error en una sola request", async () => {
  // Con más de 60 s el SDK no reintenta solo: cada reintento sería otra alta en el banco.
  const api = new MockAPI();
  api.addError(503, "BANK_UNAVAILABLE", BANK_UNAVAILABLE_MESSAGE, null, {
    headers: { "Retry-After": "120" },
  });
  const error = await rejection(api.client().payments.merchants.create(MERCHANT_PARAMS));
  assert.ok(error instanceof APIError);
  assert.equal(error.code, "BANK_UNAVAILABLE");
  assert.equal(error.httpStatus, 503);
  assert.equal(error.retryAfter, 120);
  assert.match(error.idempotencyKey ?? "", UUID_V4);
  assert.equal(api.requests.length, 1);
});

test("payments.merchants.create reintenta un corte y un 503 corto con la misma Idempotency-Key y el mismo body", async () => {
  const api = new MockAPI();
  api.failWith(networkError("ECONNRESET"));
  api.addError(503, "TEMPORARILY_UNAVAILABLE", "Probá de nuevo en unos segundos.", null, {
    headers: { "Retry-After": "5" },
  });
  api.add(201, MERCHANT_ACTIVE);
  const merchant = await api.client().payments.merchants.create(MERCHANT_PARAMS);
  assert.equal(merchant.id, MERCHANT_ID);
  assert.equal(api.requests.length, 3);
  const [first] = api.requests;
  const key = first?.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  for (const request of api.requests) {
    assert.equal(request.headers.get("idempotency-key"), key);
    assert.equal(request.body, MERCHANT_BODY);
  }
  assert.equal(merchant.lastResponse?.idempotencyKey, key);
});

test("payments.merchants.create: el tope diario (429 con data.limit daily y Retry-After largo) no se reintenta", async () => {
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Hiciste demasiadas requests. Esperá unos segundos y probá de nuevo.",
    { limit: "daily" },
    { headers: { "Retry-After": "43200" } },
  );
  const error = await rejection(
    api.client().payments.merchants.create(MERCHANT_PARAMS, { idempotencyKey: "alta-tope" }),
  );
  assert.ok(error instanceof RateLimitError);
  assert.deepEqual(error.data, { limit: "daily" });
  assert.equal(error.retryAfter, 43200);
  assert.equal(error.idempotencyKey, "alta-tope");
  assert.equal(api.requests.length, 1); // más de 60 s: el SDK no espera, lanza el error
});

test("payments.merchants.create: el tope diario con un Retry-After corto (60 s o menos) se reintenta solo, con la misma Idempotency-Key", async () => {
  // Como cualquier 429: si la ventana del tope se libera enseguida, el SDK espera Retry-After y
  // vuelve a mandar el alta con la misma clave y el mismo body (el 429 no creó nada).
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Hiciste demasiadas requests. Esperá unos segundos y probá de nuevo.",
    { limit: "daily" },
    { headers: { "Retry-After": "1" } },
  );
  api.add(201, MERCHANT_ACTIVE);
  const merchant = await api.client().payments.merchants.create(MERCHANT_PARAMS);
  assert.ok(merchant instanceof Merchant);
  assert.equal(merchant.id, MERCHANT_ID);
  assert.equal(api.requests.length, 2);
  const [first, second] = api.requests;
  const key = first?.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(second?.headers.get("idempotency-key"), key);
  assert.equal(first?.body, MERCHANT_BODY);
  assert.equal(second?.body, MERCHANT_BODY);
  assert.deepEqual(isolation.sleeps, [1]); // esperó lo que pidió Retry-After
  assert.equal(merchant.lastResponse?.idempotencyKey, key);
});

test("payments.merchants: fuera del piloto o sin tu negocio configurado, PermissionDeniedError", async () => {
  const api = new MockAPI();
  const merchants = api.client().payments.merchants;
  const notEnabled =
    "La API todavía no está habilitada para tu cuenta. Escribinos a soporte@raya.cash.";
  api.addError(403, "API_NOT_ENABLED", notEnabled);
  api.addError(403, "API_NOT_ENABLED", notEnabled);
  api.addError(
    403,
    "MERCHANT_NOT_CONFIGURED",
    "Para crear pagos, primero configurá tu negocio en Configuración › Negocio.",
  );
  let error = await rejection(merchants.list());
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "API_NOT_ENABLED");
  error = await rejection(merchants.create(MERCHANT_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "API_NOT_ENABLED");
  error = await rejection(merchants.create(MERCHANT_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "MERCHANT_NOT_CONFIGURED");
  assert.equal(api.requests.length, 3);
});

test("payments.merchants.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, MERCHANT_ACTIVE);
  const merchant = await api.client().payments.merchants.retrieve(MERCHANT_ID);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["GET", `${MERCHANTS_URL}/${MERCHANT_ID}`]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(merchant.constructor, Merchant);
  assert.deepEqual(merchant.toJSON(), MERCHANT_ACTIVE);
  assert.equal(merchant.lastResponse?.httpStatus, 200);
  assert.equal(merchant.lastResponse?.idempotencyKey, null);
});

test("payments.merchants.retrieve: uno que desactivó Raya trae deactivated_by en raya", async () => {
  const api = new MockAPI();
  api.add(200, MERCHANT_DEACTIVATED_BY_RAYA);
  api.add(200, MERCHANT_INACTIVE);
  const byRaya = await api.client().payments.merchants.retrieve(MERCHANT_ID);
  assert.deepEqual([byRaya.status, byRaya.deactivated_by], ["inactive", "raya"]);
  const byYou = await api.client().payments.merchants.retrieve(MERCHANT_ID);
  assert.deepEqual([byYou.status, byYou.deactivated_by], ["inactive", "account"]);
});

test("payments.merchants.retrieve: MERCHANT_NOT_FOUND es NotFoundError y no se reintenta", async () => {
  // Uno que no existe, uno de otra cuenta y un id mal formado dan el mismo 404, con data en null.
  const api = new MockAPI();
  api.addError(404, "MERCHANT_NOT_FOUND", MERCHANT_NOT_FOUND_MESSAGE);
  const error = await rejection(api.client().payments.merchants.retrieve("mch_x"));
  assert.ok(error instanceof NotFoundError);
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "MERCHANT_NOT_FOUND");
  assert.equal(error.message, MERCHANT_NOT_FOUND_MESSAGE);
  assert.equal(error.data, null);
  assert.equal(error.param, null);
  assert.equal(error.requestId, "req_test00000000000000000001");
  assert.equal(api.requests.length, 1);
});

test("payments.merchants: los ids van codificados en la ruta y con la clave de la llamada", async () => {
  const api = new MockAPI();
  api.add(200, MERCHANT_ACTIVE);
  await api.client().payments.merchants.retrieve("../balance");
  assert.equal(api.last.url.href, `${MERCHANTS_URL}/..%2Fbalance`);
  api.add(200, MERCHANT_UPDATED);
  await api
    .client()
    .payments.merchants.update("mch x/y?z=#w", { name: "Otro" }, { apiKey: OTHER_KEY });
  assert.equal(api.last.url.pathname, "/v1/payments/merchants/mch%20x%2Fy%3Fz%3D%23w");
  assert.equal(api.last.url.search, "");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  api.add(200, MERCHANT_INACTIVE);
  await api.client().payments.merchants.deactivate("mch/../x");
  assert.equal(api.last.url.pathname, "/v1/payments/merchants/mch%2F..%2Fx/deactivate");
});

for (const method of ["retrieve", "update", "deactivate", "reactivate"]) {
  for (const [value, message] of [
    ["", "merchantId no puede estar vacío."],
    ["   ", "merchantId no puede estar vacío."],
    [".", 'merchantId no puede ser "." ni "..".'],
    ["..", 'merchantId no puede ser "." ni "..".'],
  ]) {
    test(`payments.merchants.${method} rechaza el id ${JSON.stringify(value)}`, async () => {
      const api = new MockAPI();
      // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
      const untyped = api.client().payments.merchants as any;
      const error = await rejection(untyped[method](value, {}));
      assert.ok(error instanceof RangeError);
      assert.equal(error.message, message);
      assert.deepEqual(api.requests, []);
    });
  }

  test(`payments.merchants.${method}: el id tiene que ser un string`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().payments.merchants as any;
    const merchant = Merchant.constructFrom(MERCHANT_ACTIVE);
    let error = await rejection(untyped[method](1234, {}));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "merchantId tiene que ser un string, no number.");
    // El Merchant entero, en vez de su id.
    error = await rejection(untyped[method](merchant, {}));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "merchantId tiene que ser un string, no Merchant.");
    assert.deepEqual(api.requests, []);
  });
}

test("payments.merchants.list con todos los filtros, en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(200, MERCHANT_LIST);
  const page = await api.client().payments.merchants.list({
    cursor: "c1",
    limit: 50,
    status: "inactive",
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((merchant) => merchant.constructor),
    [Merchant, Merchant],
  );
  assert.deepEqual(
    page.data.map((merchant) => [merchant.id, merchant.status]),
    [
      [MERCHANT_OTHER_ID, "inactive"],
      [MERCHANT_ID, "active"],
    ],
  );
  assert.equal(page.has_more, true);
  assert.equal(page.next_cursor, MERCHANT_LIST.next_cursor);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["GET", "/v1/payments/merchants"]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  // status, limit y cursor: el orden de la API.
  assert.equal(request.url.search, "?status=inactive&limit=50&cursor=c1");
});

test("payments.merchants.list sin filtros pide la URL pelada", async () => {
  const api = new MockAPI();
  api.add(200, { ...MERCHANT_LIST, has_more: false, next_cursor: null });
  await api.client().payments.merchants.list();
  assert.equal(api.last.url.href, MERCHANTS_URL);
  api.add(200, { ...MERCHANT_LIST, has_more: false, next_cursor: null });
  await api.client().payments.merchants.list({ status: null, limit: undefined, cursor: null });
  assert.equal(api.last.url.href, MERCHANTS_URL);
});

const MERCHANT_LIST_NAMES = "status, limit y cursor";

const MERCHANT_LIST_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string]
> = [
  [
    "tax_id, que iría en la URL (puede ser un dato personal)",
    { tax_id: MERCHANT_TAX_ID },
    TypeError,
    `payments.merchants.list no acepta "tax_id": los parámetros son ${MERCHANT_LIST_NAMES}.`,
  ],
  [
    "created_gte, que la lista de merchants no tiene",
    { created_gte: "2026-11-01T00:00:00-03:00" },
    TypeError,
    `payments.merchants.list no acepta "created_gte": los parámetros son ${MERCHANT_LIST_NAMES}.`,
  ],
  [
    "params que no son un objeto",
    "active",
    TypeError,
    `payments.merchants.list recibe un objeto con sus parámetros (${MERCHANT_LIST_NAMES}).`,
  ],
  ["limit con decimales", { limit: 1.5 }, TypeError, "limit no acepta un número con decimales."],
  ["un boolean", { status: true }, TypeError, "status no puede ser un boolean."],
];

for (const [label, params, ErrorType, message] of MERCHANT_LIST_INVALID) {
  test(`payments.merchants.list valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().payments.merchants as any;
    const error = await rejection(untyped.list(params));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("payments.merchants.list: un status que la API no conoce llega y responde la API", async () => {
  const api = new MockAPI();
  const message = "status tiene que ser active o inactive.";
  api.addError(400, "PARAMETER_INVALID", message, { field: "status" });
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().payments.merchants as any;
  const error = await rejection(untyped.list({ status: "pending" }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, "status");
  assert.equal(error.message, message);
  assert.equal(api.last.url.search, "?status=pending");
});

test("payments.merchants.update: el body en el orden del contrato y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(200, MERCHANT_UPDATED);
  const merchant = await api.client().payments.merchants.update(MERCHANT_ID, {
    descriptor: "Panadería Ejemplo Centro",
    name: "Panadería Ejemplo Centro",
  });
  assert.equal(merchant.constructor, Merchant);
  assert.equal(merchant.descriptor, "PANADERIA EJEMPLO CENTRO");
  assert.equal(merchant.lastResponse?.httpStatus, 200);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", `${MERCHANTS_URL}/${MERCHANT_ID}`]);
  // name y descriptor: el orden de la API.
  assert.equal(
    request.body,
    '{"name":"Panader\\u00eda Ejemplo Centro","descriptor":"Panader\\u00eda Ejemplo Centro"}',
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(merchant.lastResponse?.idempotencyKey, key);
});

test("payments.merchants.update manda solo lo que pasás, con tu idempotencyKey", async () => {
  const api = new MockAPI();
  const merchants = api.client().payments.merchants;
  for (let index = 0; index < 4; index += 1) api.add(200, MERCHANT_UPDATED);
  await merchants.update(MERCHANT_ID, { descriptor: "PANADERIA EJEMPLO CENTRO" });
  assert.equal(api.last.body, '{"descriptor":"PANADERIA EJEMPLO CENTRO"}');
  await merchants.update(
    MERCHANT_ID,
    { name: "Panadería Ejemplo Centro", descriptor: null },
    { idempotencyKey: "cambio-1" },
  );
  assert.equal(api.last.body, '{"name":"Panader\\u00eda Ejemplo Centro"}');
  assert.equal(api.last.headers.get("idempotency-key"), "cambio-1");
  // Sin cambios: {} vuelve el merchant como está, igual que un nombre y un descriptor iguales.
  const nothing: MerchantUpdateParams = { name: undefined, descriptor: undefined };
  await merchants.update(MERCHANT_ID, nothing);
  assert.equal(api.last.body, "{}");
  await merchants.update(MERCHANT_ID, {});
  assert.equal(api.last.body, "{}");
  assert.equal(api.last.headers.get("content-type"), "application/json");
  assert.equal(api.requests.length, 4);
});

const MERCHANT_UPDATE_NAMES = "name y descriptor";

const MERCHANT_UPDATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    "PANADERIA EJEMPLO",
    TypeError,
    `payments.merchants.update recibe un objeto con sus parámetros (${MERCHANT_UPDATE_NAMES}).`,
  ],
  [
    "tax_id, que no se cambia",
    { tax_id: MERCHANT_TAX_ID },
    TypeError,
    `payments.merchants.update no acepta "tax_id": los parámetros son ${MERCHANT_UPDATE_NAMES}.`,
  ],
  [
    "status, que se cambia con deactivate y reactivate",
    { status: "inactive" },
    TypeError,
    `payments.merchants.update no acepta "status": los parámetros son ${MERCHANT_UPDATE_NAMES}.`,
  ],
  ["un name numérico", { name: 1042 }, TypeError, `${MERCHANT_NAME_TYPE} number.`],
  [
    "un descriptor que es un array",
    { name: "Panadería Ejemplo", descriptor: ["PANADERIA"] },
    TypeError,
    `${MERCHANT_DESCRIPTOR_TYPE} un array.`,
  ],
  [
    "la idempotencyKey entre los parámetros",
    { name: "Otro", idempotencyKey: "k" },
    TypeError,
    /^payments\.merchants\.update no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
];

for (const [label, params, ErrorType, message] of MERCHANT_UPDATE_INVALID) {
  test(`payments.merchants.update valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().payments.merchants as any;
    const error = await rejection(untyped.update(MERCHANT_ID, params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("payments.merchants.update: los errores, con su clase y sin reintentos", async () => {
  const api = new MockAPI();
  const merchants = api.client().payments.merchants;
  // Uno inactive (también si lo desactivó Raya) no se actualiza.
  api.addError(409, "MERCHANT_STATUS_CONFLICT", MERCHANT_STATUS_MESSAGE, {
    status: "inactive",
    deactivated_by: "raya",
  });
  let error = await rejection(
    merchants.update(MERCHANT_ID, { name: "Otro" }, { idempotencyKey: "u-1" }),
  );
  assert.ok(error instanceof ConflictError);
  assert.ok(!(error instanceof IdempotencyError));
  assert.equal(error.code, "MERCHANT_STATUS_CONFLICT");
  assert.equal(error.message, MERCHANT_STATUS_MESSAGE);
  assert.deepEqual(error.data, { status: "inactive", deactivated_by: "raya" });
  assert.equal(error.idempotencyKey, "u-1");
  // El banco no aceptó el descriptor nuevo: no cambia nada, tampoco el nombre.
  api.addError(422, "DESCRIPTOR_REJECTED", DESCRIPTOR_REJECTED_MESSAGE, { field: "descriptor" });
  error = await rejection(merchants.update(MERCHANT_ID, { descriptor: "OTRO NOMBRE" }));
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "DESCRIPTOR_REJECTED");
  assert.deepEqual(error.data, { field: "descriptor" });
  // El banco no respondió: Retry-After de 120 s, sin reintentos.
  api.addError(503, "BANK_UNAVAILABLE", BANK_UNAVAILABLE_MESSAGE, null, {
    headers: { "Retry-After": "120" },
  });
  error = await rejection(merchants.update(MERCHANT_ID, { descriptor: "OTRO NOMBRE" }));
  assert.ok(error instanceof APIError);
  assert.equal(error.code, "BANK_UNAVAILABLE");
  assert.equal(error.retryAfter, 120);
  // Un nombre bloqueado: 400 en descriptor.
  const blocked = "No podés usar ese descriptor. Si tenés dudas, escribinos a soporte@raya.cash.";
  api.addError(400, "PARAMETER_INVALID", blocked, { field: "descriptor" });
  error = await rejection(merchants.update(MERCHANT_ID, { descriptor: "OTRO NOMBRE" }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, "descriptor");
  assert.equal(error.message, blocked);
  api.addError(404, "MERCHANT_NOT_FOUND", MERCHANT_NOT_FOUND_MESSAGE);
  error = await rejection(merchants.update(MERCHANT_ID, { name: "Otro" }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "MERCHANT_NOT_FOUND");
  assert.equal(api.requests.length, 5);
});

const MERCHANT_ACTIONS: Array<["deactivate" | "reactivate", Record<string, unknown>]> = [
  ["deactivate", MERCHANT_INACTIVE],
  ["reactivate", MERCHANT_ACTIVE],
];

for (const [action, response] of MERCHANT_ACTIONS) {
  test(`payments.merchants.${action} va sin body y con una Idempotency-Key generada`, async () => {
    const api = new MockAPI();
    api.add(200, response);
    const merchant = await api.client().payments.merchants[action](MERCHANT_ID);
    const request = api.last;
    assert.deepEqual(
      [request.method, request.url.href],
      ["POST", `${MERCHANTS_URL}/${MERCHANT_ID}/${action}`],
    );
    assert.equal(request.body, undefined); // sin body, como un reembolso
    assert.equal(request.headers.get("content-type"), null);
    assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
    const key = request.headers.get("idempotency-key") ?? "";
    assert.match(key, UUID_V4);
    assert.equal(merchant.lastResponse?.idempotencyKey, key);
    assert.equal(merchant.constructor, Merchant);
    assert.equal(merchant.status, response.status);
    assert.equal(merchant.deactivated_by, response.deactivated_by);
  });

  test(`payments.merchants.${action} con tu idempotencyKey`, async () => {
    const api = new MockAPI();
    api.add(200, response);
    const merchant = await api
      .client()
      .payments.merchants[action](MERCHANT_ID, { idempotencyKey: `${action}-1` });
    assert.equal(api.last.headers.get("idempotency-key"), `${action}-1`);
    assert.equal(merchant.lastResponse?.idempotencyKey, `${action}-1`);
  });
}

test("payments.merchants.reactivate: uno que desactivó Raya da MERCHANT_STATUS_CONFLICT, sin reintentos", async () => {
  const api = new MockAPI();
  api.addError(409, "MERCHANT_STATUS_CONFLICT", MERCHANT_STATUS_MESSAGE, {
    status: "inactive",
    deactivated_by: "raya",
  });
  const error = await rejection(api.client().payments.merchants.reactivate(MERCHANT_ID));
  assert.ok(error instanceof ConflictError);
  assert.equal(error.code, "MERCHANT_STATUS_CONFLICT");
  assert.deepEqual(error.data, { status: "inactive", deactivated_by: "raya" });
  assert.equal(api.requests.length, 1); // un 409 que no es de idempotencia no se reintenta
});

test("payments.merchants: sin clave propia, cada create, update y acción genera la suya", async () => {
  const api = new MockAPI();
  const merchants = api.client().payments.merchants;
  api.add(201, MERCHANT_ACTIVE);
  api.add(201, MERCHANT_ACTIVE);
  api.add(200, MERCHANT_UPDATED);
  api.add(200, MERCHANT_INACTIVE);
  api.add(200, MERCHANT_ACTIVE);
  const results = [
    await merchants.create(MERCHANT_PARAMS),
    await merchants.create(MERCHANT_PARAMS),
    await merchants.update(MERCHANT_ID, { name: "Panadería Ejemplo Centro" }),
    await merchants.deactivate(MERCHANT_ID),
    await merchants.reactivate(MERCHANT_ID),
  ];
  const keys = api.requests.map((request) => request.headers.get("idempotency-key") ?? "");
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, 5);
  assert.deepEqual(
    results.map((merchant) => merchant.lastResponse?.idempotencyKey),
    keys,
  );
});

test("payments.merchants: las opciones se validan antes de mandar y los GET no llevan Idempotency-Key", async () => {
  const api = new MockAPI();
  const merchants = api.client().payments.merchants;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = merchants as any;
  let error = await rejection(
    merchants.create(MERCHANT_PARAMS, { idempotencyKey: "con espacios" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^idempotencyKey tiene que tener de 1 a 255 caracteres/);
  error = await rejection(untyped.deactivate(MERCHANT_ID, { idempotency_key: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  // Las acciones van sin body: el segundo argumento son las opciones.
  error = await rejection(untyped.reactivate(MERCHANT_ID, { name: "x" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^options no acepta "name"/);
  for (const call of [
    () => untyped.retrieve(MERCHANT_ID, { idempotencyKey: "k" }),
    () => untyped.list({ status: "active" }, { idempotencyKey: "k" }),
  ]) {
    error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "La Idempotency-Key solo va en los POST.");
  }
  assert.deepEqual(api.requests, []);
});

test("payments.create con merchant: va último en el body y el pago lo trae", async () => {
  const api = new MockAPI();
  api.add(201, PAYMENT_WITH_MERCHANT);
  const payment = await api.client().payments.create(
    {
      merchant: MERCHANT_ID,
      amount: 15000,
      description: "Pedido #1042",
      metadata: { cliente_id: "8812" },
    },
    { idempotencyKey: "pedido-1042-pago" },
  );
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.merchant, MERCHANT_ID);
  const request = api.last;
  assert.deepEqual([request.method, request.url.pathname], ["POST", "/v1/payments"]);
  // El orden de publicapi/payment_params.py: merchant va al final.
  assert.equal(
    request.body,
    `{"amount":15000,"description":"Pedido #1042","metadata":{"cliente_id":"8812"},"merchant":"${MERCHANT_ID}"}`,
  );
  assert.equal(request.headers.get("idempotency-key"), "pedido-1042-pago");
});

test("payments.create sin merchant (o con merchant en null) manda el body de siempre", async () => {
  const api = new MockAPI();
  const client = api.client();
  api.add(201, PAYMENT_PENDING);
  api.add(201, PAYMENT_PENDING);
  const first = await client.payments.create({ amount: 15000 });
  assert.equal(api.last.body, '{"amount":15000}');
  await client.payments.create({ amount: 15000, merchant: null });
  assert.equal(api.last.body, '{"amount":15000}');
  // El pago sin merchant lo trae en null.
  assert.equal(first.merchant, null);
});

test("payments.create valida merchant antes de mandar: el id, no el Merchant", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().payments as any;
  const merchant = Merchant.constructFrom(MERCHANT_ACTIVE);
  for (const [value, type] of [
    [merchant, "Merchant"],
    [{ id: MERCHANT_ID }, "un objeto"],
    [1234, "number"],
    [[MERCHANT_ID], "un array"],
  ]) {
    const error = await rejection(untyped.create({ amount: 15000, merchant: value }));
    assert.ok(error instanceof TypeError);
    assert.equal(
      error.message,
      `merchant tiene que ser un string con el id de un merchant (mch_…), no ${type}.`,
    );
  }
  assert.deepEqual(api.requests, []);
});

test("payments.create con merchant: lo demás lo responde la API", async () => {
  const api = new MockAPI();
  const payments = api.client().payments;
  // Un id con otro formato viaja tal cual y la API responde en merchant.
  const format =
    "merchant tiene que ser el id de un merchant: mch_ seguido de 24 letras y números.";
  api.addError(400, "PARAMETER_INVALID", format, { field: "merchant" });
  let error = await rejection(payments.create({ amount: 15000, merchant: "mch_corto" }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, "merchant");
  assert.equal(error.message, format);
  assert.equal(api.last.body, '{"amount":15000,"merchant":"mch_corto"}');
  // Uno que no existe o no es tuyo: NotFoundError en merchant.
  api.addError(404, "MERCHANT_NOT_FOUND", MERCHANT_NOT_FOUND_MESSAGE, { field: "merchant" });
  error = await rejection(payments.create({ amount: 15000, merchant: MERCHANT_OTHER_ID }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "MERCHANT_NOT_FOUND");
  assert.equal(error.param, "merchant");
  // Uno desactivado no acepta pagos nuevos.
  api.addError(409, "MERCHANT_STATUS_CONFLICT", MERCHANT_STATUS_MESSAGE, {
    status: "inactive",
    deactivated_by: "account",
  });
  error = await rejection(payments.create({ amount: 15000, merchant: MERCHANT_ID }));
  assert.ok(error instanceof ConflictError);
  assert.equal(error.code, "MERCHANT_STATUS_CONFLICT");
  assert.deepEqual(error.data, { status: "inactive", deactivated_by: "account" });
  // Una cuenta que todavía no tiene merchants.
  api.addError(
    403,
    "API_NOT_ENABLED",
    "La API todavía no está habilitada para tu cuenta. Escribinos a soporte@raya.cash.",
  );
  error = await rejection(payments.create({ amount: 15000, merchant: MERCHANT_ID }));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "API_NOT_ENABLED");
  assert.equal(api.requests.length, 4); // los 4xx no se reintentan
});

test("payments.retrieve de un pago de antes de que existiera merchant: sin la clave", async () => {
  const api = new MockAPI();
  api.add(200, PAYMENT_SUCCEEDED_WITHOUT_MERCHANT);
  const payment = await api.client().payments.retrieve(PAYMENT_ID);
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.merchant, undefined);
  assert.equal(Object.hasOwn(payment, "merchant"), false);
  assert.equal(payment.merchant ?? null, null);
  assert.deepEqual(payment.toJSON(), PAYMENT_SUCCEEDED_WITHOUT_MERCHANT);
  api.add(200, PAYMENT_SUCCEEDED);
  assert.equal((await api.client().payments.retrieve(PAYMENT_ID)).merchant, null);
});

test("en un sandbox, payments.merchants es el mismo endpoint, con la clave secreta de prueba", async () => {
  const api = new MockAPI();
  const client = api.client(SANDBOX_SECRET_KEY);
  api.add(201, SANDBOX_MERCHANT);
  api.add(201, SANDBOX_PAYMENT_WITH_MERCHANT);
  api.add(200, { ...SANDBOX_MERCHANT, status: "inactive", deactivated_by: "account" });
  const merchant = await client.payments.merchants.create(MERCHANT_PARAMS);
  assert.equal(merchant.constructor, Merchant);
  assert.equal(merchant.id, SANDBOX_MERCHANT_ID);
  const payment = await client.payments.create({ amount: 15000, merchant: merchant.id });
  assert.equal(payment.merchant, SANDBOX_MERCHANT_ID);
  // El mismo CVU de prueba que los demás pagos del sandbox: nunca transfieras plata.
  assert.match(payment.bank_transfer.cvu, /^00000002\d{14}$/);
  assert.equal(payment.bank_transfer.alias, "sandbox.no.transferir");
  const inactive = await client.payments.merchants.deactivate(merchant.id);
  assert.equal(inactive.deactivated_by, "account");
  // La misma URL que en tu cuenta real: la clave decide el entorno.
  assert.deepEqual(
    api.requests.map((request) => [
      request.method,
      request.url.href,
      request.headers.get("authorization"),
    ]),
    [
      ["POST", MERCHANTS_URL, `Bearer ${SANDBOX_SECRET_KEY}`],
      ["POST", "https://api.raya.cash/v1/payments", `Bearer ${SANDBOX_SECRET_KEY}`],
      [
        "POST",
        `${MERCHANTS_URL}/${SANDBOX_MERCHANT_ID}/deactivate`,
        `Bearer ${SANDBOX_SECRET_KEY}`,
      ],
    ],
  );
  assert.equal(api.requests[1]?.body, `{"amount":15000,"merchant":"${SANDBOX_MERCHANT_ID}"}`);
});

test("un mch_ del sandbox no existe en tu cuenta real: MERCHANT_NOT_FOUND", async () => {
  const api = new MockAPI();
  api.addError(404, "MERCHANT_NOT_FOUND", MERCHANT_NOT_FOUND_MESSAGE, { field: "merchant" });
  const error = await rejection(
    api.client().payments.create({ amount: 15000, merchant: SANDBOX_MERCHANT_ID }),
  );
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.param, "merchant");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
});

// --- Links de pago ----------------------------------------------------------------------------

const PRODUCTS_URL = "https://api.raya.cash/v1/products";
const LINKS_URL = "https://api.raya.cash/v1/payment_links";
const PRODUCT_PARAMS: ProductCreateParams = { name: "Remera negra", unit_price: 15000 };
const PRODUCT_BODY = '{"name":"Remera negra","unit_price":15000}';
const PRODUCT_IMAGE_SOURCE = "https://tienda.example.com/remera.png";
const LINK_PARAMS: PaymentLinkCreateParams = { items: [{ product: PRODUCT_ID }] };
const LINK_BODY = `{"items":[{"product":"${PRODUCT_ID}"}]}`;
// Los mensajes son los literales de la API: los del catálogo y los de los parámetros.
const PRODUCT_NOT_FOUND_MESSAGE = "No encontramos ese producto.";
const PAYMENT_LINK_NOT_FOUND_MESSAGE = "No encontramos ese link de pago.";
const PRODUCT_ARCHIVED_MESSAGE = "Ese producto está archivado. Volvé a activarlo o usá otro.";
const PAYMENT_LINKS_LIMIT_MESSAGE =
  "Llegaste al máximo de links de pago activos. Eliminá los que ya no uses.";
const PRODUCT_IMAGES_LIMIT_MESSAGE =
  "Llegaste al máximo de imágenes de productos por hoy. Probá de nuevo mañana.";
const MERCHANT_NOT_CONFIGURED_MESSAGE =
  "Debes configurar los datos de tu negocio (industria, sitio web y descripción del producto) en " +
  "'https://raya.cash/dashboard/settings/business' para usar este endpoint";
const BUSINESS_NAME_REQUIRED_MESSAGE =
  "Debes configurar tu nombre comercial en 'https://raya.cash/dashboard/settings/business' para " +
  "usar este endpoint";

// Un precio, como lo pasás y como viaja: un número JSON exacto, nunca un string ni redondeado.
const UNIT_PRICES: Array<[Amount, string]> = [
  [15000, "15000"],
  [15000.5, "15000.5"],
  ["15000.50", "15000.5"],
  [" 48500.10 ", "48500.1"],
  [15000n, "15000"],
  [new FakeDecimal("48500.50"), "48500.5"],
  // Con más de 2 decimales no se redondea: lo rechaza la API.
  ["10.005", "10.005"],
];

test("products.create: 201, el body en el orden del contrato y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(201, PRODUCT);
  const product = await api.client().products.create({
    image_url: PRODUCT_IMAGE_SOURCE,
    description: "Algodón peinado, talle único.",
    unit_price: "15000.00",
    name: "Remera negra",
  });
  assert.equal(product.constructor, Product);
  assert.deepEqual(product.toJSON(), PRODUCT);
  assert.equal(product.id, PRODUCT_ID);
  assert.equal(product.status, "active");
  assert.equal(product.unit_price, 15000);
  assert.equal(product.image_url, null); // hasta que la procesamos
  assert.equal(product.lastResponse?.httpStatus, 201);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", PRODUCTS_URL]);
  assert.equal(
    request.body,
    '{"name":"Remera negra","unit_price":15000,' +
      `"description":"Algod\\u00f3n peinado, talle \\u00fanico.","image_url":"${PRODUCT_IMAGE_SOURCE}"}`,
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // Sin clave propia, generamos un UUID v4 para esta llamada, como en payments.create.
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(product.lastResponse?.idempotencyKey, key);
});

test("products.create con tu idempotencyKey, y sin lo que está en null", async () => {
  const api = new MockAPI();
  api.add(201, PRODUCT);
  const product = await api
    .client()
    .products.create(
      { ...PRODUCT_PARAMS, description: null, image_url: undefined },
      { idempotencyKey: IDEMPOTENCY_KEY },
    );
  assert.equal(api.last.body, PRODUCT_BODY);
  assert.equal(api.last.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(product.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

test("products.create y products.update mandan unit_price como un número exacto", async () => {
  const api = new MockAPI();
  const products = api.client().products;
  for (const [unit_price, sent] of UNIT_PRICES) {
    api.add(201, PRODUCT);
    await products.create({ name: "Remera negra", unit_price });
    assert.equal(api.last.body, `{"name":"Remera negra","unit_price":${sent}}`);
    api.add(200, PRODUCT);
    await products.update(PRODUCT_ID, { unit_price });
    assert.equal(api.last.body, `{"unit_price":${sent}}`);
  }
});

const PRODUCT_CREATE_NAMES = "name, unit_price, description y image_url";
const UNIT_PRICE_TYPE =
  "tiene que ser un número en pesos (number, string decimal, bigint o un decimal como el " +
  "Decimal de decimal.js), no";

const PRODUCT_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    "Remera negra",
    TypeError,
    `products.create recibe un objeto con sus parámetros (${PRODUCT_CREATE_NAMES}).`,
  ],
  ["sin params", undefined, TypeError, `unit_price ${UNIT_PRICE_TYPE} undefined.`],
  [
    "sin unit_price",
    { name: "Remera negra" },
    TypeError,
    `unit_price ${UNIT_PRICE_TYPE} undefined.`,
  ],
  [
    "un unit_price en null",
    { name: "Remera negra", unit_price: null },
    TypeError,
    `unit_price ${UNIT_PRICE_TYPE} null.`,
  ],
  [
    "un unit_price que no es un número",
    { name: "Remera negra", unit_price: "quince mil" },
    RangeError,
    'unit_price "quince mil" no es un número: usá punto decimal y nada más, como "1500.50".',
  ],
  [
    "un unit_price con coma decimal",
    { name: "Remera negra", unit_price: "15000,50" },
    RangeError,
    /^unit_price "15000,50" no es un número/,
  ],
  [
    "un unit_price booleano",
    { name: "Remera negra", unit_price: true },
    TypeError,
    "unit_price no puede ser un boolean: mandá un número en pesos, como 1500 o 1500.5.",
  ],
  [
    "un unit_price que no es finito",
    { name: "Remera negra", unit_price: Number.NaN },
    RangeError,
    "unit_price tiene que ser un número finito, no NaN.",
  ],
  [
    "price, que se llama unit_price",
    { name: "Remera negra", price: 15000 },
    TypeError,
    `products.create no acepta "price": los parámetros son ${PRODUCT_CREATE_NAMES}.`,
  ],
  [
    "status, que no se elige al crear",
    { ...PRODUCT_PARAMS, status: "active" },
    TypeError,
    `products.create no acepta "status": los parámetros son ${PRODUCT_CREATE_NAMES}.`,
  ],
  [
    "la idempotencyKey entre los parámetros",
    { ...PRODUCT_PARAMS, idempotencyKey: "k" },
    TypeError,
    /^products\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
];

for (const [label, params, ErrorType, message] of PRODUCT_CREATE_INVALID) {
  test(`products.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().products as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("products: lo demás lo valida la API, con el campo en error.param", async () => {
  const api = new MockAPI();
  const products = api.client().products;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = products as any;
  api.addError(400, "PARAMETER_MISSING", "Falta el parámetro name.", { field: "name" });
  let error = await rejection(untyped.create({ unit_price: 15000 }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_MISSING");
  assert.equal(error.param, "name");
  assert.equal(api.last.body, '{"unit_price":15000}');
  const range =
    "unit_price tiene que ser un número con hasta 2 decimales (por ejemplo, 1500 o 1500.5).";
  api.addError(400, "PARAMETER_INVALID", range, { field: "unit_price" });
  error = await rejection(products.create({ name: "Remera negra", unit_price: 0 }));
  assert.equal(error.param, "unit_price");
  assert.equal(error.message, range);
  assert.equal(api.last.body, '{"name":"Remera negra","unit_price":0}');
  const image =
    "image_url tiene que ser una URL https:// pública de una imagen JPG o PNG, de hasta 2048 " +
    "caracteres.";
  api.addError(400, "PARAMETER_INVALID", image, { field: "image_url" });
  error = await rejection(
    products.create({ ...PRODUCT_PARAMS, image_url: "http://tienda.example.com/remera.png" }),
  );
  assert.equal(error.param, "image_url");
  assert.equal(error.message, image);
  const status = "status tiene que ser active o archived.";
  api.addError(400, "PARAMETER_INVALID", status, { field: "status" });
  error = await rejection(untyped.update(PRODUCT_ID, { status: "deleted" }));
  assert.equal(error.param, "status");
  assert.equal(error.message, status);
  assert.equal(api.last.body, '{"status":"deleted"}');
  assert.equal(api.requests.length, 4); // los 4xx no se reintentan
});

test("products.create: sin tu negocio configurado o en un tope, el error y sin reintentos", async () => {
  const api = new MockAPI();
  const products = api.client().products;
  api.addError(403, "MERCHANT_NOT_CONFIGURED", MERCHANT_NOT_CONFIGURED_MESSAGE, {
    missing: ["industry"],
  });
  let error = await rejection(products.create(PRODUCT_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "MERCHANT_NOT_CONFIGURED");
  assert.deepEqual(error.data, { missing: ["industry"] });
  for (const [limit, max, message] of [
    [
      "products",
      500,
      "Llegaste al máximo de productos (los archivados también cuentan). Podés crear el link con " +
        "un ítem suelto: name y unit_price.",
    ],
    ["product_images", 1000, PRODUCT_IMAGES_LIMIT_MESSAGE],
  ] as const) {
    api.addError(422, "LIMIT_EXCEEDED", message, { limit, max });
    error = await rejection(products.create(PRODUCT_PARAMS, { idempotencyKey: "alta-1" }));
    assert.ok(error instanceof UnprocessableEntityError);
    assert.equal(error.code, "LIMIT_EXCEEDED");
    assert.equal(error.message, message);
    assert.deepEqual(error.data, { limit, max });
    assert.equal(error.idempotencyKey, "alta-1");
  }
  assert.equal(api.requests.length, 3);
});

test("products.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, PRODUCT_WITH_IMAGE);
  const product = await api.client().products.retrieve(PRODUCT_ID);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["GET", `${PRODUCTS_URL}/${PRODUCT_ID}`]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(product.constructor, Product);
  assert.deepEqual(product.toJSON(), PRODUCT_WITH_IMAGE);
  assert.equal(product.image_url, PRODUCT_WITH_IMAGE.image_url);
  assert.equal(product.lastResponse?.idempotencyKey, null);
  api.addError(404, "PRODUCT_NOT_FOUND", PRODUCT_NOT_FOUND_MESSAGE);
  const error = await rejection(api.client().products.retrieve("prod_x"));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PRODUCT_NOT_FOUND");
  assert.equal(error.message, PRODUCT_NOT_FOUND_MESSAGE);
  assert.equal(error.param, null); // el id va en la ruta
  assert.equal(api.requests.length, 2);
});

test("products.list con todos los filtros, en el orden del contrato, y sin filtros", async () => {
  const api = new MockAPI();
  api.add(200, {
    object: "list",
    data: [PRODUCT_ARCHIVED, PRODUCT],
    has_more: true,
    next_cursor: "c2",
  });
  const page = await api
    .client()
    .products.list({ cursor: "c1", limit: 50, status: "archived" }, { apiKey: OTHER_KEY });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    page.data.map((product) => [product.constructor, product.status]),
    [
      [Product, "archived"],
      [Product, "active"],
    ],
  );
  assert.deepEqual([page.has_more, page.next_cursor], [true, "c2"]);
  const request = api.last;
  assert.equal(request.method, "GET");
  assert.equal(request.url.href, `${PRODUCTS_URL}?status=archived&limit=50&cursor=c1`);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  for (const params of [undefined, null, {}, { status: null, limit: undefined, cursor: null }]) {
    api.add(200, productPage([], null));
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const empty = await api.client().products.list(params as any);
    assert.deepEqual([...empty], []);
    assert.equal(api.last.url.href, PRODUCTS_URL);
  }
});

test("products.update: el body en el orden del contrato y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(200, PRODUCT_ARCHIVED);
  const product = await api.client().products.update(PRODUCT_ID, {
    status: "archived",
    image_url: PRODUCT_IMAGE_SOURCE,
    description: "Edición única",
    unit_price: "15000.50",
    name: "Remera negra",
  });
  assert.equal(product.constructor, Product);
  assert.equal(product.status, "archived");
  assert.equal(product.archived_at, "2026-12-24T12:00:00Z");
  assert.equal(product.unit_price, 15000.5);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", `${PRODUCTS_URL}/${PRODUCT_ID}`]);
  assert.equal(
    request.body,
    '{"name":"Remera negra","unit_price":15000.5,"description":"Edici\\u00f3n \\u00fanica",' +
      `"image_url":"${PRODUCT_IMAGE_SOURCE}","status":"archived"}`,
  );
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(product.lastResponse?.idempotencyKey, key);
});

test('products.update manda solo lo que pasás: un null no viaja y un "" sí (borra el valor)', async () => {
  const api = new MockAPI();
  const products = api.client().products;
  const cases: Array<[ProductUpdateParams, string]> = [
    // Borrar la descripción y la imagen.
    [{ description: "", image_url: "" }, '{"description":"","image_url":""}'],
    [{ description: "", image_url: null }, '{"description":""}'],
    [{ status: "active" }, '{"status":"active"}'],
    // Sin cambios: {} vuelve el producto como está.
    [{ name: null, unit_price: null, description: null, image_url: undefined, status: null }, "{}"],
    [{}, "{}"],
  ];
  for (const [params, body] of cases) {
    api.add(200, PRODUCT);
    await products.update(PRODUCT_ID, params, { idempotencyKey: "cambio-1" });
    assert.equal(api.last.body, body);
    assert.equal(api.last.headers.get("content-type"), "application/json");
    assert.equal(api.last.headers.get("idempotency-key"), "cambio-1");
  }
});

test("products.update: con una imagen nueva, el tope de imágenes por día, sin reintentos", async () => {
  const api = new MockAPI();
  api.addError(422, "LIMIT_EXCEEDED", PRODUCT_IMAGES_LIMIT_MESSAGE, {
    limit: "product_images",
    max: 1000,
  });
  const error = await rejection(
    api
      .client()
      .products.update(
        PRODUCT_ID,
        { image_url: PRODUCT_IMAGE_SOURCE },
        { idempotencyKey: "imagen-1" },
      ),
  );
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "LIMIT_EXCEEDED");
  assert.equal(error.message, PRODUCT_IMAGES_LIMIT_MESSAGE);
  assert.deepEqual(error.data, { limit: "product_images", max: 1000 });
  assert.equal(error.idempotencyKey, "imagen-1");
  assert.equal(api.last.body, `{"image_url":"${PRODUCT_IMAGE_SOURCE}"}`);
  assert.equal(api.requests.length, 1);
});

const PRODUCT_UPDATE_NAMES = "name, unit_price, description, image_url y status";

const PRODUCT_UPDATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string]
> = [
  [
    "params que no son un objeto",
    "archived",
    TypeError,
    `products.update recibe un objeto con sus parámetros (${PRODUCT_UPDATE_NAMES}).`,
  ],
  [
    "currency, que es siempre ARS",
    { currency: "USD" },
    TypeError,
    `products.update no acepta "currency": los parámetros son ${PRODUCT_UPDATE_NAMES}.`,
  ],
  [
    "un unit_price que no es un número",
    { unit_price: "gratis" },
    RangeError,
    'unit_price "gratis" no es un número: usá punto decimal y nada más, como "1500.50".',
  ],
  [
    "un unit_price que es un objeto",
    { unit_price: { amount: 15000 } },
    TypeError,
    `unit_price ${UNIT_PRICE_TYPE} un objeto.`,
  ],
];

for (const [label, params, ErrorType, message] of PRODUCT_UPDATE_INVALID) {
  test(`products.update valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().products as any;
    const error = await rejection(untyped.update(PRODUCT_ID, params));
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("paymentLinks.create: 201, checkout_url para compartir y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(201, PAYMENT_LINK);
  const link = await api.client().paymentLinks.create(LINK_PARAMS);
  assert.equal(link.constructor, PaymentLink);
  assert.deepEqual(link.toJSON(), PAYMENT_LINK);
  assert.equal(link.id, PAYMENT_LINK_ID);
  assert.equal(link.checkout_url, "https://checkout.raya.cash/abcdefghjkmn");
  assert.equal(link.items[0]?.product, PRODUCT_ID);
  assert.equal(link.lastResponse?.httpStatus, 201);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", LINKS_URL]);
  assert.equal(request.body, LINK_BODY);
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(link.lastResponse?.idempotencyKey, key);
});

test("paymentLinks.create con todo: el body y lo de adentro, en el orden del contrato", async () => {
  const api = new MockAPI();
  api.add(201, PAYMENT_LINK_SUBSCRIPTION);
  const link = await api.client().paymentLinks.create(
    {
      after_payment: { message: "¡Bienvenido al club!", type: "message" },
      collect: { address: false, phone: false, dni_each: false, dni: true, email: true },
      max_payments: 100,
      max_quantity: 6,
      recurring: true,
      promotion: { name: "3x2", pay: 2, buy: 3 },
      open_amount: false,
      title: "Club de vinos y 1 más",
      items: [
        { product: "prod_4CdEfGhJkLmNpQrStUvWxYzA" },
        { description: "Un café por mes", unit_price: "18000.00", name: "Club de cafés" },
      ],
    },
    { idempotencyKey: IDEMPOTENCY_KEY },
  );
  assert.equal(link.constructor, PaymentLink);
  assert.equal(
    api.last.body,
    '{"items":[{"product":"prod_4CdEfGhJkLmNpQrStUvWxYzA"},' +
      '{"name":"Club de caf\\u00e9s","unit_price":18000,"description":"Un caf\\u00e9 por mes"}],' +
      '"title":"Club de vinos y 1 m\\u00e1s","open_amount":false,' +
      '"promotion":{"buy":3,"pay":2,"name":"3x2"},"recurring":true,"max_quantity":6,' +
      '"max_payments":100,' +
      '"collect":{"email":true,"dni":true,"dni_each":false,"phone":false,"address":false},' +
      '"after_payment":{"type":"message","message":"\\u00a1Bienvenido al club!"}}',
  );
  assert.equal(api.last.headers.get("idempotency-key"), IDEMPOTENCY_KEY);
  assert.equal(link.lastResponse?.idempotencyKey, IDEMPOTENCY_KEY);
});

test("paymentLinks.create: un link por pedido, con un ítem suelto y max_payments en 1", async () => {
  const api = new MockAPI();
  api.add(201, PAYMENT_LINK_ORDER);
  const link = await api.client().paymentLinks.create(
    {
      items: [{ name: "Pedido 1042", unit_price: 48500.5, description: "3 remeras y envío" }],
      max_quantity: 1,
      max_payments: 1,
      collect: { email: true, phone: true, address: true },
      after_payment: { type: "redirect", url: "https://tienda.example.com/pedidos/1042" },
    },
    { idempotencyKey: "pedido-1042-link" },
  );
  assert.equal(link.items[0]?.product, null); // un ítem suelto no crea un producto
  assert.equal(link.items[0]?.unit_price, 48500.5);
  assert.deepEqual([link.max_quantity, link.max_payments], [1, 1]);
  assert.equal(
    api.last.body,
    '{"items":[{"name":"Pedido 1042","unit_price":48500.5,"description":"3 remeras y env\\u00edo"}],' +
      '"max_quantity":1,"max_payments":1,"collect":{"email":true,"phone":true,"address":true},' +
      '"after_payment":{"type":"redirect","url":"https://tienda.example.com/pedidos/1042"}}',
  );
});

test("paymentLinks.create de monto abierto: sin items", async () => {
  const api = new MockAPI();
  api.add(201, PAYMENT_LINK_OPEN_AMOUNT);
  const link = await api
    .client()
    .paymentLinks.create({ open_amount: true, title: "Donación", items: null });
  assert.equal(api.last.body, '{"title":"Donaci\\u00f3n","open_amount":true}');
  assert.equal(link.open_amount, true);
  assert.deepEqual(link.items, []);
});

test("paymentLinks.create manda cada unit_price como un número exacto", async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  for (const [unit_price, sent] of UNIT_PRICES) {
    api.add(201, PAYMENT_LINK_ORDER);
    await links.create({ items: [{ name: "Pedido 1042", unit_price }] });
    assert.equal(api.last.body, `{"items":[{"name":"Pedido 1042","unit_price":${sent}}]}`);
  }
});

test('paymentLinks: un null no viaja, tampoco adentro de un objeto, y un "" sí', async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  api.add(201, PAYMENT_LINK);
  await links.create({
    items: [{ product: PRODUCT_ID, name: null, unit_price: null, description: null }],
    title: null,
    open_amount: null,
    promotion: null,
    recurring: undefined,
    max_quantity: null,
    max_payments: undefined,
    collect: null,
    after_payment: null,
  });
  assert.equal(api.last.body, LINK_BODY);
  api.add(201, PAYMENT_LINK);
  await links.create({
    items: [{ product: null, name: "Pedido 1042", unit_price: 48500, description: "" }],
    promotion: { buy: 3, pay: 2, name: null },
    collect: { email: true, dni: null, dni_each: undefined },
    after_payment: { type: "message", message: null, url: null },
  });
  assert.equal(
    api.last.body,
    '{"items":[{"name":"Pedido 1042","unit_price":48500,"description":""}],' +
      '"promotion":{"buy":3,"pay":2},"collect":{"email":true},"after_payment":{"type":"message"}}',
  );
});

const LINK_CREATE_NAMES =
  "items, title, open_amount, promotion, recurring, max_quantity, max_payments, collect y " +
  "after_payment";
const LINK_ITEMS_TYPE =
  'items tiene que ser una lista de ítems, como [{ product: "prod_…" }] o ' +
  '[{ name: "Pedido 1042", unit_price: 48500.5 }], no';
const LINK_ITEM_TYPE =
  "tiene que ser un objeto { product } o { name, unit_price, description }, no";

const LINK_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    [{ product: PRODUCT_ID }],
    TypeError,
    `paymentLinks.create recibe un objeto con sus parámetros (${LINK_CREATE_NAMES}).`,
  ],
  [
    "items que no es una lista",
    { items: { product: PRODUCT_ID } },
    TypeError,
    `${LINK_ITEMS_TYPE} un objeto.`,
  ],
  ["items con un id suelto", { items: PRODUCT_ID }, TypeError, `${LINK_ITEMS_TYPE} string.`],
  [
    "un ítem que es el id, sin el objeto",
    { items: [PRODUCT_ID] },
    TypeError,
    `items[0] ${LINK_ITEM_TYPE} string.`,
  ],
  [
    "un ítem que es el Product",
    { items: [{ product: PRODUCT_ID }, Product.constructFrom(PRODUCT)] },
    TypeError,
    `items[1] ${LINK_ITEM_TYPE} Product.`,
  ],
  [
    "un product que es el Product, en vez de su id",
    { items: [{ product: Product.constructFrom(PRODUCT) }] },
    TypeError,
    "items[0].product tiene que ser un string con el id de un producto (prod_…), no Product.",
  ],
  [
    "un product numérico",
    { items: [{ product: PRODUCT_ID }, { product: 8812 }] },
    TypeError,
    "items[1].product tiene que ser un string con el id de un producto (prod_…), no number.",
  ],
  [
    "un unit_price que no es un número",
    { items: [{ name: "Pedido 1042", unit_price: "mil" }] },
    RangeError,
    'items[0].unit_price "mil" no es un número: usá punto decimal y nada más, como "1500.50".',
  ],
  [
    "un unit_price booleano, en el segundo ítem",
    { items: [{ product: PRODUCT_ID }, { name: "Envío", unit_price: false }] },
    TypeError,
    "items[1].unit_price no puede ser un boolean: mandá un número en pesos, como 1500 o 1500.5.",
  ],
  [
    "un unit_price que es una lista",
    { items: [{ name: "Pedido 1042", unit_price: [48500] }] },
    TypeError,
    `items[0].unit_price ${UNIT_PRICE_TYPE} un array.`,
  ],
  [
    "quantity en un ítem: la elige quien paga",
    { items: [{ product: PRODUCT_ID, quantity: 2 }] },
    TypeError,
    'items[0] no acepta "quantity": los parámetros son product, name, unit_price y description.',
  ],
  [
    "una promotion que no es un objeto",
    { ...LINK_PARAMS, promotion: "3x2" },
    TypeError,
    "promotion tiene que ser un objeto { buy, pay, name }, no string.",
  ],
  [
    "una clave que promotion no tiene",
    { ...LINK_PARAMS, promotion: { buy: 3, pay: 2, percent: 10 } },
    TypeError,
    'promotion no acepta "percent": los parámetros son buy, pay y name.',
  ],
  [
    "un collect que es una lista",
    { ...LINK_PARAMS, collect: ["email"] },
    TypeError,
    "collect tiene que ser un objeto { email, dni, dni_each, phone, address }, no un array.",
  ],
  [
    "una clave que collect no tiene",
    { ...LINK_PARAMS, collect: { name: true } },
    TypeError,
    'collect no acepta "name": los parámetros son email, dni, dni_each, phone y address.',
  ],
  [
    "un after_payment que es la URL",
    { ...LINK_PARAMS, after_payment: "https://tienda.example.com" },
    TypeError,
    "after_payment tiene que ser un objeto { type, message, url }, no string.",
  ],
  [
    "una clave que after_payment no tiene",
    { ...LINK_PARAMS, after_payment: { type: "redirect", redirect_url: "https://x.example" } },
    TypeError,
    'after_payment no acepta "redirect_url": los parámetros son type, message y url.',
  ],
  [
    "metadata, que un link no tiene",
    { ...LINK_PARAMS, metadata: { pedido: "1042" } },
    TypeError,
    `paymentLinks.create no acepta "metadata": los parámetros son ${LINK_CREATE_NAMES}.`,
  ],
  [
    "la idempotencyKey entre los parámetros",
    { ...LINK_PARAMS, idempotencyKey: "k" },
    TypeError,
    /^paymentLinks\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
];

for (const [label, params, ErrorType, message] of LINK_CREATE_INVALID) {
  test(`paymentLinks.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().paymentLinks as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

// Lo que la API rechaza viaja tal cual: ni rangos ni qué va con qué se miran acá.
const LINK_CREATE_REJECTED: Array<[string, unknown, string, string, string]> = [
  [
    "una lista vacía",
    { items: [] },
    '{"items":[]}',
    "items",
    "items tiene que ser una lista de 1 a 20 productos.",
  ],
  [
    "un ítem con las dos formas",
    { items: [{ product: PRODUCT_ID, name: "Remera", unit_price: 100 }] },
    `{"items":[{"product":"${PRODUCT_ID}","name":"Remera","unit_price":100}]}`,
    "items[0]",
    "Cada ítem lleva product (el id de un producto), o name y unit_price.",
  ],
  [
    "un ítem vacío",
    { items: [{}] },
    '{"items":[{}]}',
    "items[0]",
    "Cada ítem lleva product (el id de un producto), o name y unit_price.",
  ],
  [
    "un producto repetido",
    { items: [{ product: PRODUCT_ID }, { product: PRODUCT_ID }] },
    `{"items":[{"product":"${PRODUCT_ID}"},{"product":"${PRODUCT_ID}"}]}`,
    "items[1].product",
    "Cada producto va una sola vez en un link.",
  ],
  [
    "items con monto abierto",
    { items: [{ product: PRODUCT_ID }], title: "Donación", open_amount: true },
    `{"items":[{"product":"${PRODUCT_ID}"}],"title":"Donaci\\u00f3n","open_amount":true}`,
    "items",
    "Un link de monto abierto no lleva items.",
  ],
  [
    "una promoción fuera de rango",
    { ...LINK_PARAMS, promotion: { buy: 11, pay: 2 } },
    `{"items":[{"product":"${PRODUCT_ID}"}],"promotion":{"buy":11,"pay":2}}`,
    "promotion.buy",
    "promotion.buy tiene que ser un número entero de 2 a 10.",
  ],
  [
    "un max_quantity que no es un entero",
    { ...LINK_PARAMS, max_quantity: "dos" },
    `{"items":[{"product":"${PRODUCT_ID}"}],"max_quantity":"dos"}`,
    "max_quantity",
    "max_quantity tiene que ser un número entero de 1 a 10.",
  ],
  [
    "dni_each sin dni",
    { ...LINK_PARAMS, collect: { dni_each: true } },
    `{"items":[{"product":"${PRODUCT_ID}"}],"collect":{"dni_each":true}}`,
    "collect.dni_each",
    "Para pedir collect.dni_each, mandá también collect.dni en true.",
  ],
  [
    "una url con type message",
    { ...LINK_PARAMS, after_payment: { type: "message", url: "https://tienda.example.com" } },
    `{"items":[{"product":"${PRODUCT_ID}"}],` +
      '"after_payment":{"type":"message","url":"https://tienda.example.com"}}',
    "after_payment.url",
    "after_payment.url solo va con type redirect.",
  ],
];

for (const [label, params, body, field, message] of LINK_CREATE_REJECTED) {
  test(`paymentLinks.create: ${label} lo valida la API, con el campo en error.param`, async () => {
    const api = new MockAPI();
    api.addError(400, "PARAMETER_INVALID", message, { field });
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().paymentLinks as any;
    const error = await rejection(untyped.create(params));
    assert.ok(error instanceof InvalidRequestError);
    assert.equal(error.param, field);
    assert.equal(error.message, message);
    assert.equal(api.last.body, body);
    assert.equal(api.requests.length, 1); // los 4xx no se reintentan
  });
}

test("paymentLinks.create: lo que falta también lo dice la API, con PARAMETER_MISSING", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().paymentLinks as any;
  for (const [params, body, field] of [
    [undefined, "{}", "items"],
    [{}, "{}", "items"],
    [{ open_amount: true }, '{"open_amount":true}', "title"],
    [
      { ...LINK_PARAMS, promotion: {} },
      `{"items":[{"product":"${PRODUCT_ID}"}],"promotion":{}}`,
      "promotion.buy",
    ],
    [
      { ...LINK_PARAMS, after_payment: { url: "https://tienda.example.com" } },
      `{"items":[{"product":"${PRODUCT_ID}"}],"after_payment":{"url":"https://tienda.example.com"}}`,
      "after_payment.type",
    ],
  ] as const) {
    const message = `Falta el parámetro ${field}.`;
    api.addError(400, "PARAMETER_MISSING", message, { field });
    const error = await rejection(untyped.create(params));
    assert.ok(error instanceof InvalidRequestError);
    assert.equal(error.code, "PARAMETER_MISSING");
    assert.equal(error.param, field);
    assert.equal(api.last.body, body);
  }
});

test("paymentLinks.create: los errores, con su clase, sus datos y sin reintentos", async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  const field = "items[0].product";
  api.addError(404, "PRODUCT_NOT_FOUND", PRODUCT_NOT_FOUND_MESSAGE, { field });
  let error = await rejection(links.create(LINK_PARAMS, { idempotencyKey: "link-1" }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PRODUCT_NOT_FOUND");
  assert.equal(error.message, PRODUCT_NOT_FOUND_MESSAGE);
  assert.equal(error.param, field);
  assert.equal(error.idempotencyKey, "link-1");
  api.addError(409, "PRODUCT_ARCHIVED", PRODUCT_ARCHIVED_MESSAGE, { field });
  error = await rejection(links.create(LINK_PARAMS));
  assert.ok(error instanceof ConflictError);
  assert.ok(!(error instanceof IdempotencyError));
  assert.equal(error.code, "PRODUCT_ARCHIVED");
  assert.equal(error.message, PRODUCT_ARCHIVED_MESSAGE);
  assert.deepEqual(error.data, { field });
  api.addError(422, "LIMIT_EXCEEDED", PAYMENT_LINKS_LIMIT_MESSAGE, {
    limit: "payment_links",
    max: 10000,
  });
  error = await rejection(links.create(LINK_PARAMS));
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "LIMIT_EXCEEDED");
  assert.equal(error.message, PAYMENT_LINKS_LIMIT_MESSAGE);
  assert.deepEqual(error.data, { limit: "payment_links", max: 10000 });
  // Lo mismo que pide crear un pago: los datos de tu negocio y tu nombre comercial.
  api.addError(403, "MERCHANT_NOT_CONFIGURED", MERCHANT_NOT_CONFIGURED_MESSAGE, {
    missing: ["website", "product_description"],
  });
  error = await rejection(links.create(LINK_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "MERCHANT_NOT_CONFIGURED");
  assert.deepEqual(error.data, { missing: ["website", "product_description"] });
  api.addError(403, "BUSINESS_NAME_REQUIRED", BUSINESS_NAME_REQUIRED_MESSAGE, {
    missing: ["business_name"],
  });
  error = await rejection(links.create(LINK_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "BUSINESS_NAME_REQUIRED");
  assert.equal(error.message, BUSINESS_NAME_REQUIRED_MESSAGE);
  assert.deepEqual(error.data, { missing: ["business_name"] });
  assert.equal(api.requests.length, 5);
  assert.deepEqual(isolation.sleeps, []);
});

test("products.create y paymentLinks.create reintentan con la misma Idempotency-Key y el mismo body", async () => {
  for (const [path, body, response, create] of [
    ["/v1/products", PRODUCT_BODY, PRODUCT, (client) => client.products.create(PRODUCT_PARAMS)],
    [
      "/v1/payment_links",
      LINK_BODY,
      PAYMENT_LINK,
      (client) => client.paymentLinks.create(LINK_PARAMS),
    ],
  ] as Array<[string, string, unknown, (client: RayaClient) => Promise<RayaObject>]>) {
    const api = new MockAPI();
    api.failWith(networkError("ECONNRESET"));
    api.addError(503, "TEMPORARILY_UNAVAILABLE", "Probá de nuevo en unos segundos.", null, {
      headers: { "Retry-After": "5" },
    });
    api.add(201, response);
    const result = await create(api.client());
    assert.equal(api.requests.length, 3);
    const key = api.requests[0]?.headers.get("idempotency-key") ?? "";
    assert.match(key, UUID_V4);
    for (const request of api.requests) {
      assert.deepEqual([request.method, request.url.pathname], ["POST", path]);
      assert.equal(request.headers.get("idempotency-key"), key);
      assert.equal(request.body, body);
    }
    assert.equal(result.lastResponse?.idempotencyKey, key);
  }
});

test("paymentLinks.retrieve: también uno eliminado, con su checkout_url", async () => {
  const api = new MockAPI();
  api.add(200, PAYMENT_LINK_INACTIVE);
  const link = await api.client().paymentLinks.retrieve(PAYMENT_LINK_ID);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["GET", `${LINKS_URL}/${PAYMENT_LINK_ID}`]);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(link.constructor, PaymentLink);
  assert.deepEqual(link.toJSON(), PAYMENT_LINK_INACTIVE);
  assert.equal(link.status, "inactive");
  assert.equal(link.checkout_url, PAYMENT_LINK.checkout_url);
  assert.equal(link.lastResponse?.idempotencyKey, null);
  api.addError(404, "PAYMENT_LINK_NOT_FOUND", PAYMENT_LINK_NOT_FOUND_MESSAGE);
  const error = await rejection(api.client().paymentLinks.retrieve("plink_x"));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PAYMENT_LINK_NOT_FOUND");
  assert.equal(error.message, PAYMENT_LINK_NOT_FOUND_MESSAGE);
  assert.deepEqual([error.data, error.param], [null, null]);
  assert.equal(api.requests.length, 2);
});

test("paymentLinks.list con todos los filtros, en el orden del contrato, y sin filtros", async () => {
  const api = new MockAPI();
  api.add(200, {
    object: "list",
    data: [PAYMENT_LINK_ORDER, PAYMENT_LINK],
    has_more: false,
    next_cursor: null,
  });
  const page = await api
    .client()
    .paymentLinks.list({ cursor: "c1", limit: 50, status: "active" }, { apiKey: OTHER_KEY });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((link) => [link.constructor, link.id]),
    [
      [PaymentLink, PAYMENT_LINK_ORDER.id],
      [PaymentLink, PAYMENT_LINK_ID],
    ],
  );
  const request = api.last;
  assert.equal(request.method, "GET");
  assert.equal(request.url.href, `${LINKS_URL}?status=active&limit=50&cursor=c1`);
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  for (const params of [undefined, null, {}, { status: null, limit: undefined, cursor: null }]) {
    api.add(200, paymentLinkPage([], null));
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const empty = await api.client().paymentLinks.list(params as any);
    assert.deepEqual([...empty], []);
    assert.equal(api.last.url.href, LINKS_URL);
  }
});

test("paymentLinks.update: el body en el orden del contrato y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(200, PAYMENT_LINK);
  const link = await api.client().paymentLinks.update(PAYMENT_LINK_ID, {
    status: "active",
    after_payment: { url: "https://tienda.example.com/gracias", type: "redirect" },
    collect: { phone: true, email: false },
    max_payments: 20,
    max_quantity: 5,
    title: "Remeras de algodón",
  });
  assert.equal(link.constructor, PaymentLink);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", `${LINKS_URL}/${PAYMENT_LINK_ID}`]);
  assert.equal(
    request.body,
    '{"title":"Remeras de algod\\u00f3n","max_quantity":5,"max_payments":20,' +
      '"collect":{"email":false,"phone":true},' +
      '"after_payment":{"type":"redirect","url":"https://tienda.example.com/gracias"},' +
      '"status":"active"}',
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(link.lastResponse?.idempotencyKey, key);
});

test('paymentLinks.update manda solo lo que pasás: un null no viaja y max_payments: "" sí', async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  const cases: Array<[PaymentLinkUpdateParams, string]> = [
    // Sacarle el tope.
    [{ max_payments: "" }, '{"max_payments":""}'],
    [{ max_payments: 50, title: null }, '{"max_payments":50}'],
    // De collect, solo las claves que vienen: un null adentro tampoco viaja.
    [{ collect: { dni: false, email: null } }, '{"collect":{"dni":false}}'],
    [{ collect: {} }, '{"collect":{}}'],
    // Volver al mensaje de siempre.
    [{ after_payment: { type: "message" } }, '{"after_payment":{"type":"message"}}'],
    [
      { after_payment: { type: "message", message: "" } },
      '{"after_payment":{"type":"message","message":""}}',
    ],
    // Volver a activar uno eliminado.
    [{ status: "active" }, '{"status":"active"}'],
    [
      {
        title: null,
        max_quantity: null,
        max_payments: null,
        collect: null,
        after_payment: undefined,
        status: null,
      },
      "{}",
    ],
    [{}, "{}"],
  ];
  for (const [params, body] of cases) {
    api.add(200, PAYMENT_LINK);
    await links.update(PAYMENT_LINK_ID, params, { idempotencyKey: "cambio-1" });
    assert.equal(api.last.body, body);
    assert.equal(api.last.headers.get("idempotency-key"), "cambio-1");
  }
});

const LINK_UPDATE_NAMES = "title, max_quantity, max_payments, collect, after_payment y status";

for (const [name, value] of [
  ["items", [{ product: PRODUCT_ID }]],
  ["promotion", { buy: 3, pay: 2 }],
  ["recurring", true],
  ["open_amount", true],
] as const) {
  test(`paymentLinks.update valida antes de mandar: ${name} no se cambia`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().paymentLinks as any;
    const error = await rejection(untyped.update(PAYMENT_LINK_ID, { [name]: value }));
    assert.ok(error instanceof TypeError);
    assert.equal(
      error.message,
      `paymentLinks.update no acepta "${name}": los parámetros son ${LINK_UPDATE_NAMES}.`,
    );
    assert.deepEqual(api.requests, []);
  });
}

test("paymentLinks.update valida collect y after_payment, como al crear", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client().paymentLinks as any;
  for (const [params, message] of [
    [
      { collect: true },
      "collect tiene que ser un objeto { email, dni, dni_each, phone, address }, no boolean.",
    ],
    [
      { after_payment: [] },
      "after_payment tiene que ser un objeto { type, message, url }, no un array.",
    ],
    [
      { collect: { mail: true } },
      'collect no acepta "mail": los parámetros son email, dni, dni_each, phone y address.',
    ],
    ["inactive", `paymentLinks.update recibe un objeto con sus parámetros (${LINK_UPDATE_NAMES}).`],
  ] as const) {
    const error = await rejection(untyped.update(PAYMENT_LINK_ID, params));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, message);
  }
  assert.deepEqual(api.requests, []);
});

test("paymentLinks.update: volver a activar uno pide lo mismo que crearlo", async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  const activate = () =>
    rejection(links.update(PAYMENT_LINK_ID, { status: "active" }, { idempotencyKey: "activar-1" }));
  api.addError(403, "BUSINESS_NAME_REQUIRED", BUSINESS_NAME_REQUIRED_MESSAGE, {
    missing: ["business_name"],
  });
  let error = await activate();
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "BUSINESS_NAME_REQUIRED");
  assert.equal(error.idempotencyKey, "activar-1");
  // Uno activo ocupa un lugar: si ya tenés el máximo, queda como estaba.
  api.addError(422, "LIMIT_EXCEEDED", PAYMENT_LINKS_LIMIT_MESSAGE, {
    limit: "payment_links",
    max: 10000,
  });
  error = await activate();
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "LIMIT_EXCEEDED");
  assert.equal(error.message, PAYMENT_LINKS_LIMIT_MESSAGE);
  assert.deepEqual(error.data, { limit: "payment_links", max: 10000 });
  assert.equal(api.last.body, '{"status":"active"}');
  assert.equal(api.requests.length, 2); // ninguno se reintenta
});

test("paymentLinks.delete: sin body, Content-Type ni Idempotency-Key, y el link queda inactive", async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  // Eliminar uno ya eliminado lo devuelve igual, con la misma deactivated_at.
  for (let index = 0; index < 2; index += 1) {
    api.add(200, PAYMENT_LINK_INACTIVE);
    const link = await links.delete(PAYMENT_LINK_ID);
    assert.equal(link.constructor, PaymentLink);
    assert.deepEqual(link.toJSON(), PAYMENT_LINK_INACTIVE);
    assert.equal(link.status, "inactive");
    assert.equal(link.deactivated_at, "2026-12-24T12:00:00Z");
    assert.equal(link.checkout_url, PAYMENT_LINK.checkout_url);
    assert.equal(link.lastResponse?.httpStatus, 200);
    assert.equal(link.lastResponse?.idempotencyKey, null);
    const request = api.last;
    assert.deepEqual(
      [request.method, request.url.href],
      ["DELETE", `${LINKS_URL}/${PAYMENT_LINK_ID}`],
    );
    assert.equal(request.body, undefined);
    assert.equal(request.headers.get("content-type"), null);
    assert.equal(request.headers.get("idempotency-key"), null);
    assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
    assert.equal(request.headers.get("accept"), "application/json");
  }
  api.addError(404, "PAYMENT_LINK_NOT_FOUND", PAYMENT_LINK_NOT_FOUND_MESSAGE);
  const error = await rejection(links.delete("plink_x", { apiKey: OTHER_KEY }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PAYMENT_LINK_NOT_FOUND");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(api.requests.length, 3);
});

test("eliminar un link y volver a activarlo: la misma checkout_url", async () => {
  const api = new MockAPI();
  const links = api.client().paymentLinks;
  api.add(200, PAYMENT_LINK_INACTIVE);
  api.add(200, PAYMENT_LINK);
  const removed = await links.delete(PAYMENT_LINK_ID);
  const back = await links.update(removed.id, { status: "active" });
  assert.deepEqual([back.status, back.deactivated_at], ["active", null]);
  assert.equal(back.checkout_url, removed.checkout_url);
  assert.deepEqual(
    api.requests.map((request) => [request.method, request.url.pathname, request.body]),
    [
      ["DELETE", `/v1/payment_links/${PAYMENT_LINK_ID}`, undefined],
      ["POST", `/v1/payment_links/${PAYMENT_LINK_ID}`, '{"status":"active"}'],
    ],
  );
});

test("paymentLinks.listPayments: los Payment de siempre, con el link en metadata", async () => {
  const api = new MockAPI();
  api.add(200, linkPaymentPage([PAYMENT_ID, OPEN_PAYMENT_ID], null));
  const page = await api
    .client()
    .paymentLinks.listPayments(
      PAYMENT_LINK_ID,
      { cursor: "c1", limit: 50, status: "succeeded" },
      { apiKey: OTHER_KEY },
    );
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    page.data.map((payment) => [payment.constructor, payment.id]),
    [
      [Payment, PAYMENT_ID],
      [Payment, OPEN_PAYMENT_ID],
    ],
  );
  const [payment] = page.data;
  assert.deepEqual(payment?.toJSON(), LINK_PAYMENT);
  assert.deepEqual(payment?.metadata, LINK_PAYMENT_METADATA);
  assert.equal(payment?.metadata.payment_link, PAYMENT_LINK_ID);
  const request = api.last;
  assert.equal(request.method, "GET");
  assert.equal(
    request.url.href,
    `${LINKS_URL}/${PAYMENT_LINK_ID}/payments?status=succeeded&limit=50&cursor=c1`,
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  for (const params of [undefined, null, {}, { status: null, limit: undefined, cursor: null }]) {
    api.add(200, linkPaymentPage([], null));
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    await api.client().paymentLinks.listPayments(PAYMENT_LINK_ID, params as any);
    assert.equal(api.last.url.href, `${LINKS_URL}/${PAYMENT_LINK_ID}/payments`);
  }
  api.addError(404, "PAYMENT_LINK_NOT_FOUND", PAYMENT_LINK_NOT_FOUND_MESSAGE);
  const error = await rejection(api.client().paymentLinks.listPayments("plink_x"));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PAYMENT_LINK_NOT_FOUND");
});

test("un pago de un link se reembolsa como cualquier otro", async () => {
  const api = new MockAPI();
  const client = api.client(OTHER_KEY);
  api.add(200, linkPaymentPage([PAYMENT_ID], null));
  const [payment] = (await client.paymentLinks.listPayments(PAYMENT_LINK_ID)).data;
  api.add(200, { ...PAYMENT_REFUNDED, metadata: LINK_PAYMENT_METADATA });
  const refunded = await payment?.refund({ idempotencyKey: "reembolso-1" });
  assert.equal(refunded?.status, "refunded");
  assert.equal(api.last.url.pathname, `/v1/payments/${PAYMENT_ID}/refund`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

const LINKS_LIST_NAMES = "status, limit y cursor";

for (const [method, statuses, call] of [
  ["products.list", "active o archived", (client, params) => client.products.list(params)],
  ["paymentLinks.list", "active o inactive", (client, params) => client.paymentLinks.list(params)],
  [
    "paymentLinks.listPayments",
    "pending, succeeded, expired, failed o refunded",
    (client, params) => client.paymentLinks.listPayments(PAYMENT_LINK_ID, params),
  ],
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
] as Array<[string, string, (client: RayaClient, params: any) => Promise<unknown>]>) {
  test(`${method} valida antes de mandar`, async () => {
    const api = new MockAPI();
    for (const [params, message] of [
      [
        { created_gte: "2026-12-01T00:00:00-03:00" },
        `${method} no acepta "created_gte": los parámetros son ${LINKS_LIST_NAMES}.`,
      ],
      ["active", `${method} recibe un objeto con sus parámetros (${LINKS_LIST_NAMES}).`],
      [{ limit: 1.5 }, "limit no acepta un número con decimales."],
      [{ status: true }, "status no puede ser un boolean."],
    ]) {
      const error = await rejection(call(api.client(), params));
      assert.ok(error instanceof TypeError);
      assert.equal(error.message, message);
    }
    assert.deepEqual(api.requests, []);
  });

  test(`${method}: un status que la API no conoce llega y responde la API`, async () => {
    const api = new MockAPI();
    const message = `status tiene que ser ${statuses}.`;
    api.addError(400, "PARAMETER_INVALID", message, { field: "status" });
    const error = await rejection(call(api.client(), { status: "nuevo" }));
    assert.ok(error instanceof InvalidRequestError);
    assert.equal(error.param, "status");
    assert.equal(error.message, message);
    assert.equal(api.last.url.search, "?status=nuevo");
  });
}

const LINK_ID_METHODS: Array<["products" | "paymentLinks", string, string]> = [
  ["products", "retrieve", "productId"],
  ["products", "update", "productId"],
  ["paymentLinks", "retrieve", "paymentLinkId"],
  ["paymentLinks", "update", "paymentLinkId"],
  ["paymentLinks", "delete", "paymentLinkId"],
  ["paymentLinks", "listPayments", "paymentLinkId"],
];

for (const [service, method, name] of LINK_ID_METHODS) {
  test(`${service}.${method} valida el id antes de mandar`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client()[service] as any;
    for (const [value, ErrorType, message] of [
      ["", RangeError, `${name} no puede estar vacío.`],
      ["   ", RangeError, `${name} no puede estar vacío.`],
      [".", RangeError, `${name} no puede ser "." ni "..".`],
      ["..", RangeError, `${name} no puede ser "." ni "..".`],
      [1042, TypeError, `${name} tiene que ser un string, no number.`],
      [undefined, TypeError, `${name} tiene que ser un string, no undefined.`],
      [null, TypeError, `${name} tiene que ser un string, no null.`],
      // El objeto entero, en vez de su id.
      [Product.constructFrom(PRODUCT), TypeError, `${name} tiene que ser un string, no Product.`],
      [
        PaymentLink.constructFrom(PAYMENT_LINK),
        TypeError,
        `${name} tiene que ser un string, no PaymentLink.`,
      ],
    ] as const) {
      const error = await rejection(untyped[method](value, {}));
      assert.equal(error.constructor, ErrorType);
      assert.equal(error.message, message);
    }
    assert.deepEqual(api.requests, []);
  });
}

test("products y paymentLinks: los ids van codificados en la ruta", async () => {
  const api = new MockAPI();
  const { products, paymentLinks } = api.client();
  api.add(200, PRODUCT);
  await products.retrieve("../balance");
  assert.equal(api.last.url.href, `${PRODUCTS_URL}/..%2Fbalance`);
  api.add(200, PRODUCT);
  await products.update("prod x/y?z=#w", {});
  assert.equal(api.last.url.pathname, "/v1/products/prod%20x%2Fy%3Fz%3D%23w");
  assert.equal(api.last.url.search, "");
  api.add(200, PAYMENT_LINK_INACTIVE);
  await paymentLinks.delete("plink/../x");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["DELETE", "/v1/payment_links/plink%2F..%2Fx"],
  );
  api.add(200, linkPaymentPage([], null));
  await paymentLinks.listPayments("plink/x");
  assert.equal(api.last.url.pathname, "/v1/payment_links/plink%2Fx/payments");
});

test("products y paymentLinks: los GET y el DELETE no llevan Idempotency-Key", async () => {
  const api = new MockAPI();
  const client = api.client();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const products = client.products as any;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const paymentLinks = client.paymentLinks as any;
  const options = { idempotencyKey: "k" };
  for (const call of [
    () => products.retrieve(PRODUCT_ID, options),
    () => products.list({}, options),
    () => paymentLinks.retrieve(PAYMENT_LINK_ID, options),
    () => paymentLinks.list({}, options),
    () => paymentLinks.delete(PAYMENT_LINK_ID, options),
    () => paymentLinks.listPayments(PAYMENT_LINK_ID, {}, options),
  ]) {
    const error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "La Idempotency-Key solo va en los POST.");
  }
  // delete va sin body: su segundo argumento son las opciones.
  const error = await rejection(paymentLinks.delete(PAYMENT_LINK_ID, { status: "inactive" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^options no acepta "status"/);
  assert.deepEqual(api.requests, []);
});

test("products y paymentLinks: sin clave propia, cada POST genera la suya", async () => {
  const api = new MockAPI();
  const { products, paymentLinks } = api.client();
  api.add(201, PRODUCT);
  api.add(200, PRODUCT);
  api.add(201, PAYMENT_LINK);
  api.add(200, PAYMENT_LINK);
  const results = [
    await products.create(PRODUCT_PARAMS),
    await products.update(PRODUCT_ID, { name: "Remera" }),
    await paymentLinks.create(LINK_PARAMS),
    await paymentLinks.update(PAYMENT_LINK_ID, { title: "Remeras" }),
  ];
  const keys = api.requests.map((request) => request.headers.get("idempotency-key") ?? "");
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, 4);
  assert.deepEqual(
    results.map((object) => object.lastResponse?.idempotencyKey),
    keys,
  );
});

test("en un sandbox no hay links de pago: SANDBOX_NOT_SUPPORTED, sin reintentos", async () => {
  const api = new MockAPI();
  const client = api.client(SANDBOX_SECRET_KEY);
  const calls: Array<() => Promise<unknown>> = [
    () => client.products.create(PRODUCT_PARAMS),
    () => client.products.list(),
    () => client.paymentLinks.create(LINK_PARAMS),
    () => client.paymentLinks.delete(PAYMENT_LINK_ID),
    () => client.paymentLinks.listPayments(PAYMENT_LINK_ID),
  ];
  for (const call of calls) {
    api.addError(
      403,
      "SANDBOX_NOT_SUPPORTED",
      "Este endpoint todavía no está disponible en un sandbox.",
    );
    const error = await rejection(call());
    assert.ok(error instanceof PermissionDeniedError);
    assert.equal(error.code, "SANDBOX_NOT_SUPPORTED");
  }
  assert.equal(api.requests.length, calls.length);
});

// --- Cuentas dedicadas ------------------------------------------------------------------------

const DEDICATED_URL = "https://api.raya.cash/v1/dedicated_accounts";
// Las Idempotency-Keys de los ejemplos de raya.cash/api/dedicated-accounts: crear y cerrar.
const DEDICATED_CREATE_KEY = "6c1f9a2e-7b4d-4e85-9a3c-2d8e5f1b7a64";
const DEDICATED_CLOSE_KEY = "b8e2d4f6-1a3c-4b57-8d9e-0f2a4c6e8b13";
// El request de ejemplo de crear: amount, description, external_reference y metadata (sin alias).
const DEDICATED_PARAMS: DedicatedAccountCreateParams = {
  amount: 45000,
  description: "Cuenta del cliente 8812",
  external_reference: "cliente-8812",
  metadata: { cliente_id: "8812" },
};
const DEDICATED_BODY =
  '{"amount":45000,"description":"Cuenta del cliente 8812","external_reference":"cliente-8812",' +
  '"metadata":{"cliente_id":"8812"}}';
// Los textos de la API: el catálogo (publicapi/errors.py) y los de los parámetros.
const DEDICATED_NOT_FOUND_MESSAGE = "No encontramos esa cuenta dedicada.";
const ALIAS_UNAVAILABLE_MESSAGE = "Ese alias no está disponible. Probá con otro.";
const ALIAS_FORMAT_MESSAGE =
  "alias tiene que tener de 6 a 20 caracteres: letras sin tildes ni ñ, números, punto o guion, y " +
  "empezar y terminar con una letra o un número.";
const AMOUNT_INVALID_MESSAGE =
  "amount tiene que ser un número con hasta 2 decimales (por ejemplo, 1500 o 1500.5).";
const SINGLE_USE_INVALID_MESSAGE = "single_use tiene que ser true o false.";
const NOT_ENABLED_MESSAGE =
  "La API todavía no está habilitada para tu cuenta. Escribinos a soporte@raya.cash.";

test("dedicatedAccounts.create: 201, el body en el orden del contrato y una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  const account = await api.client().dedicatedAccounts.create({
    metadata: { cliente_id: "8812" },
    external_reference: "cliente-8812",
    description: "Cuenta del cliente 8812",
    amount: 45000,
    alias: "cliente.8812",
  });
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(account.object, "dedicated_account");
  assert.equal(account.cvu, DEDICATED_ACCOUNT_CVU);
  assert.equal(account.alias, "cliente_ejemplo_8812");
  assert.equal(account.holder_name, "COMERCIO EJEMPLO");
  assert.equal(account.status, "active");
  assert.equal(account.amount, 45000);
  assert.equal(account.single_use, false);
  assert.equal(account.currency, "ARS");
  assert.deepEqual(account.metadata, { cliente_id: "8812" });
  assert.equal(account.closed_at, null);
  assert.equal(account.closed_by, null);
  assert.equal(Object.hasOwn(account, "id"), false); // la identifica su cvu
  assert.equal(account.lastResponse?.httpStatus, 201);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", DEDICATED_URL]);
  // alias, amount, description, external_reference y metadata: el orden de la API, no el de los
  // parámetros.
  assert.equal(
    request.body,
    '{"alias":"cliente.8812","amount":45000,"description":"Cuenta del cliente 8812",' +
      '"external_reference":"cliente-8812","metadata":{"cliente_id":"8812"}}',
  );
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // Sin clave propia, generamos un UUID v4 para esta llamada, como en payments.create.
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(account.lastResponse?.idempotencyKey, key);
});

test("dedicatedAccounts.create: el request del ejemplo, con tu idempotencyKey", async () => {
  const api = new MockAPI();
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  const account = await api
    .client()
    .dedicatedAccounts.create(DEDICATED_PARAMS, { idempotencyKey: DEDICATED_CREATE_KEY });
  assert.equal(api.last.body, DEDICATED_BODY);
  assert.equal(api.last.headers.get("idempotency-key"), DEDICATED_CREATE_KEY);
  assert.equal(account.lastResponse?.idempotencyKey, DEDICATED_CREATE_KEY);
  assert.deepEqual(account.toJSON(), DEDICATED_ACCOUNT_ACTIVE);
});

test("dedicatedAccounts.create manda solo lo que pasás: sin nada, el body es {}", async () => {
  const api = new MockAPI();
  const accounts = api.client().dedicatedAccounts;
  for (let index = 0; index < 5; index += 1) api.add(201, DEDICATED_ACCOUNT_ANY_AMOUNT);
  // Todo es opcional: sin amount (o en null), la cuenta acepta cualquier monto; sin alias,
  // generamos uno. Nunca va sin body: {} con su Content-Type, como payments.create sin amount.
  const account = await accounts.create();
  assert.equal(account.amount, null);
  assert.equal(account.alias, null);
  assert.equal(api.last.body, "{}");
  assert.equal(api.last.headers.get("content-type"), "application/json");
  await accounts.create({});
  assert.equal(api.last.body, "{}");
  await accounts.create(
    {
      alias: null,
      amount: null,
      single_use: null,
      description: null,
      external_reference: undefined,
      metadata: null,
    },
    { idempotencyKey: "alta-vacia" },
  );
  assert.equal(api.last.body, "{}");
  assert.equal(api.last.headers.get("idempotency-key"), "alta-vacia");
  await accounts.create({ external_reference: "cliente-8812" });
  assert.equal(api.last.body, '{"external_reference":"cliente-8812"}');
  // Un alias o un texto vacío viaja: la API lo toma como ausente.
  await accounts.create({ alias: "", description: "" });
  assert.equal(api.last.body, '{"alias":"","description":""}');
  assert.equal(api.requests.length, 5);
});

test("dedicatedAccounts.create con single_use: va entre amount y description, y false también viaja", async () => {
  const api = new MockAPI();
  const accounts = api.client().dedicatedAccounts;
  api.add(201, DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE);
  // Los 6 parámetros: el body va en el orden de la API, no en el de los parámetros.
  const account = await accounts.create(
    {
      metadata: { cliente_id: "9031" },
      external_reference: "cliente-9031",
      description: "Pago único del cliente 9031",
      single_use: true,
      amount: 45000,
      alias: "cliente.9031",
    },
    { idempotencyKey: "alta-un-uso" },
  );
  assert.equal(
    api.last.body,
    '{"alias":"cliente.9031","amount":45000,"single_use":true,' +
      '"description":"Pago \\u00fanico del cliente 9031","external_reference":"cliente-9031",' +
      '"metadata":{"cliente_id":"9031"}}',
  );
  assert.equal(api.last.headers.get("idempotency-key"), "alta-un-uso");
  // Recién creada está active: la cerramos sola con la primera transferencia que aceptamos.
  assert.equal(account.constructor, DedicatedAccount);
  assert.deepEqual(
    [account.cvu, account.single_use, account.status, account.closed_at, account.closed_by],
    [DEDICATED_ACCOUNT_SINGLE_USE_CVU, true, "active", null, null],
  );
  assert.deepEqual(account.toJSON(), DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE);
  // false viaja tal cual (para la API es lo mismo que no mandarlo); null y undefined no viajan.
  for (const [params, body] of [
    [{ single_use: false }, '{"single_use":false}'],
    [{ amount: 45000, single_use: false }, '{"amount":45000,"single_use":false}'],
    [
      { external_reference: "cliente-9031", single_use: true },
      '{"single_use":true,"external_reference":"cliente-9031"}',
    ],
    [{ single_use: null }, "{}"],
    [{ amount: 45000, single_use: undefined }, '{"amount":45000}'],
  ] as const) {
    api.add(201, DEDICATED_ACCOUNT_ACTIVE);
    await accounts.create(params);
    assert.equal(api.last.body, body, JSON.stringify(params));
  }
  assert.equal(api.requests.length, 6);
});

test('dedicatedAccounts.create: single_use lo valida la API: "true", 1, 0 o un objeto viajan tal cual', async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const accounts = api.client().dedicatedAccounts as any;
  // Solo true o false: lo demás lo rechaza la API, con el campo en data.field.
  for (const [value, json] of [
    ["true", '"true"'],
    [1, "1"],
    [0, "0"],
    [{}, "{}"],
  ] as const) {
    api.addError(400, "PARAMETER_INVALID", SINGLE_USE_INVALID_MESSAGE, { field: "single_use" });
    const error = await rejection(accounts.create({ amount: 45000, single_use: value }));
    assert.ok(error instanceof InvalidRequestError);
    assert.equal(error.code, "PARAMETER_INVALID");
    assert.equal(error.param, "single_use");
    assert.equal(error.message, SINGLE_USE_INVALID_MESSAGE);
    assert.equal(api.last.body, `{"amount":45000,"single_use":${json}}`);
  }
  assert.equal(api.requests.length, 4); // los 4xx no se reintentan
});

for (const [amount, json] of [
  [45000, "45000"],
  ["45000.50", "45000.5"],
  [45000n, "45000"],
  [new FakeDecimal("45000.10"), "45000.1"],
  [" 1500.5 ", "1500.5"],
] as const) {
  test(`dedicatedAccounts.create con el monto ${JSON.stringify(String(amount))}`, async () => {
    const api = new MockAPI();
    api.add(201, DEDICATED_ACCOUNT_ACTIVE);
    await api.client().dedicatedAccounts.create({ amount });
    // Como número JSON exacto, nunca como string.
    assert.equal(api.last.body, `{"amount":${json}}`);
  });
}

const DEDICATED_CREATE_NAMES =
  "alias, amount, single_use, description, external_reference y metadata";
const DEDICATED_METADATA_TYPE =
  'metadata tiene que ser un objeto de string a string, como { cliente_id: "8812" }.';

const DEDICATED_CREATE_INVALID: Array<
  [string, unknown, typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "params que no son un objeto",
    "cliente.8812",
    TypeError,
    `dedicatedAccounts.create recibe un objeto con sus parámetros (${DEDICATED_CREATE_NAMES}).`,
  ],
  [
    "status, que no se elige al crear",
    { status: "active" },
    TypeError,
    `dedicatedAccounts.create no acepta "status": los parámetros son ${DEDICATED_CREATE_NAMES}.`,
  ],
  [
    "cvu, que lo damos nosotros",
    { cvu: DEDICATED_ACCOUNT_CVU },
    TypeError,
    `dedicatedAccounts.create no acepta "cvu": los parámetros son ${DEDICATED_CREATE_NAMES}.`,
  ],
  [
    "merchant, que las cuentas dedicadas no tienen",
    { amount: 45000, merchant: MERCHANT_ID },
    TypeError,
    `dedicatedAccounts.create no acepta "merchant": los parámetros son ${DEDICATED_CREATE_NAMES}.`,
  ],
  ["una metadata que es un array", { metadata: ["8812"] }, TypeError, DEDICATED_METADATA_TYPE],
  [
    "una metadata que es un string",
    { metadata: "cliente_id=8812" },
    TypeError,
    DEDICATED_METADATA_TYPE,
  ],
  [
    "un amount boolean",
    { amount: true },
    TypeError,
    "amount no puede ser un boolean: mandá un número en pesos, como 1500 o 1500.5.",
  ],
  [
    "un amount NaN",
    { amount: Number.NaN },
    RangeError,
    "amount tiene que ser un número finito, no NaN.",
  ],
  [
    "un amount con coma decimal",
    { amount: "45.000,50" },
    RangeError,
    'amount "45.000,50" no es un número: usá punto decimal y nada más, como "1500.50".',
  ],
  [
    "la idempotencyKey entre los parámetros",
    { amount: 45000, idempotencyKey: "k" },
    TypeError,
    /^dedicatedAccounts\.create no acepta idempotencyKey entre los parámetros: .*va en las opciones/,
  ],
];

for (const [label, params, ErrorType, message] of DEDICATED_CREATE_INVALID) {
  test(`dedicatedAccounts.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().dedicatedAccounts as any;
    const error = await rejection(untyped.create(params));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("lo demás lo valida la API: el formato del alias, los textos y el rango del monto llegan tal cual", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const accounts = api.client().dedicatedAccounts as any;
  // Un alias con guion bajo (o con tildes, o de menos de 6 caracteres) viaja como lo pasaste.
  api.addError(400, "PARAMETER_INVALID", ALIAS_FORMAT_MESSAGE, { field: "alias" });
  let error = await rejection(accounts.create({ alias: "Cliente_8812" }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_INVALID");
  assert.equal(error.param, "alias");
  assert.equal(error.message, ALIAS_FORMAT_MESSAGE);
  assert.equal(api.last.body, '{"alias":"Cliente_8812"}');
  // El tipo del alias tampoco se chequea antes: un número viaja y lo rechaza la API.
  api.addError(400, "PARAMETER_INVALID", ALIAS_FORMAT_MESSAGE, { field: "alias" });
  error = await rejection(accounts.create({ alias: 881234 }));
  assert.equal(error.param, "alias");
  assert.equal(api.last.body, '{"alias":881234}');
  // Un monto fuera de rango (0, o más de 99999999.99) o con más de 2 decimales.
  for (const [amount, json] of [
    [0, "0"],
    ["100000000", "100000000"],
    [0.1 + 0.2, "0.30000000000000004"],
  ] as const) {
    api.addError(400, "PARAMETER_INVALID", AMOUNT_INVALID_MESSAGE, { field: "amount" });
    error = await rejection(accounts.create({ amount }));
    assert.equal(error.param, "amount");
    assert.equal(api.last.body, `{"amount":${json}}`);
  }
  // Una metadata con valores que no son texto: es un objeto, así que viaja.
  const metadataInvalid =
    "metadata tiene que ser un objeto de hasta 20 claves de 1 a 40 caracteres, con valores de " +
    "texto de hasta 500.";
  api.addError(400, "PARAMETER_INVALID", metadataInvalid, { field: "metadata" });
  error = await rejection(accounts.create({ metadata: { cliente_id: 8812 } }));
  assert.equal(error.param, "metadata");
  assert.equal(api.last.body, '{"metadata":{"cliente_id":8812}}');
  assert.equal(api.requests.length, 6); // los 4xx no se reintentan
});

test("dedicatedAccounts.create: ALIAS_UNAVAILABLE es UnprocessableEntityError, en alias y sin reintentos", async () => {
  const api = new MockAPI();
  api.addError(422, "ALIAS_UNAVAILABLE", ALIAS_UNAVAILABLE_MESSAGE, { field: "alias" });
  const error = await rejection(
    api.client().dedicatedAccounts.create({ alias: "pagos.cliente" }, { idempotencyKey: "alta-1" }),
  );
  assert.ok(error instanceof UnprocessableEntityError);
  assert.equal(error.code, "ALIAS_UNAVAILABLE");
  assert.equal(error.httpStatus, 422);
  assert.equal(error.message, ALIAS_UNAVAILABLE_MESSAGE);
  assert.deepEqual(error.data, { field: "alias" });
  assert.equal(error.idempotencyKey, "alta-1");
  assert.equal(api.requests.length, 1);
});

test("dedicatedAccounts.create: BANK_UNAVAILABLE con Retry-After 120 da el error en una sola request", async () => {
  // Con más de 60 s el SDK no reintenta solo: no se creó nada.
  const api = new MockAPI();
  api.addError(503, "BANK_UNAVAILABLE", BANK_UNAVAILABLE_MESSAGE, null, {
    headers: { "Retry-After": "120" },
  });
  const error = await rejection(api.client().dedicatedAccounts.create(DEDICATED_PARAMS));
  assert.ok(error instanceof APIError);
  assert.equal(error.code, "BANK_UNAVAILABLE");
  assert.equal(error.httpStatus, 503);
  assert.equal(error.retryAfter, 120);
  assert.match(error.idempotencyKey ?? "", UUID_V4);
  assert.equal(api.requests.length, 1);
});

test("dedicatedAccounts.create reintenta un corte y un 503 corto con la misma Idempotency-Key y el mismo body", async () => {
  // Crear varias a la vez puede dar TEMPORARILY_UNAVAILABLE con un Retry-After corto.
  const api = new MockAPI();
  api.failWith(networkError("ECONNRESET"));
  api.addError(503, "TEMPORARILY_UNAVAILABLE", "Probá de nuevo en unos segundos.", null, {
    headers: { "Retry-After": "5" },
  });
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  const account = await api.client().dedicatedAccounts.create(DEDICATED_PARAMS);
  assert.equal(account.cvu, DEDICATED_ACCOUNT_CVU);
  assert.equal(api.requests.length, 3);
  const [first] = api.requests;
  const key = first?.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  for (const request of api.requests) {
    assert.equal(request.headers.get("idempotency-key"), key);
    assert.equal(request.body, DEDICATED_BODY);
  }
  assert.deepEqual(isolation.sleeps, [0.5, 5]); // el corte, con backoff; el 503, lo que pidió
  assert.equal(account.lastResponse?.idempotencyKey, key);
});

test("dedicatedAccounts.create: el tope diario (429 con data.limit daily y Retry-After largo) no se reintenta", async () => {
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Hiciste demasiadas requests. Esperá unos segundos y probá de nuevo.",
    { limit: "daily" },
    { headers: { "Retry-After": "43200" } },
  );
  const error = await rejection(
    api.client().dedicatedAccounts.create(DEDICATED_PARAMS, { idempotencyKey: "alta-tope" }),
  );
  assert.ok(error instanceof RateLimitError);
  assert.deepEqual(error.data, { limit: "daily" });
  assert.equal(error.retryAfter, 43200);
  assert.equal(error.idempotencyKey, "alta-tope");
  assert.equal(api.requests.length, 1); // más de 60 s: el SDK no espera, lanza el error
});

test("dedicatedAccounts: sin habilitar, sin tu negocio configurado o con una clave de prueba, PermissionDeniedError", async () => {
  const api = new MockAPI();
  const accounts = api.client().dedicatedAccounts;
  api.addError(403, "API_NOT_ENABLED", NOT_ENABLED_MESSAGE);
  api.addError(403, "API_NOT_ENABLED", NOT_ENABLED_MESSAGE);
  api.addError(
    403,
    "MERCHANT_NOT_CONFIGURED",
    "Para crear pagos, primero configurá tu negocio en Configuración › Negocio.",
  );
  let error = await rejection(accounts.retrieve(DEDICATED_ACCOUNT_CVU));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "API_NOT_ENABLED");
  error = await rejection(accounts.create(DEDICATED_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "API_NOT_ENABLED");
  error = await rejection(accounts.create(DEDICATED_PARAMS));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "MERCHANT_NOT_CONFIGURED");
  assert.equal(api.requests.length, 3); // los 403 no se reintentan
  // Todavía no están en el sandbox: con la clave secreta de prueba, la misma URL y SANDBOX_NOT_SUPPORTED.
  const sandbox = new MockAPI();
  const notSupported = "Este endpoint todavía no está disponible en un sandbox.";
  for (let index = 0; index < 3; index += 1) {
    sandbox.addError(403, "SANDBOX_NOT_SUPPORTED", notSupported);
  }
  const testAccounts = sandbox.client(SANDBOX_SECRET_KEY).dedicatedAccounts;
  for (const call of [
    () => testAccounts.create(DEDICATED_PARAMS),
    () => testAccounts.retrieve(DEDICATED_ACCOUNT_CVU),
    () => testAccounts.close(DEDICATED_ACCOUNT_CVU),
  ]) {
    error = await rejection(call());
    assert.ok(error instanceof PermissionDeniedError);
    assert.equal(error.code, "SANDBOX_NOT_SUPPORTED");
  }
  assert.deepEqual(
    sandbox.requests.map((request) => [
      request.method,
      request.url.href,
      request.headers.get("authorization"),
    ]),
    [
      ["POST", DEDICATED_URL, `Bearer ${SANDBOX_SECRET_KEY}`],
      ["GET", `${DEDICATED_URL}/${DEDICATED_ACCOUNT_CVU}`, `Bearer ${SANDBOX_SECRET_KEY}`],
      ["POST", `${DEDICATED_URL}/${DEDICATED_ACCOUNT_CVU}/close`, `Bearer ${SANDBOX_SECRET_KEY}`],
    ],
  );
});

test("dedicatedAccounts.retrieve", async () => {
  const api = new MockAPI();
  api.add(200, DEDICATED_ACCOUNT_ACTIVE);
  const account = await api.client().dedicatedAccounts.retrieve(DEDICATED_ACCOUNT_CVU);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["GET", `${DEDICATED_URL}/${DEDICATED_ACCOUNT_CVU}`],
  );
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(account.constructor, DedicatedAccount);
  assert.deepEqual(account.toJSON(), DEDICATED_ACCOUNT_ACTIVE);
  assert.equal(account.lastResponse?.httpStatus, 200);
  assert.equal(account.lastResponse?.idempotencyKey, null);
});

test("dedicatedAccounts.retrieve: una cerrada trae closed_at y closed_by, y una sin amount ni alias, null", async () => {
  const api = new MockAPI();
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  api.add(200, DEDICATED_ACCOUNT_CLOSED_BY_RAYA);
  api.add(200, DEDICATED_ACCOUNT_ANY_AMOUNT);
  const accounts = api.client().dedicatedAccounts;
  const byYou = await accounts.retrieve(DEDICATED_ACCOUNT_CVU);
  assert.deepEqual(
    [byYou.status, byYou.closed_at, byYou.closed_by],
    ["closed", "2026-10-24T18:40:00Z", "account"],
  );
  const byRaya = await accounts.retrieve(DEDICATED_ACCOUNT_CVU);
  assert.deepEqual([byRaya.status, byRaya.closed_by], ["closed", "raya"]);
  const any = await accounts.retrieve(DEDICATED_ACCOUNT_OTHER_CVU);
  assert.deepEqual(
    [any.amount, any.alias, any.description, any.external_reference, any.metadata],
    [null, null, null, null, {}],
  );
  assert.equal(api.last.url.pathname, `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_OTHER_CVU}`);
});

test("dedicatedAccounts: una de un solo uso ya usada trae closed_by en single_use, y cerrarla la devuelve igual", async () => {
  const api = new MockAPI();
  api.add(200, DEDICATED_ACCOUNT_SINGLE_USE_USED);
  api.add(200, DEDICATED_ACCOUNT_SINGLE_USE_USED);
  const accounts = api.client().dedicatedAccounts;
  const used = await accounts.retrieve(DEDICATED_ACCOUNT_SINGLE_USE_CVU);
  assert.equal(api.last.url.pathname, `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_SINGLE_USE_CVU}`);
  // La cerramos sola al aceptar su transferencia: closed_at es cuándo la aceptamos.
  assert.deepEqual(
    [used.single_use, used.status, used.closed_at, used.closed_by],
    [true, "closed", "2026-10-24T16:45:09Z", "single_use"],
  );
  assert.deepEqual(used.toJSON(), DEDICATED_ACCOUNT_SINGLE_USE_USED);
  // Cerrar una ya usada no es un error: 200 con la cuenta como está.
  const again = await accounts.close(DEDICATED_ACCOUNT_SINGLE_USE_CVU, {
    idempotencyKey: "cierre-un-uso",
  });
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_SINGLE_USE_CVU}/close`, undefined],
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cierre-un-uso");
  assert.equal(again.lastResponse?.httpStatus, 200);
  assert.equal(again.closed_by, "single_use");
  assert.deepEqual(again.toJSON(), used.toJSON());
});

test("dedicatedAccounts.retrieve: un status o un closed_by que el SDK no conoce pasa tal cual", async () => {
  // status y closed_by son strings abiertos: la API puede sumar valores.
  const api = new MockAPI();
  api.add(200, { ...DEDICATED_ACCOUNT_ACTIVE, status: "frozen", campo_nuevo: 1 });
  const account = await api.client().dedicatedAccounts.retrieve(DEDICATED_ACCOUNT_CVU);
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(account.status, "frozen");
  assert.equal(account.campo_nuevo, 1);
  api.add(200, { ...DEDICATED_ACCOUNT_CLOSED, closed_by: "otro_motivo" });
  const closed = await api.client().dedicatedAccounts.retrieve(DEDICATED_ACCOUNT_CVU);
  assert.equal(closed.closed_by, "otro_motivo");
});

test("dedicatedAccounts: DEDICATED_ACCOUNT_NOT_FOUND es NotFoundError y no se reintenta", async () => {
  // Una ajena, una que no existe y un CVU mal formado dan el mismo 404, con data en null.
  const api = new MockAPI();
  api.addError(404, "DEDICATED_ACCOUNT_NOT_FOUND", DEDICATED_NOT_FOUND_MESSAGE);
  api.addError(404, "DEDICATED_ACCOUNT_NOT_FOUND", DEDICATED_NOT_FOUND_MESSAGE);
  const accounts = api.client().dedicatedAccounts;
  let error = await rejection(accounts.retrieve("123"));
  assert.ok(error instanceof NotFoundError);
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "DEDICATED_ACCOUNT_NOT_FOUND");
  assert.equal(error.message, DEDICATED_NOT_FOUND_MESSAGE);
  assert.equal(error.data, null);
  assert.equal(error.param, null);
  assert.equal(error.requestId, "req_test00000000000000000001");
  assert.equal(api.last.url.pathname, "/v1/dedicated_accounts/123"); // el formato lo valida la API
  error = await rejection(accounts.close(DEDICATED_ACCOUNT_CVU, { idempotencyKey: "cierre-1" }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "DEDICATED_ACCOUNT_NOT_FOUND");
  assert.equal(error.idempotencyKey, "cierre-1");
  assert.equal(api.requests.length, 2);
});

test("dedicatedAccounts.close va sin body y con una Idempotency-Key generada", async () => {
  const api = new MockAPI();
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  const account = await api.client().dedicatedAccounts.close(DEDICATED_ACCOUNT_CVU);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["POST", `${DEDICATED_URL}/${DEDICATED_ACCOUNT_CVU}/close`],
  );
  assert.equal(request.body, undefined); // sin body, como un reembolso
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  const key = request.headers.get("idempotency-key") ?? "";
  assert.match(key, UUID_V4);
  assert.equal(account.lastResponse?.idempotencyKey, key);
  assert.equal(account.constructor, DedicatedAccount);
  assert.deepEqual(account.toJSON(), DEDICATED_ACCOUNT_CLOSED);
});

test("dedicatedAccounts.close con tu idempotencyKey; una ya cerrada vuelve igual", async () => {
  const api = new MockAPI();
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  const accounts = api.client().dedicatedAccounts;
  const account = await accounts.close(DEDICATED_ACCOUNT_CVU, {
    idempotencyKey: DEDICATED_CLOSE_KEY,
  });
  assert.equal(api.last.headers.get("idempotency-key"), DEDICATED_CLOSE_KEY);
  assert.equal(account.lastResponse?.idempotencyKey, DEDICATED_CLOSE_KEY);
  // Cerrar una cerrada no es un error: la devuelve como está (200), sin cambiar closed_at.
  const again = await accounts.close(DEDICATED_ACCOUNT_CVU);
  assert.equal(again.lastResponse?.httpStatus, 200);
  assert.deepEqual(again.toJSON(), account.toJSON());
  assert.notEqual(api.last.headers.get("idempotency-key"), DEDICATED_CLOSE_KEY);
});

test("dedicatedAccounts: reusar la idempotencyKey de create en close da IDEMPOTENCY_KEY_REUSED, sin reintentos", async () => {
  const api = new MockAPI();
  api.addError(
    409,
    "IDEMPOTENCY_KEY_REUSED",
    "Ya usaste esta Idempotency-Key con otros datos. Usá una clave nueva para cada operación.",
  );
  const error = await rejection(
    api
      .client()
      .dedicatedAccounts.close(DEDICATED_ACCOUNT_CVU, { idempotencyKey: DEDICATED_CREATE_KEY }),
  );
  assert.ok(error instanceof IdempotencyError);
  assert.equal(error.code, "IDEMPOTENCY_KEY_REUSED");
  assert.equal(error.idempotencyKey, DEDICATED_CREATE_KEY);
  assert.equal(api.requests.length, 1);
});

test("dedicatedAccounts: el CVU va codificado en la ruta y con la clave de la llamada", async () => {
  const api = new MockAPI();
  api.add(200, DEDICATED_ACCOUNT_ACTIVE);
  await api.client().dedicatedAccounts.retrieve("../balance");
  assert.equal(api.last.url.href, `${DEDICATED_URL}/..%2Fbalance`);
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  await api.client().dedicatedAccounts.close("0000 1233/x?y=#z", { apiKey: OTHER_KEY });
  assert.equal(api.last.url.pathname, "/v1/dedicated_accounts/0000%201233%2Fx%3Fy%3D%23z/close");
  assert.equal(api.last.url.search, "");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

for (const method of ["retrieve", "close"]) {
  for (const [value, message] of [
    ["", "cvu no puede estar vacío."],
    ["   ", "cvu no puede estar vacío."],
    [".", 'cvu no puede ser "." ni "..".'],
    ["..", 'cvu no puede ser "." ni "..".'],
  ]) {
    test(`dedicatedAccounts.${method} rechaza el cvu ${JSON.stringify(value)}`, async () => {
      const api = new MockAPI();
      // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
      const untyped = api.client().dedicatedAccounts as any;
      const error = await rejection(untyped[method](value, {}));
      assert.ok(error instanceof RangeError);
      assert.equal(error.message, message);
      assert.deepEqual(api.requests, []);
    });
  }

  test(`dedicatedAccounts.${method}: el cvu tiene que ser un string`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().dedicatedAccounts as any;
    // Como número, un CVU pierde los ceros de adelante (y, en JavaScript, los últimos dígitos).
    let error = await rejection(untyped[method](Number(DEDICATED_ACCOUNT_CVU), {}));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "cvu tiene que ser un string, no number.");
    error = await rejection(untyped[method](BigInt(DEDICATED_ACCOUNT_CVU), {}));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "cvu tiene que ser un string, no bigint.");
    // La DedicatedAccount entera, en vez de su cvu.
    const account = DedicatedAccount.constructFrom(DEDICATED_ACCOUNT_ACTIVE);
    error = await rejection(untyped[method](account, {}));
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "cvu tiene que ser un string, no DedicatedAccount.");
    assert.deepEqual(api.requests, []);
  });
}

test("dedicatedAccounts: sin clave propia, cada create y cada close genera la suya", async () => {
  const api = new MockAPI();
  const accounts = api.client().dedicatedAccounts;
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  const results = [
    await accounts.create(DEDICATED_PARAMS),
    await accounts.create(DEDICATED_PARAMS),
    await accounts.close(DEDICATED_ACCOUNT_CVU),
    await accounts.close(DEDICATED_ACCOUNT_CVU),
  ];
  const keys = api.requests.map((request) => request.headers.get("idempotency-key") ?? "");
  for (const key of keys) assert.match(key, UUID_V4);
  assert.equal(new Set(keys).size, 4);
  assert.deepEqual(
    results.map((account) => account.lastResponse?.idempotencyKey),
    keys,
  );
});

test("dedicatedAccounts: las opciones se validan antes de mandar y el GET no lleva Idempotency-Key", async () => {
  const api = new MockAPI();
  const accounts = api.client().dedicatedAccounts;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = accounts as any;
  let error = await rejection(
    accounts.create(DEDICATED_PARAMS, { idempotencyKey: "con espacios" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^idempotencyKey tiene que tener de 1 a 255 caracteres/);
  error = await rejection(untyped.close(DEDICATED_ACCOUNT_CVU, { idempotency_key: "k" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  // close va sin body: el segundo argumento son las opciones.
  error = await rejection(untyped.close(DEDICATED_ACCOUNT_CVU, { reason: "x" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^options no acepta "reason"/);
  error = await rejection(untyped.retrieve(DEDICATED_ACCOUNT_CVU, { idempotencyKey: "k" }));
  assert.ok(error instanceof RangeError);
  assert.equal(error.message, "La Idempotency-Key solo va en los POST.");
  assert.deepEqual(api.requests, []);
});

// --- Sandbox: test helpers --------------------------------------------------------------------

const SIMULATE_PATH = `/v1/test/payments/${SANDBOX_PAYMENT_ID}/simulate_transfer`;
const NOT_PENDING_MESSAGE = "Solo podés simular la transferencia de un pago pendiente.";

test("en un sandbox, payments.create es el mismo endpoint, con la clave secreta de prueba", async () => {
  const api = new MockAPI();
  api.add(201, SANDBOX_PAYMENT_PENDING);
  const payment = await api
    .client(SANDBOX_SECRET_KEY)
    .payments.create({ amount: 15000, description: "Pedido #1042" });
  assert.equal(payment.constructor, Payment);
  assert.match(payment.bank_transfer.cvu, /^00000002\d{14}$/); // un CVU de prueba, que no existe
  assert.equal(payment.bank_transfer.alias, "sandbox.no.transferir");
  assert.equal(payment.checkout_url, `https://raya.cash/sandbox/pay/${SANDBOX_PAYMENT_ID}`);
  assert.deepEqual(
    [api.last.method, api.last.url.href],
    ["POST", "https://api.raya.cash/v1/payments"],
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  assert.match(api.last.headers.get("idempotency-key") ?? "", UUID_V4); // como en tu cuenta real
});

test("testHelpers.payments.simulateTransfer: POST sin body ni Idempotency-Key, con la clave de prueba", async () => {
  const api = new MockAPI();
  api.add(200, SANDBOX_PAYMENT_SUCCEEDED);
  const client = api.client(SANDBOX_SECRET_KEY);
  const payment = await client.testHelpers.payments.simulateTransfer(SANDBOX_PAYMENT_ID);
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.status, "succeeded");
  assert.equal(payment.amount_received, 15000);
  assert.deepEqual(payment.payer, SANDBOX_PAYER);
  assert.deepEqual(payment.toJSON(), SANDBOX_PAYMENT_SUCCEEDED);
  const request = api.last;
  assert.deepEqual(
    [request.method, request.url.href],
    ["POST", `https://api.raya.cash${SIMULATE_PATH}`],
  );
  assert.equal(request.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  // Sin amount no va body (la API simula el monto exacto) y nunca va Idempotency-Key.
  assert.equal(request.body, undefined);
  assert.equal(request.headers.get("content-type"), null);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.deepEqual([...request.headers.keys()].sort(), ["accept", "authorization", "user-agent"]);
  assert.equal(payment.lastResponse?.idempotencyKey, null);
  assert.equal(payment.lastResponse?.requestId, "req_test00000000000000000001");
  // El pago que devuelve recuerda su cliente: el reembolso de prueba va con la misma clave.
  api.add(200, { ...SANDBOX_PAYMENT_SUCCEEDED, status: "refunded" });
  await payment.refund({ idempotencyKey: "reembolso-1" });
  assert.equal(api.last.url.pathname, `/v1/payments/${SANDBOX_PAYMENT_ID}/refund`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "reembolso-1");
});

test("testHelpers.payments.simulateTransfer con amount: el monto viaja exacto, como número JSON", async () => {
  const api = new MockAPI();
  const helpers = api.client(SANDBOX_SECRET_KEY).testHelpers.payments;
  // Menos que el pago: failed con amount_mismatch (en un sandbox, sin el reembolso automático).
  api.add(200, SANDBOX_PAYMENT_FAILED);
  const failed = await helpers.simulateTransfer(SANDBOX_PAYMENT_ID, { amount: 1000 });
  assert.equal(failed.status, "failed");
  assert.equal(failed.failure_code, "amount_mismatch");
  assert.equal(failed.amount_received, 1000);
  assert.equal(api.last.body, '{"amount":1000}');
  assert.equal(api.last.headers.get("content-type"), "application/json");
  assert.equal(api.last.headers.get("idempotency-key"), null);
  const amounts: Array<[PaymentSimulateTransferParams["amount"], string | undefined]> = [
    ["16000.50", '{"amount":16000.5}'],
    [new FakeDecimal("16000.00"), '{"amount":16000}'],
    [16000n, '{"amount":16000}'],
    [1.6e4, '{"amount":16000}'],
    [null, undefined],
    [undefined, undefined],
  ];
  for (const [amount, body] of amounts) {
    api.add(200, SANDBOX_PAYMENT_SUCCEEDED);
    await helpers.simulateTransfer(SANDBOX_PAYMENT_ID, { amount });
    assert.equal(api.last.body, body, String(amount));
    assert.equal(api.last.headers.get("idempotency-key"), null);
  }
  // Sin parámetros, con null o con {}, tampoco va body.
  for (const params of [undefined, null, {}]) {
    api.add(200, SANDBOX_PAYMENT_SUCCEEDED);
    await helpers.simulateTransfer(SANDBOX_PAYMENT_ID, params);
    assert.equal(api.last.body, undefined);
    assert.equal(api.last.url.pathname, SIMULATE_PATH);
  }
  assert.equal(api.pending, 0);
});

test("testHelpers.payments.simulateTransfer con el id de una orden de Raya Connect da un ConnectOrder", async () => {
  const api = new MockAPI();
  const helpers = api.client(SANDBOX_SECRET_KEY).testHelpers.payments;
  api.add(200, SANDBOX_ORDER_SUCCEEDED);
  const order = await helpers.simulateTransfer(SANDBOX_ORDER_ID);
  assert.ok(order instanceof ConnectOrder);
  assert.equal(order.fee, 10);
  assert.equal(order.net_amount, 1490);
  assert.equal(order.account, SANDBOX_TEST_USER_ID);
  assert.deepEqual(order.toJSON(), SANDBOX_ORDER_SUCCEEDED);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["POST", `/v1/test/payments/${SANDBOX_ORDER_ID}/simulate_transfer`],
  );
  // Con la clave secreta de prueba del sandbox (la dueña de la app), no con el access_token.
  assert.equal(api.last.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), null);
  // La clase sale de object; sin object, el respaldo es Payment.
  api.add(200, { id: SANDBOX_PAYMENT_ID, status: "succeeded" });
  assert.equal((await helpers.simulateTransfer(SANDBOX_PAYMENT_ID)).constructor, Payment);
  // Los ids van codificados en la ruta.
  api.add(200, SANDBOX_PAYMENT_SUCCEEDED);
  await helpers.simulateTransfer("pago/1 x");
  assert.equal(api.last.url.pathname, "/v1/test/payments/pago%2F1%20x/simulate_transfer");
});

test("testHelpers.payments.simulateTransfer: los errores, con su clase y sin reintentos", async () => {
  const api = new MockAPI();
  const helpers = api.client(SANDBOX_SECRET_KEY).testHelpers.payments;
  api.addError(404, "PAYMENT_NOT_FOUND", "No encontramos ese pago.");
  let error = await rejection(helpers.simulateTransfer(PAYMENT_ID));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "PAYMENT_NOT_FOUND");
  assert.equal(error.httpStatus, 404);
  assert.equal(error.idempotencyKey, null);
  // Ya simulado, reembolsado o vencido: el estado actual en data.
  api.addError(409, "PAYMENT_NOT_PENDING", NOT_PENDING_MESSAGE, { status: "succeeded" });
  error = await rejection(helpers.simulateTransfer(SANDBOX_PAYMENT_ID));
  assert.ok(error instanceof ConflictError);
  assert.ok(!(error instanceof IdempotencyError));
  assert.equal(error.code, "PAYMENT_NOT_PENDING");
  assert.equal(error.message, NOT_PENDING_MESSAGE);
  assert.deepEqual(error.data, { status: "succeeded" });
  assert.equal(error.idempotencyKey, null);
  // Con una clave real, la API responde 403 SANDBOX_ONLY.
  api.addError(
    403,
    "SANDBOX_ONLY",
    "Este endpoint solo funciona en un sandbox: usá una credencial de prueba.",
  );
  error = await rejection(
    api.client(TEST_KEY).testHelpers.payments.simulateTransfer(SANDBOX_PAYMENT_ID),
  );
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "SANDBOX_ONLY");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  // El amount lo valida la API: el SDK no redondea.
  api.addError(
    400,
    "PARAMETER_INVALID",
    "amount tiene que ser un número con hasta 2 decimales (por ejemplo, 1500 o 1500.5).",
    { field: "amount" },
  );
  error = await rejection(helpers.simulateTransfer(SANDBOX_PAYMENT_ID, { amount: "1500.505" }));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, "amount");
  assert.equal(api.last.body, '{"amount":1500.505}');
  assert.equal(api.requests.length, 4); // los 4xx no se reintentan
  assert.ok(api.requests.every((request) => request.headers.get("idempotency-key") === null));
});

test("testHelpers.payments.simulateTransfer de un pago de monto abierto: amount es obligatorio", async () => {
  const api = new MockAPI();
  const client = api.client(SANDBOX_SECRET_KEY);
  const helpers = client.testHelpers.payments;
  api.add(201, SANDBOX_PAYMENT_OPEN_PENDING);
  const payment = await client.payments.create({ description: "Donación" });
  assert.equal(payment.amount, null);
  assert.equal(payment.checkout_url, `https://raya.cash/sandbox/pay/${SANDBOX_PAYMENT_ID}`);
  // Sin amount va sin body, como siempre: no hay monto exacto que simular y responde la API.
  api.addError(400, "PARAMETER_MISSING", "Falta el parámetro amount.", { field: "amount" });
  const error = await rejection(helpers.simulateTransfer(payment.id));
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.code, "PARAMETER_MISSING");
  assert.equal(error.param, "amount");
  assert.equal(error.httpStatus, 400);
  assert.equal(api.last.body, undefined);
  // Con amount, succeeded por lo simulado (nunca failed): amount y amount_received en ese monto.
  api.add(200, SANDBOX_PAYMENT_OPEN_SUCCEEDED);
  const paid = await helpers.simulateTransfer(payment.id, { amount: "1500.50" });
  assert.equal(api.last.body, '{"amount":1500.5}');
  assert.equal(api.last.headers.get("idempotency-key"), null);
  assert.ok(paid instanceof Payment);
  assert.equal(paid.status, "succeeded");
  assert.equal(paid.failure_code, null);
  assert.deepEqual([paid.amount, paid.amount_received], [1500.5, 1500.5]);
  assert.deepEqual(paid.toJSON(), SANDBOX_PAYMENT_OPEN_SUCCEEDED);
  assert.equal(api.requests.length, 3); // el 400 no se reintenta
});

test("testHelpers.payments.simulateTransfer: un corte se reintenta, siempre sin Idempotency-Key", async () => {
  const api = new MockAPI();
  const helpers = api.client(SANDBOX_SECRET_KEY).testHelpers.payments;
  // El primer intento llegó y simuló, pero se cortó la respuesta: el reintento recibe el 409.
  api.failWith(networkError("ECONNRESET"));
  api.addError(409, "PAYMENT_NOT_PENDING", NOT_PENDING_MESSAGE, { status: "succeeded" });
  const error = await rejection(helpers.simulateTransfer(SANDBOX_PAYMENT_ID));
  assert.ok(error instanceof ConflictError);
  assert.equal(error.code, "PAYMENT_NOT_PENDING");
  assert.equal(api.requests.length, 2);
  assert.ok(api.requests.every((request) => request.headers.get("idempotency-key") === null));
  // Sin reintentos, el corte sale como APIConnectionError, sin una clave para reintentar.
  api.failWith(networkError("ECONNRESET"));
  const cut = await rejection(
    helpers.simulateTransfer(SANDBOX_PAYMENT_ID, null, { maxNetworkRetries: 0 }),
  );
  assert.ok(cut instanceof APIConnectionError);
  assert.equal(cut.code, "NETWORK_ERROR");
  assert.equal(cut.idempotencyKey, null);
  assert.doesNotMatch(cut.message, /Idempotency-Key/);
});

test("testHelpers.payments.simulateTransfer no acepta idempotencyKey: no lleva Idempotency-Key", async () => {
  const api = new MockAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = api.client(SANDBOX_SECRET_KEY).testHelpers.payments as any;
  let error = await rejection(
    untyped.simulateTransfer(SANDBOX_PAYMENT_ID, {}, { idempotencyKey: "simular-1" }),
  );
  assert.ok(error instanceof RangeError);
  assert.equal(
    error.message,
    "testHelpers.payments.simulateTransfer no acepta idempotencyKey en las opciones: no lleva " +
      "Idempotency-Key, un pago se simula una sola vez (repetirlo responde PAYMENT_NOT_PENDING).",
  );
  // Entre los parámetros, el mismo motivo (no «va en las opciones», como en los demás POST).
  error = await rejection(
    untyped.simulateTransfer(SANDBOX_PAYMENT_ID, { amount: 1, idempotencyKey: "simular-1" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /no acepta idempotencyKey entre los parámetros: no lleva Idem/);
  error = await rejection(
    untyped.simulateTransfer(SANDBOX_PAYMENT_ID, { idempotency_key: "simular-1" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /no acepta idempotency_key entre los parámetros/);
  error = await rejection(
    untyped.simulateTransfer(SANDBOX_PAYMENT_ID, null, { idempotency_key: "simular-1" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /¿quisiste decir idempotencyKey\?/);
  assert.deepEqual(api.requests, []);
  // Las opciones que sí acepta: apiKey, timeout y maxNetworkRetries.
  api.add(200, SANDBOX_PAYMENT_SUCCEEDED);
  await api.client(TEST_KEY).testHelpers.payments.simulateTransfer(SANDBOX_PAYMENT_ID, null, {
    apiKey: SANDBOX_SECRET_KEY,
    timeout: 5_000,
    maxNetworkRetries: 0,
  });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), null);
});

const SIMULATE_INVALID: Array<[unknown[], typeof TypeError | typeof RangeError, RegExp]> = [
  [[SANDBOX_PAYMENT_ID, { amount: true }], TypeError, /^amount no puede ser un boolean/],
  [[SANDBOX_PAYMENT_ID, { amount: "mil" }], RangeError, /^amount "mil" no es un número/],
  [
    [SANDBOX_PAYMENT_ID, { amount: "Infinity" }],
    RangeError,
    /^amount tiene que ser un número finito/,
  ],
  [
    [SANDBOX_PAYMENT_ID, { amount: 1, status: "succeeded" }],
    TypeError,
    /^testHelpers\.payments\.simulateTransfer no acepta "status": los parámetros son amount\.$/,
  ],
  [
    [SANDBOX_PAYMENT_ID, 1500],
    TypeError,
    /^testHelpers\.payments\.simulateTransfer recibe un objeto con sus parámetros \(amount\)\.$/,
  ],
  [[""], RangeError, /^paymentId no puede estar vacío\.$/],
  [[".."], RangeError, /^paymentId no puede ser "\." ni "\.\."\.$/],
  [[1234], TypeError, /^paymentId tiene que ser un string, no number\.$/],
  [[SANDBOX_PAYMENT_ID, {}, "rápido"], TypeError, /^options tiene que ser un objeto/],
];

for (const [args, ErrorType, message] of SIMULATE_INVALID) {
  test(`testHelpers.payments.simulateTransfer valida antes de mandar: ${JSON.stringify(args)}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client(SANDBOX_SECRET_KEY).testHelpers.payments as any;
    const error = await rejection(untyped.simulateTransfer(...args));
    assert.equal(error.constructor, ErrorType);
    assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

// --- Conciliación -----------------------------------------------------------------------------

const RECONCILIATIONS_URL = "https://api.raya.cash/v1/reconciliations";
const RECONCILIATION_BODY = `{"coelsa_id":"${RECONCILIATION_COELSA_ID}"}`;
// Los textos de la API: los del parámetro (publicapi/reconciliation_params.py) y los del catálogo.
const COELSA_ID_FORMAT_MESSAGE = "coelsa_id tiene que tener 22 letras y números.";
const COELSA_ID_DIGITS_MESSAGE =
  "coelsa_id tiene que tener 22 letras y números: eso parece un CBU, un CVU o un número de " +
  "operación.";
const COELSA_ID_SANDBOX_MESSAGE =
  "coelsa_id es de una transferencia simulada en un sandbox, no de una transferencia real.";
const TEMPORARILY_UNAVAILABLE_MESSAGE =
  "No pudimos procesar la request en este momento. Probá de nuevo en unos segundos.";
const RECONCILIATION_IDEMPOTENCY_MESSAGE =
  "no lleva Idempotency-Key, es solo una consulta (no acredita ni devuelve nada).";

// La clase de listed en cada ejemplo de la referencia (null: no hay objeto).
const RECONCILIATION_LISTED_CLASSES = {
  listed_payment: Payment,
  listed_account: Transfer,
  listed_dedicated_account: DedicatedAccountTransfer,
  received_payment: null,
  received_dedicated_account: null,
  returned_payment: null,
  not_found: null,
};

test("reconciliations.create: un POST con solo coelsa_id, sin Idempotency-Key, y la Reconciliation", async () => {
  const api = new MockAPI();
  api.add(200, RECONCILIATION_LISTED_PAYMENT);
  const reconciliation = await api
    .client()
    .reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID });
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.equal(reconciliation.object, "reconciliation");
  assert.equal(reconciliation.coelsa_id, RECONCILIATION_COELSA_ID);
  assert.deepEqual([reconciliation.status, reconciliation.destination], ["listed", "payment"]);
  assert.deepEqual(
    [reconciliation.dedicated_account, reconciliation.transfer, reconciliation.returned],
    [null, null, null],
  );
  // Ya la registramos: listed es el pago, con su clase (el mismo de payments.retrieve).
  const payment = reconciliation.listed;
  assert.ok(payment instanceof Payment);
  assert.equal(payment.id, PAYMENT_ID);
  assert.equal(payment.status, "succeeded");
  assert.deepEqual(payment.toJSON(), PAYMENT_SUCCEEDED);
  assert.deepEqual(reconciliation.toJSON(), RECONCILIATION_LISTED_PAYMENT);
  assert.equal(reconciliation.lastResponse?.httpStatus, 200);
  assert.equal(reconciliation.lastResponse?.requestId, "req_test00000000000000000001");
  assert.equal(reconciliation.lastResponse?.idempotencyKey, null);
  const request = api.last;
  assert.deepEqual([request.method, request.url.href], ["POST", RECONCILIATIONS_URL]);
  // El COELSA ID va solo en el body: nunca en la URL.
  assert.equal(request.url.search, "");
  assert.equal(request.body, RECONCILIATION_BODY);
  assert.equal(request.headers.get("content-type"), "application/json");
  assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.match(request.headers.get("user-agent") ?? "", /^rayacash-node\/\d+\.\d+\.\d+ /);
  assert.equal(request.headers.get("idempotency-key"), null);
  assert.deepEqual([...request.headers.keys()].sort(), [
    "accept",
    "authorization",
    "content-type",
    "user-agent",
  ]);
  assert.equal(api.requests.length, 1);
});

for (const [name, fixture] of Object.entries(RECONCILIATIONS)) {
  test(`reconciliations.create: el ejemplo ${name} de la referencia, tal cual y en su orden`, async () => {
    const api = new MockAPI();
    api.add(200, fixture);
    const reconciliation = await api
      .client()
      .reconciliations.create({ coelsa_id: fixture.coelsa_id });
    assert.equal(api.last.body, `{"coelsa_id":"${fixture.coelsa_id}"}`);
    assert.equal(reconciliation.constructor, Reconciliation);
    assert.equal(reconciliation.status, fixture.status);
    assert.deepEqual(reconciliation.toJSON(), fixture);
    assert.deepEqual(JSON.parse(JSON.stringify(reconciliation)), fixture);
    assert.deepEqual(Object.keys(reconciliation), Object.keys(fixture));
    // listed: el objeto donde quedó registrada, en su clase (sale de su object).
    const ListedClass = RECONCILIATION_LISTED_CLASSES[name as keyof typeof RECONCILIATIONS];
    if (ListedClass === null) {
      assert.equal(reconciliation.listed, null);
    } else {
      assert.equal(reconciliation.listed?.constructor, ListedClass);
      assert.deepEqual(reconciliation.listed?.toJSON(), fixture.listed);
      assert.equal(reconciliation.listed?.lastResponse, null); // la respuesta es de la conciliación
    }
    // transfer y returned no tienen object: quedan como objetos comunes, con sus claves en orden.
    if (fixture.transfer === null) {
      assert.equal(reconciliation.transfer, null);
    } else {
      assert.equal(Object.getPrototypeOf(reconciliation.transfer), Object.prototype);
      assert.deepEqual(Object.keys(reconciliation.transfer ?? {}), [
        "amount",
        "created_at",
        "payer_name",
      ]);
    }
    if (fixture.returned === null) {
      assert.equal(reconciliation.returned, null);
    } else {
      assert.equal(Object.getPrototypeOf(reconciliation.returned), Object.prototype);
      assert.deepEqual(Object.keys(reconciliation.returned ?? {}), [
        "status",
        "reason",
        "returned_at",
      ]);
    }
  });
}

test("reconciliations.create: received trae lo que sabemos de la transferencia y, en una cuenta dedicada, su CVU", async () => {
  const api = new MockAPI();
  api.add(200, RECONCILIATION_RECEIVED_PAYMENT);
  api.add(200, RECONCILIATION_RECEIVED_DEDICATED_ACCOUNT);
  const reconciliations = api.client().reconciliations;
  const payment = await reconciliations.create({ coelsa_id: "M8R2T5W1Z4C7F0H3K6N9PQ" });
  assert.deepEqual([payment.status, payment.destination], ["received", "payment"]);
  assert.deepEqual(payment.transfer, {
    amount: 15000,
    created_at: "2026-10-24T14:10:52Z",
    payer_name: "María Ejemplo",
  });
  assert.deepEqual(
    [payment.dedicated_account, payment.listed, payment.returned],
    [null, null, null],
  );
  // El monto llega como number, como todos los montos de la API.
  assert.equal(typeof payment.transfer?.amount, "number");
  const dedicated = await reconciliations.create({ coelsa_id: "H5J2K8L4M1N7P3Q9R6S0TU" });
  assert.deepEqual(
    [dedicated.status, dedicated.destination, dedicated.dedicated_account],
    ["received", "dedicated_account", DEDICATED_ACCOUNT_CVU],
  );
  assert.deepEqual(dedicated.transfer, {
    amount: 45000,
    created_at: "2026-10-24T16:03:27Z",
    payer_name: "Juan Ejemplo",
  });
  assert.equal(dedicated.listed, null);
});

test("reconciliations.create: listed de un depósito y de una cuenta dedicada, con su objeto", async () => {
  const api = new MockAPI();
  api.add(200, RECONCILIATION_LISTED_ACCOUNT);
  api.add(200, RECONCILIATION_LISTED_DEDICATED_ACCOUNT);
  const reconciliations = api.client().reconciliations;
  // Un depósito a tu CVU: la Transfer de transfers.retrieve, con el COELSA ID en reference.
  const deposit = await reconciliations.create({ coelsa_id: "K4P9W2X7M1Q8V3B6N5D0RT" });
  assert.equal(deposit.destination, "account");
  const transfer = deposit.listed;
  assert.ok(transfer instanceof Transfer);
  assert.deepEqual(
    [transfer.direction, transfer.status, transfer.net_amount, transfer.reference],
    ["inbound", "completed", 48169.59, deposit.coelsa_id],
  );
  assert.deepEqual(transfer.taxes, []); // un campo que el SDK no tipa también llega
  // Una transferencia a una cuenta dedicada: la DedicatedAccountTransfer de los webhooks.
  const dedicated = await reconciliations.create({ coelsa_id: "K3P8Q1T6W9Z2B5D7F4H0JM" });
  assert.deepEqual(
    [dedicated.destination, dedicated.dedicated_account],
    ["dedicated_account", DEDICATED_ACCOUNT_CVU],
  );
  const received = dedicated.listed;
  assert.ok(received instanceof DedicatedAccountTransfer);
  assert.deepEqual(
    [received.id, received.status, received.dedicated_account, received.reference],
    [DEDICATED_TRANSFER_RECEIVED_ID, "received", DEDICATED_ACCOUNT_CVU, dedicated.coelsa_id],
  );
  assert.deepEqual(received.toJSON(), DEDICATED_TRANSFER_RECEIVED);
});

test("reconciliations.create: returned trae la devolución, con su estado, su motivo y cuándo", async () => {
  const api = new MockAPI();
  api.add(200, RECONCILIATION_RETURNED_PAYMENT);
  const reconciliation = await api
    .client()
    .reconciliations.create({ coelsa_id: "Q2W8E4R6T1Y9U3I7O5P0AS" });
  assert.deepEqual([reconciliation.status, reconciliation.destination], ["returned", "payment"]);
  assert.deepEqual(reconciliation.returned, {
    status: "returned",
    reason: "expired_unpaid",
    returned_at: "2026-10-25T15:40:03Z",
  });
  assert.deepEqual(reconciliation.transfer, {
    amount: 15000,
    created_at: "2026-10-25T15:32:18Z",
    payer_name: "María Ejemplo",
  });
  assert.equal(reconciliation.listed, null);
});

test("reconciliations.create: not_found es un 200 con todo en null, no un NotFoundError", async () => {
  const api = new MockAPI();
  api.add(200, RECONCILIATION_NOT_FOUND);
  const reconciliation = await api
    .client()
    .reconciliations.create({ coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG" });
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.equal(reconciliation.status, "not_found");
  assert.deepEqual(
    [
      reconciliation.destination,
      reconciliation.dedicated_account,
      reconciliation.transfer,
      reconciliation.listed,
      reconciliation.returned,
    ],
    [null, null, null, null, null],
  );
  assert.equal(reconciliation.lastResponse?.httpStatus, 200);
  assert.equal(api.requests.length, 1);
  // Sin object (no debería pasar), la clase sale de lo que esperaba el método.
  const { object: _object, ...withoutObject } = RECONCILIATION_NOT_FOUND;
  api.add(200, withoutObject);
  const fallback = await api
    .client()
    .reconciliations.create({ coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG" });
  assert.equal(fallback.constructor, Reconciliation);
});

test("reconciliations.create: un status, un destination o un motivo que el SDK no conoce pasan tal cual", async () => {
  // Son strings abiertos: la API puede sumar valores.
  const api = new MockAPI();
  api.add(200, {
    ...RECONCILIATION_RETURNED_PAYMENT,
    status: "otro_estado",
    destination: "otro_destino",
    returned: { status: "otra_cosa", reason: "otro_motivo", returned_at: null },
    campo_nuevo: { object: "algo_nuevo", x: 1 },
  });
  const reconciliation = await api
    .client()
    .reconciliations.create({ coelsa_id: "Q2W8E4R6T1Y9U3I7O5P0AS" });
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.deepEqual(
    [reconciliation.status, reconciliation.destination, reconciliation.returned?.reason],
    ["otro_estado", "otro_destino", "otro_motivo"],
  );
  assert.equal((reconciliation.campo_nuevo as RayaObject).constructor, RayaObject);
});

const RECONCILIATION_CREATE_INVALID: Array<
  [string, unknown[], typeof TypeError | typeof RangeError, string | RegExp]
> = [
  [
    "sin parámetros",
    [],
    TypeError,
    /^coelsa_id tiene que ser un string con el COELSA ID de la transferencia .*, no undefined\.$/,
  ],
  ["sin coelsa_id", [{}], TypeError, /, no undefined\.$/],
  ["con coelsa_id en null", [{ coelsa_id: null }], TypeError, /, no null\.$/],
  [
    "con un coelsa_id que es un número",
    [{ coelsa_id: 4729 }],
    TypeError,
    "coelsa_id tiene que ser un string con el COELSA ID de la transferencia (22 letras y números, " +
      'como "M8R2T5W1Z4C7F0H3K6N9PQ"), no number.',
  ],
  ["con un coelsa_id que es un bigint", [{ coelsa_id: 4729n }], TypeError, /, no bigint\.$/],
  ["con un coelsa_id que es un array", [{ coelsa_id: ["M8R2"] }], TypeError, /, no un array\.$/],
  [
    "con la Reconciliation entera en coelsa_id",
    [{ coelsa_id: Reconciliation.constructFrom(RECONCILIATION_NOT_FOUND) }],
    TypeError,
    /, no Reconciliation\.$/,
  ],
  [
    "con el COELSA ID suelto, sin el objeto",
    [RECONCILIATION_COELSA_ID],
    TypeError,
    "reconciliations.create recibe un objeto con sus parámetros (coelsa_id).",
  ],
  [
    "con un parámetro que no existe",
    [{ coelsa_id: RECONCILIATION_COELSA_ID, amount: 15000 }],
    TypeError,
    'reconciliations.create no acepta "amount": los parámetros son coelsa_id.',
  ],
  [
    "con el nombre del dashboard (id_coelsa)",
    [{ id_coelsa: RECONCILIATION_COELSA_ID }],
    TypeError,
    'reconciliations.create no acepta "id_coelsa": los parámetros son coelsa_id.',
  ],
  [
    "con la idempotencyKey entre los parámetros",
    [{ coelsa_id: RECONCILIATION_COELSA_ID, idempotencyKey: "k" }],
    TypeError,
    `reconciliations.create no acepta idempotencyKey entre los parámetros: ${RECONCILIATION_IDEMPOTENCY_MESSAGE}`,
  ],
  [
    "con idempotency_key entre los parámetros",
    [{ coelsa_id: RECONCILIATION_COELSA_ID, idempotency_key: "k" }],
    TypeError,
    `reconciliations.create no acepta idempotency_key entre los parámetros: ${RECONCILIATION_IDEMPOTENCY_MESSAGE}`,
  ],
  [
    "con la idempotencyKey en las opciones",
    [{ coelsa_id: RECONCILIATION_COELSA_ID }, { idempotencyKey: "k" }],
    RangeError,
    `reconciliations.create no acepta idempotencyKey en las opciones: ${RECONCILIATION_IDEMPOTENCY_MESSAGE}`,
  ],
  [
    "con idempotency_key en las opciones",
    [{ coelsa_id: RECONCILIATION_COELSA_ID }, { idempotency_key: "k" }],
    TypeError,
    /^options no acepta "idempotency_key" \(¿quisiste decir idempotencyKey\?\)/,
  ],
  [
    "con opciones que no son un objeto",
    [{ coelsa_id: RECONCILIATION_COELSA_ID }, "rápido"],
    TypeError,
    /^options tiene que ser un objeto/,
  ],
  [
    "con un timeout inválido",
    [{ coelsa_id: RECONCILIATION_COELSA_ID }, { timeout: -1 }],
    RangeError,
    "timeout tiene que ser un número de milisegundos mayor que 0.",
  ],
];

for (const [label, args, ErrorType, message] of RECONCILIATION_CREATE_INVALID) {
  test(`reconciliations.create valida antes de mandar: ${label}`, async () => {
    const api = new MockAPI();
    // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
    const untyped = api.client().reconciliations as any;
    const error = await rejection(untyped.create(...args));
    assert.equal(error.constructor, ErrorType);
    if (typeof message === "string") assert.equal(error.message, message);
    else assert.match(error.message, message);
    assert.deepEqual(api.requests, []);
  });
}

test("reconciliations.create: el formato lo valida la API, con el COELSA ID tal como lo pasaste", async () => {
  const api = new MockAPI();
  const reconciliations = api.client().reconciliations;
  // Con espacios y en minúsculas viaja igual: la API los saca y lo pasa a mayúsculas.
  api.add(200, RECONCILIATION_LISTED_PAYMENT);
  const spaced = await reconciliations.create({ coelsa_id: " m8r2 t5w1 z4c7 f0h3 k6n9 pq " });
  assert.equal(api.last.body, '{"coelsa_id":" m8r2 t5w1 z4c7 f0h3 k6n9 pq "}');
  assert.equal(spaced.coelsa_id, RECONCILIATION_COELSA_ID); // vuelve normalizado
  // Lo que no es un COELSA ID: el 400 de la API, con el campo en data.field y su texto.
  for (const [value, json, message] of [
    ["", '""', COELSA_ID_FORMAT_MESSAGE],
    ["M8R2T5W1Z4C7", '"M8R2T5W1Z4C7"', COELSA_ID_FORMAT_MESSAGE],
    ["M8R2T5W1Z4C7F0H3K6N9PÑ", '"M8R2T5W1Z4C7F0H3K6N9P\\u00d1"', COELSA_ID_FORMAT_MESSAGE],
    ["0000123322813466534007", '"0000123322813466534007"', COELSA_ID_DIGITS_MESSAGE],
    ["SBX-7K2M9Q4W1R8T3Y6U5I0P", '"SBX-7K2M9Q4W1R8T3Y6U5I0P"', COELSA_ID_SANDBOX_MESSAGE],
  ] as const) {
    api.addError(400, "PARAMETER_INVALID", message, { field: "coelsa_id" });
    const error = await rejection(reconciliations.create({ coelsa_id: value }));
    assert.ok(error instanceof InvalidRequestError);
    assert.equal(error.code, "PARAMETER_INVALID");
    assert.equal(error.param, "coelsa_id");
    assert.equal(error.message, message);
    assert.equal(error.idempotencyKey, null);
    assert.equal(api.last.body, `{"coelsa_id":${json}}`);
  }
  assert.equal(api.requests.length, 6); // los 4xx no se reintentan
});

test("reconciliations.create reintenta un corte y un 503 corto, siempre sin Idempotency-Key", async () => {
  // Una consulta: reintentarla no cambia nada, como cualquier 503 con un Retry-After de 60 s o menos.
  const api = new MockAPI();
  api.failWith(networkError("ECONNRESET"));
  api.addError(503, "BANK_UNAVAILABLE", BANK_UNAVAILABLE_MESSAGE, null, {
    headers: { "Retry-After": "5" },
  });
  api.add(200, RECONCILIATION_RECEIVED_PAYMENT);
  const reconciliation = await api
    .client()
    .reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID });
  assert.equal(reconciliation.status, "received");
  assert.equal(api.requests.length, 3);
  for (const request of api.requests) {
    assert.equal(request.headers.get("idempotency-key"), null);
    assert.equal(request.body, RECONCILIATION_BODY);
  }
  assert.deepEqual(isolation.sleeps, [0.5, 5]); // el corte, con backoff; el 503, lo que pidió
  assert.equal(reconciliation.lastResponse?.idempotencyKey, null);
  // Sin reintentos, el corte sale como APIConnectionError, sin una clave para reintentar.
  api.failWith(networkError("ECONNRESET"));
  const cut = await rejection(
    api
      .client()
      .reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }, { maxNetworkRetries: 0 }),
  );
  assert.ok(cut instanceof APIConnectionError);
  assert.equal(cut.code, "NETWORK_ERROR");
  assert.equal(cut.idempotencyKey, null);
  assert.doesNotMatch(cut.message, /Idempotency-Key/);
});

test("reconciliations.create: si no pudimos consultarla, APIError con BANK_UNAVAILABLE o TEMPORARILY_UNAVAILABLE", async () => {
  const api = new MockAPI();
  for (let index = 0; index < 3; index += 1) {
    api.addError(503, "BANK_UNAVAILABLE", BANK_UNAVAILABLE_MESSAGE, null, {
      headers: { "Retry-After": "5" },
    });
  }
  let error = await rejection(
    api.client().reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }),
  );
  assert.ok(error instanceof APIError);
  assert.equal(error.code, "BANK_UNAVAILABLE");
  assert.equal(error.httpStatus, 503);
  assert.equal(error.message, BANK_UNAVAILABLE_MESSAGE);
  assert.equal(error.retryAfter, 5);
  assert.equal(error.idempotencyKey, null);
  assert.equal(api.requests.length, 3); // 2 reintentos, como en cualquier 503
  // El presupuesto de la consulta: TEMPORARILY_UNAVAILABLE, también con Retry-After 5.
  api.addError(503, "TEMPORARILY_UNAVAILABLE", TEMPORARILY_UNAVAILABLE_MESSAGE, null, {
    headers: { "Retry-After": "5" },
  });
  error = await rejection(
    api
      .client()
      .reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }, { maxNetworkRetries: 0 }),
  );
  assert.ok(error instanceof APIError);
  assert.equal(error.code, "TEMPORARILY_UNAVAILABLE");
  assert.equal(error.retryAfter, 5);
  assert.equal(api.requests.length, 4);
});

test("reconciliations.create: con una clave de prueba, SANDBOX_NOT_SUPPORTED en la misma URL", async () => {
  const api = new MockAPI();
  api.addError(
    403,
    "SANDBOX_NOT_SUPPORTED",
    "Este endpoint todavía no está disponible en un sandbox.",
  );
  const error = await rejection(
    api.client(SANDBOX_SECRET_KEY).reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }),
  );
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "SANDBOX_NOT_SUPPORTED");
  assert.deepEqual(
    [api.last.method, api.last.url.href, api.last.headers.get("authorization")],
    ["POST", RECONCILIATIONS_URL, `Bearer ${SANDBOX_SECRET_KEY}`],
  );
  assert.equal(api.last.headers.get("idempotency-key"), null);
  assert.equal(api.requests.length, 1); // los 4xx no se reintentan
});

test("reconciliations.create: el tope de consultas (429 con un Retry-After largo) y la API sin habilitar", async () => {
  const api = new MockAPI();
  api.addError(
    429,
    "RATE_LIMITED",
    "Hiciste demasiadas requests. Esperá unos segundos y probá de nuevo.",
    null,
    { headers: { "Retry-After": "600" } },
  );
  api.addError(
    403,
    "API_NOT_ENABLED",
    "La API todavía no está habilitada para tu cuenta. Escribinos a soporte@raya.cash.",
  );
  const reconciliations = api.client().reconciliations;
  let error = await rejection(reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }));
  assert.ok(error instanceof RateLimitError);
  assert.equal(error.retryAfter, 600);
  assert.equal(error.idempotencyKey, null);
  error = await rejection(reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }));
  assert.ok(error instanceof PermissionDeniedError);
  assert.equal(error.code, "API_NOT_ENABLED");
  assert.equal(api.requests.length, 2); // más de 60 s y los 403: el SDK no reintenta
});

test("reconciliations.create: una API sin el endpoint todavía responde 404 y no se reintenta", async () => {
  // El 404 de una ruta que no existe, en JSON o en HTML.
  const api = new MockAPI();
  api.addError(404, "NOT_FOUND", "No encontramos esa ruta. Revisá la URL.");
  api.add(404, null, {
    headers: { "Content-Type": "text/html" },
    text: "<h1>Not Found</h1>",
  });
  const reconciliations = api.client().reconciliations;
  let error = await rejection(reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "NOT_FOUND");
  error = await rejection(reconciliations.create({ coelsa_id: RECONCILIATION_COELSA_ID }));
  assert.ok(error instanceof NotFoundError);
  assert.equal(error.code, "INVALID_RESPONSE");
  assert.equal(error.httpStatus, 404);
  assert.equal(api.requests.length, 2);
});

test("reconciliations.create: las opciones que sí acepta (apiKey, timeout y maxNetworkRetries)", async () => {
  const api = new MockAPI();
  api.add(200, RECONCILIATION_NOT_FOUND);
  await api
    .client()
    .reconciliations.create(
      { coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG" },
      { apiKey: OTHER_KEY, timeout: 5_000, maxNetworkRetries: 0 },
    );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), null);
  assert.deepEqual(isolation.timeouts, [5_000]);
  // undefined y null en las opciones son como no pasarlas.
  api.add(200, RECONCILIATION_NOT_FOUND);
  await api
    .client()
    .reconciliations.create(
      { coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG" },
      { apiKey: undefined, timeout: undefined },
    );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.requests.length, 2);
});

// Los JSON que vuelca identity/tests_e2e.py de la API (con IDN_FIXTURES_DIR definido): las fixtures
// tienen que tener las mismas claves, a todos los niveles. Solo corre si la variable está definida.
const IDN_FIXTURES_DIR = process.env.IDN_FIXTURES_DIR;

function keyDiff(fixture: unknown, dumped: unknown, at: string, out: string[]): void {
  if (fixture === null || dumped === null) return;
  if (typeof fixture !== "object" || typeof dumped !== "object") return;
  const left = Object.keys(fixture).sort();
  const right = Object.keys(dumped).sort();
  if (left.join() !== right.join()) out.push(`${at}: ${left} ≠ ${right}`);
  for (const key of left) {
    if (at === "" && key === "metadata") continue; // las claves de metadata son del integrador
    const a = (fixture as Record<string, unknown>)[key];
    const b = (dumped as Record<string, unknown>)[key];
    keyDiff(a, b, at ? `${at}.${key}` : key, out);
  }
}

if (IDN_FIXTURES_DIR) {
  const pairs: Array<[string, unknown]> = [
    ["verification_pending.json", VERIFICATION_PENDING],
    ["verification_verified.json", VERIFICATION_VERIFIED],
    ["verification_declined.json", VERIFICATION_DECLINED],
    ["verification_biometric.json", VERIFICATION_BIOMETRIC_VERIFIED],
    ["files.json", VERIFICATION_FILES],
    ["event.json", EVENT_VERIFICATION_VERIFIED],
  ];
  assert.ok(readdirSync(IDN_FIXTURES_DIR).length > 0, "IDN_FIXTURES_DIR está vacía");
  for (const [name, fixture] of pairs) {
    test(`las claves de la fixture de Identidad coinciden con ${name} de la API`, () => {
      const dumped = JSON.parse(readFileSync(path.join(IDN_FIXTURES_DIR, name), "utf8"));
      const out: string[] = [];
      keyDiff(fixture, dumped, "", out);
      assert.deepEqual(out, []);
    });
  }
}
