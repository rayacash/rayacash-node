// El estilo global: config.apiKey + Payment.create(…), OAuth.token(…), ConnectOrder.create(…).

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  APIError,
  AuthenticationError,
  Balance,
  ConnectOrder,
  ConnectPayout,
  config,
  DedicatedAccount,
  IdentityVerification,
  IdentityVerificationFiles,
  Invoice,
  ListObject,
  Merchant,
  OAuth,
  OAuthToken,
  Payment,
  PaymentLink,
  Product,
  PspBalance,
  PspCustomer,
  PspCustomerBalance,
  PspTransfer,
  Reconciliation,
  setAppInfo,
  Transfer,
  User,
  Webhook,
  WebhookSignature,
} from "../src/index.ts";
import {
  ACCESS_TOKEN,
  BALANCE,
  CLIENT_ID,
  CLIENT_SECRET,
  DEDICATED_ACCOUNT_ACTIVE,
  DEDICATED_ACCOUNT_CLOSED,
  DEDICATED_ACCOUNT_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE,
  EVENT_DEDICATED_ACCOUNT_CREATED,
  EVENT_INVOICE_ISSUED,
  EVENT_ORDER_SUCCEEDED,
  EVENT_PAYMENT_SUCCEEDED,
  EVENT_PSP_CUSTOMER_ACTIVATED,
  EVENT_VERIFICATION_VERIFIED,
  INVOICE_DNI,
  INVOICE_ID,
  INVOICE_ISSUED,
  INVOICE_LIST,
  INVOICE_PENDING,
  linkPaymentPage,
  MERCHANT_ACTIVE,
  MERCHANT_ID,
  MERCHANT_INACTIVE,
  MERCHANT_LIST,
  MERCHANT_TAX_ID,
  MERCHANT_UPDATED,
  OAUTH_CODE,
  OAUTH_TOKEN,
  ORDER_ID,
  ORDER_ITEMS,
  ORDER_PENDING,
  ORDER_REFUNDED,
  ORDER_SUCCEEDED,
  PAYMENT_ID,
  PAYMENT_LINK,
  PAYMENT_LINK_CHECKOUT_URL,
  PAYMENT_LINK_ID,
  PAYMENT_LINK_INACTIVE,
  PAYMENT_LINK_ORDER,
  PAYMENT_OPEN_PENDING,
  PAYMENT_PENDING,
  PAYMENT_REFUNDED,
  PAYMENT_SUCCEEDED,
  PAYMENT_WITH_MERCHANT,
  PAYOUT_COMPLETED,
  PAYOUT_DESTINATION,
  PAYOUT_ID,
  PAYOUT_LIST,
  PAYOUT_PENDING,
  PRODUCT,
  PRODUCT_ARCHIVED,
  PRODUCT_ID,
  PSP_BALANCE,
  PSP_CUSTOMER_ACTIVE,
  PSP_CUSTOMER_BALANCE,
  PSP_CUSTOMER_BLOCKED,
  PSP_CUSTOMER_CLOSED,
  PSP_CUSTOMER_ID,
  PSP_CUSTOMER_LIST,
  PSP_CUSTOMER_PENDING,
  PSP_CUSTOMER_WITH_BALANCE,
  PSP_DESTINATION,
  PSP_INBOUND_ID,
  PSP_TAX_ID,
  PSP_TRANSFER_INBOUND,
  PSP_TRANSFER_LIST,
  PSP_TRANSFER_OUTBOUND_PENDING,
  paymentLinkPage,
  productPage,
  RECONCILIATION_COELSA_ID,
  RECONCILIATION_LISTED_PAYMENT,
  RECONCILIATION_NOT_FOUND,
  REDIRECT_URI,
  SANDBOX_ORDER_ID,
  SANDBOX_ORDER_SUCCEEDED,
  SANDBOX_PAYMENT_FAILED,
  SANDBOX_PAYMENT_ID,
  SANDBOX_PAYMENT_SUCCEEDED,
  SANDBOX_SECRET_KEY,
  TRANSFER_INBOUND,
  TRANSFER_LIST,
  TRANSFER_OUTBOUND_PENDING,
  USER,
  USER_ID,
  VERIFICATION_CANCELED,
  VERIFICATION_FILES,
  VERIFICATION_ID,
  VERIFICATION_LIST,
  VERIFICATION_PENDING,
  VERIFICATION_VERIFIED,
  WEBHOOK_SECRET,
} from "./fixtures.ts";
import { isolate, MockAPI, OTHER_KEY, rejection, TEST_KEY, thrown } from "./helpers.ts";

const state = isolate();

function globalAPI(): MockAPI {
  const api = new MockAPI();
  config.apiKey = TEST_KEY;
  config.fetch = api.fetch;
  return api;
}

test("cada endpoint", async () => {
  const api = globalAPI();
  api.add(200, BALANCE);
  assert.equal((await Balance.retrieve()).constructor, Balance);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);

  api.add(201, TRANSFER_OUTBOUND_PENDING);
  const transfer = await Transfer.create(
    { amount: 25000, destination: "proveedor.ejemplo" },
    { idempotencyKey: "k" },
  );
  assert.equal(transfer.constructor, Transfer);
  assert.equal(api.last.headers.get("idempotency-key"), "k");

  api.add(200, TRANSFER_INBOUND);
  assert.equal((await Transfer.retrieve(TRANSFER_INBOUND.id)).direction, "inbound");

  api.add(200, TRANSFER_LIST);
  const page = await Transfer.list({ direction: "inbound", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.equal(api.last.url.searchParams.get("limit"), "2");

  api.add(201, PAYMENT_PENDING);
  const payment = await Payment.create({ amount: 15000, metadata: { cliente_id: "8812" } });
  assert.equal(payment.constructor, Payment);
  assert.deepEqual(api.lastJson(), { amount: 15000, metadata: { cliente_id: "8812" } });

  api.add(200, PAYMENT_SUCCEEDED);
  assert.equal((await Payment.retrieve(PAYMENT_ID)).status, "succeeded");

  api.add(200, PAYMENT_REFUNDED);
  assert.equal((await Payment.refund(PAYMENT_ID, { idempotencyKey: "r-1" })).status, "refunded");
  assert.equal(api.last.url.pathname, `/v1/payments/${PAYMENT_ID}/refund`);
  assert.equal(api.last.headers.get("idempotency-key"), "r-1");
});

test("Payment.create sin amount: un pago de monto abierto", async () => {
  const api = globalAPI();
  api.add(201, PAYMENT_OPEN_PENDING);
  const payment = await Payment.create({}, { idempotencyKey: "donacion-731-pago" });
  assert.equal(api.last.body, "{}");
  assert.equal(api.last.headers.get("idempotency-key"), "donacion-731-pago");
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.amount, null);
  api.add(201, PAYMENT_OPEN_PENDING);
  await Payment.create({ amount: null, external_reference: "donacion-731" });
  assert.deepEqual(api.lastJson(), { external_reference: "donacion-731" });
});

test("payment.refund() desde la instancia", async () => {
  const api = globalAPI();
  api.add(200, PAYMENT_SUCCEEDED);
  const payment = await Payment.retrieve(PAYMENT_ID);
  api.add(200, PAYMENT_REFUNDED);
  const refunded = await payment.refund();
  assert.equal(refunded.status, "refunded");
  assert.equal(payment.status, "succeeded"); // devuelve un pago nuevo, no muta el original
  assert.equal(api.last.url.pathname, `/v1/payments/${PAYMENT_ID}/refund`);
});

test("payment.refund() usa el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(200, PAYMENT_SUCCEEDED);
  const payment = await client.payments.retrieve(PAYMENT_ID);
  otherApi.add(200, PAYMENT_REFUNDED);
  await payment.refund();
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.deepEqual(globalApi.requests, []);
});

test("los eventos de Webhook.constructEvent usan el estilo global", async () => {
  const api = globalAPI();
  const body = JSON.stringify(EVENT_PAYMENT_SUCCEEDED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const payment = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(payment instanceof Payment);
  api.add(200, PAYMENT_REFUNDED);
  await payment.refund({ idempotencyKey: "r-2" });
  assert.equal(api.last.headers.get("idempotency-key"), "r-2");
});

test("el reembolso necesita un id", async () => {
  const payment = Payment.constructFrom({ object: "payment" });
  const error = await rejection(payment.refund());
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /no tiene id/);
});

test("la clave de la variable de entorno, y los cambios entre llamadas", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, BALANCE);
  await Balance.retrieve();
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);

  config.apiKey = TEST_KEY; // gana sobre la variable de entorno
  api.add(200, BALANCE);
  await Balance.retrieve();
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
});

test("sin clave", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  const error = await rejection(Balance.retrieve());
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.deepEqual(api.requests, []);
});

test("la configuración global", async () => {
  const api = globalAPI();
  config.apiBase = "http://localhost:8000/";
  config.timeout = 12_000;
  config.maxNetworkRetries = 0;
  setAppInfo("mi-plugin", { version: "2.0.0", url: "https://plugin.example" });
  api.addError(500, "INTERNAL_ERROR");
  assert.ok((await rejection(Balance.retrieve())) instanceof APIError);
  assert.equal(api.last.url.href, "http://localhost:8000/v1/balance");
  assert.deepEqual(state.timeouts, [12_000]);
  assert.ok(
    api.last.headers.get("user-agent")?.endsWith(" mi-plugin/2.0.0 (https://plugin.example)"),
  );
  assert.equal(api.requests.length, 1);
  assert.deepEqual(state.sleeps, []);

  setAppInfo("solo");
  assert.deepEqual(config.appInfo, { name: "solo" });
  config.apiBase = "http://inseguro.example";
  const error = await rejection(Balance.retrieve());
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /apiBase/);
});

test("config está sellado y setAppInfo valida", () => {
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = config as any;
  assert.ok(thrown(() => (untyped.apikey = TEST_KEY)) instanceof TypeError);
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  assert.ok(thrown(() => setAppInfo("x", "1.0" as any)) instanceof TypeError);
  assert.ok(thrown(() => setAppInfo("")) instanceof RangeError);
});

test("cambiar el fetch global entre llamadas", async () => {
  const api = new MockAPI();
  config.apiKey = TEST_KEY;
  config.fetch = api.fetch;
  api.add(200, BALANCE);
  await Balance.retrieve();

  const other = new MockAPI();
  config.fetch = other.fetch;
  other.add(200, BALANCE);
  await Balance.retrieve();
  assert.equal(api.requests.length, 1);
  assert.equal(other.requests.length, 1);
});

test("los valores inválidos de config fallan en la request", async () => {
  config.apiKey = TEST_KEY;
  config.fetch = new MockAPI().fetch;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = config as any;
  untyped.timeout = "60";
  assert.ok((await rejection(Balance.retrieve())) instanceof TypeError);
  untyped.timeout = 65_000;
  untyped.maxNetworkRetries = -1;
  assert.ok((await rejection(Balance.retrieve())) instanceof RangeError);
  untyped.maxNetworkRetries = 2;
  untyped.fetch = "fetch";
  assert.ok((await rejection(Balance.retrieve())) instanceof TypeError);
  untyped.fetch = null;
  untyped.appInfo = { name: "x", otra: "y" };
  assert.ok((await rejection(Balance.retrieve())) instanceof RangeError);
});

// --- Raya Connect -----------------------------------------------------------------------------

const TOKEN_PARAMS = {
  client_id: CLIENT_ID,
  client_secret: CLIENT_SECRET,
  code: OAUTH_CODE,
  redirect_uri: REDIRECT_URI,
};

test("los endpoints de apps y cuentas conectadas", async () => {
  const api = globalAPI();
  api.add(200, OAUTH_TOKEN);
  const token = await OAuth.token(TOKEN_PARAMS);
  assert.equal(token.constructor, OAuthToken);
  assert.equal(api.last.headers.get("authorization"), null); // la app se identifica en el body
  assert.deepEqual(api.lastJson(), { ...TOKEN_PARAMS, grant_type: "authorization_code" });

  config.apiKey = token.access_token; // el access_token vale como clave
  api.add(200, USER);
  const user = await User.retrieve(token.user_id);
  assert.equal(user.constructor, User);
  assert.equal(api.last.url.pathname, `/v1/users/${USER_ID}`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${ACCESS_TOKEN}`);

  api.add(201, ORDER_PENDING);
  const order = await ConnectOrder.create({ items: ORDER_ITEMS, fee: 500 });
  assert.equal(order.constructor, ConnectOrder);
  assert.deepEqual(api.lastJson(), { items: ORDER_ITEMS, fee: 500 });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${ACCESS_TOKEN}`);

  api.add(200, ORDER_SUCCEEDED);
  assert.equal((await ConnectOrder.retrieve(ORDER_ID)).status, "succeeded");

  api.add(200, ORDER_REFUNDED);
  const refunded = await ConnectOrder.refund(ORDER_ID, { idempotencyKey: "r-1" });
  assert.equal(refunded.status, "refunded");
  assert.equal(api.last.url.pathname, `/v1/connect/orders/${ORDER_ID}/refund`);
  assert.equal(api.last.headers.get("idempotency-key"), "r-1");
});

test("OAuth.token no necesita clave", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  api.add(200, OAUTH_TOKEN);
  const token = await OAuth.token(TOKEN_PARAMS);
  assert.equal(token.user_id, USER_ID);
  assert.equal(api.last.headers.get("authorization"), null);
  assert.equal(api.last.headers.get("idempotency-key"), null); // el code se canjea una sola vez
});

test("order.refund() desde la instancia usa el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(ACCESS_TOKEN);
  otherApi.add(200, ORDER_SUCCEEDED);
  const order = await client.connect.orders.retrieve(ORDER_ID);
  otherApi.add(200, ORDER_REFUNDED);
  const refunded = await order.refund();
  assert.equal(refunded.status, "refunded");
  assert.equal(order.status, "succeeded"); // devuelve un pago nuevo, no muta el original
  assert.equal(otherApi.last.url.pathname, `/v1/connect/orders/${ORDER_ID}/refund`);
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${ACCESS_TOKEN}`);
  assert.deepEqual(globalApi.requests, []);
});

test("los eventos connect.order.* de Webhook.constructEvent usan el estilo global", async () => {
  const api = globalAPI();
  const body = JSON.stringify(EVENT_ORDER_SUCCEEDED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const order = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(order instanceof ConnectOrder);
  api.add(200, ORDER_REFUNDED);
  await order.refund({ idempotencyKey: "r-2" });
  assert.equal(api.last.url.pathname, `/v1/connect/orders/${ORDER_ID}/refund`);
  assert.equal(api.last.headers.get("idempotency-key"), "r-2");
});

test("el reembolso de un pago de Connect necesita un id", async () => {
  const order = ConnectOrder.constructFrom({ object: "connect.order" });
  const error = await rejection(order.refund());
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /no tiene id/);
});

test("los payouts de Connect: create, retrieve y list, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, PAYOUT_PENDING);
  const payout = await ConnectPayout.create(
    { amount: 60000, destination: PAYOUT_DESTINATION },
    { idempotencyKey: "payout-1" },
  );
  assert.equal(payout.constructor, ConnectPayout);
  assert.equal(api.last.url.pathname, "/v1/connect/payouts");
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "payout-1");
  assert.deepEqual(api.lastJson(), { amount: 60000, destination: PAYOUT_DESTINATION });

  api.add(200, PAYOUT_COMPLETED);
  assert.equal((await ConnectPayout.retrieve(PAYOUT_ID)).status, "completed");
  assert.equal(api.last.url.pathname, `/v1/connect/payouts/${PAYOUT_ID}`);

  api.add(200, PAYOUT_LIST);
  const page = await ConnectPayout.list({ status: "completed", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.equal(api.last.url.pathname, "/v1/connect/payouts");
  assert.equal(api.last.url.searchParams.get("status"), "completed");
  assert.equal(api.last.url.searchParams.get("limit"), "2");
});

test("ConnectPayout.create exige la idempotencyKey", async () => {
  const api = globalAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = ConnectPayout as any;
  const error = await rejection(untyped.create({ amount: 1, destination: "x" }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /connect\.payouts\.create necesita idempotencyKey/);
  assert.deepEqual(api.requests, []);
});

// --- Identidad --------------------------------------------------------------------------------

test("Identidad: create, retrieve, list, cancel y files, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, VERIFICATION_PENDING);
  const verification = await IdentityVerification.create(
    { type: "document", metadata: { plan: "pro" } },
    { idempotencyKey: "alta-1" },
  );
  assert.equal(verification.constructor, IdentityVerification);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["POST", "/v1/identity/verifications"],
  );
  assert.deepEqual(api.lastJson(), { type: "document", metadata: { plan: "pro" } });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-1");

  api.add(201, VERIFICATION_PENDING);
  await IdentityVerification.create({ type: "document" });
  assert.ok(api.last.headers.get("idempotency-key")); // sin clave propia, el SDK genera una

  api.add(200, VERIFICATION_VERIFIED);
  assert.equal((await IdentityVerification.retrieve(VERIFICATION_ID)).status, "verified");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["GET", `/v1/identity/verifications/${VERIFICATION_ID}`],
  );

  api.add(200, VERIFICATION_LIST);
  const page = await IdentityVerification.list({ status: "verified", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.ok(page.data.every((item) => item instanceof IdentityVerification));
  assert.equal(api.last.url.pathname, "/v1/identity/verifications");
  assert.equal(api.last.url.searchParams.get("status"), "verified");
  assert.equal(api.last.url.searchParams.get("limit"), "2");

  api.add(200, VERIFICATION_CANCELED);
  const canceled = await IdentityVerification.cancel(VERIFICATION_ID, { idempotencyKey: "c-1" });
  assert.equal(canceled.status, "canceled");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["POST", `/v1/identity/verifications/${VERIFICATION_ID}/cancel`],
  );
  assert.equal(api.last.body, undefined);
  assert.equal(api.last.headers.get("idempotency-key"), "c-1");

  api.add(200, VERIFICATION_FILES);
  const files = await IdentityVerification.files(VERIFICATION_ID);
  assert.equal(files.constructor, IdentityVerificationFiles);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["GET", `/v1/identity/verifications/${VERIFICATION_ID}/files`],
  );
  assert.equal(api.requests.length, 6);
});

test("verification.cancel() desde la instancia devuelve una verificación nueva", async () => {
  const api = globalAPI();
  api.add(200, VERIFICATION_PENDING);
  const verification = await IdentityVerification.retrieve(VERIFICATION_ID);
  api.add(200, VERIFICATION_CANCELED);
  const canceled = await verification.cancel();
  assert.equal(canceled.status, "canceled");
  assert.equal(verification.status, "pending"); // no muta la original
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["POST", `/v1/identity/verifications/${VERIFICATION_ID}/cancel`],
  );
  assert.ok(api.last.headers.get("idempotency-key")); // generada para esta llamada
});

test("verification.cancel() usa el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(200, VERIFICATION_PENDING);
  const verification = await client.identity.verifications.retrieve(VERIFICATION_ID);
  otherApi.add(200, VERIFICATION_CANCELED);
  await verification.cancel({ idempotencyKey: "c-1" });
  assert.equal(otherApi.last.url.pathname, `/v1/identity/verifications/${VERIFICATION_ID}/cancel`);
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(otherApi.last.headers.get("idempotency-key"), "c-1");
  assert.deepEqual(globalApi.requests, []);
});

test("los eventos identity.verification.* de Webhook.constructEvent usan el estilo global", async () => {
  const api = globalAPI();
  const body = JSON.stringify(EVENT_VERIFICATION_VERIFIED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const verification = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(verification instanceof IdentityVerification);
  assert.equal(verification.person, null);
  api.add(200, VERIFICATION_CANCELED);
  await verification.cancel({ idempotencyKey: "c-2" });
  assert.equal(api.last.url.pathname, `/v1/identity/verifications/${VERIFICATION_ID}/cancel`);
  assert.equal(api.last.headers.get("idempotency-key"), "c-2");
});

test("con client.constructEvent, verification.cancel() usa la clave de ese cliente", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const body = JSON.stringify(EVENT_VERIFICATION_VERIFIED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = otherApi.client(OTHER_KEY).constructEvent(body, header, WEBHOOK_SECRET);
  const verification = event.data.object;
  assert.ok(verification instanceof IdentityVerification);
  otherApi.add(200, VERIFICATION_CANCELED);
  await verification.cancel();
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.deepEqual(globalApi.requests, []);
});

test("la cancelación de una verificación necesita un id", async () => {
  const api = globalAPI();
  const verification = IdentityVerification.constructFrom({ object: "identity.verification" });
  const error = await rejection(verification.cancel());
  assert.ok(error instanceof RangeError);
  assert.equal(error.message, "Esta IdentityVerification no tiene id: no se puede cancelar.");
  assert.deepEqual(api.requests, []);
});

test("IdentityVerification lee RAYA_SECRET_KEY y, sin clave, falla sin mandar nada", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  const error = await rejection(IdentityVerification.retrieve(VERIFICATION_ID));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.deepEqual(api.requests, []);
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, VERIFICATION_PENDING);
  await IdentityVerification.retrieve(VERIFICATION_ID);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

// --- Raya PSP ---------------------------------------------------------------------------------

test("Raya PSP: PspCustomer.create, retrieve, list y retrieveBalance, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, PSP_CUSTOMER_ACTIVE);
  const customer = await PspCustomer.create(
    { identity_verification: VERIFICATION_ID, metadata: { plan: "pro" } },
    { idempotencyKey: "alta-1" },
  );
  assert.equal(customer.constructor, PspCustomer);
  // Con Raya Identity alcanza con la verificación: el CUIL y el nombre los pone la API.
  assert.equal(customer.tax_id, PSP_TAX_ID);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/psp/customers"]);
  assert.deepEqual(api.lastJson(), {
    identity_verification: VERIFICATION_ID,
    metadata: { plan: "pro" },
  });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-1");

  api.add(200, PSP_CUSTOMER_WITH_BALANCE);
  assert.equal((await PspCustomer.retrieve(PSP_CUSTOMER_ID)).balance, 23649.5);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["GET", `/v1/psp/customers/${PSP_CUSTOMER_ID}`],
  );

  api.add(200, PSP_CUSTOMER_LIST);
  const page = await PspCustomer.list({ status: "active", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.ok(page.data.every((item) => item instanceof PspCustomer));
  assert.equal(api.last.url.search, "?status=active&limit=2");

  api.add(200, PSP_CUSTOMER_BALANCE);
  const balance = await PspCustomer.retrieveBalance(PSP_CUSTOMER_ID);
  assert.equal(balance.constructor, PspCustomerBalance);
  assert.equal(api.last.url.pathname, `/v1/psp/customers/${PSP_CUSTOMER_ID}/balance`);
  assert.equal(api.requests.length, 4);
});

test("Raya PSP: PspCustomer.block, unblock, close y recreate por id, sin body", async () => {
  const api = globalAPI();
  const responses = {
    block: PSP_CUSTOMER_BLOCKED,
    unblock: PSP_CUSTOMER_WITH_BALANCE,
    close: PSP_CUSTOMER_CLOSED,
    recreate: PSP_CUSTOMER_PENDING,
  };
  for (const [action, response] of Object.entries(responses)) {
    api.add(action === "recreate" ? 202 : 200, response);
  }
  const blocked = await PspCustomer.block(PSP_CUSTOMER_ID, { idempotencyKey: "b-1" });
  assert.equal(blocked.status, "blocked");
  assert.equal(api.last.headers.get("idempotency-key"), "b-1");
  assert.equal((await PspCustomer.unblock(PSP_CUSTOMER_ID)).status, "active");
  assert.equal((await PspCustomer.close(PSP_CUSTOMER_ID)).status, "closed");
  const recreated = await PspCustomer.recreate(PSP_CUSTOMER_ID);
  assert.equal(recreated.status, "pending");
  assert.equal(recreated.lastResponse?.httpStatus, 202);
  assert.deepEqual(
    api.requests.map((request) => [request.method, request.url.pathname, request.body]),
    Object.keys(responses).map((action) => [
      "POST",
      `/v1/psp/customers/${PSP_CUSTOMER_ID}/${action}`,
      undefined,
    ]),
  );
  for (const request of api.requests) {
    assert.equal(request.headers.get("authorization"), `Bearer ${TEST_KEY}`);
    assert.ok(request.headers.get("idempotency-key")); // la tuya o una generada por llamada
  }
});

test("Raya PSP: PspTransfer.create, retrieve y list, y PspBalance.retrieve", async () => {
  const api = globalAPI();
  api.add(201, PSP_TRANSFER_OUTBOUND_PENDING);
  const transfer = await PspTransfer.create(
    { customer: PSP_CUSTOMER_ID, amount: "18350.50", destination: PSP_DESTINATION },
    { idempotencyKey: "t-1" },
  );
  assert.equal(transfer.constructor, PspTransfer);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/psp/transfers"]);
  assert.equal(
    api.last.body,
    `{"customer":"${PSP_CUSTOMER_ID}","amount":18350.5,"destination":"${PSP_DESTINATION}"}`,
  );
  assert.equal(api.last.headers.get("idempotency-key"), "t-1");

  api.add(200, PSP_TRANSFER_INBOUND);
  assert.equal((await PspTransfer.retrieve(PSP_INBOUND_ID)).direction, "inbound");
  assert.equal(api.last.url.pathname, `/v1/psp/transfers/${PSP_INBOUND_ID}`);

  api.add(200, PSP_TRANSFER_LIST);
  const page = await PspTransfer.list({ customer: PSP_CUSTOMER_ID, direction: "inbound" });
  assert.equal(page.constructor, ListObject);
  assert.equal(api.last.url.search, `?customer=${PSP_CUSTOMER_ID}&direction=inbound`);

  api.add(200, PSP_BALANCE);
  const balance = await PspBalance.retrieve();
  assert.equal(balance.constructor, PspBalance);
  assert.equal(balance.customers_balance, 512875.25);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["GET", "/v1/psp/balance"]);
  assert.equal(api.requests.length, 4);
});

test("PspTransfer.create exige la idempotencyKey y, sin clave, no manda nada", async () => {
  const api = globalAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = PspTransfer as any;
  let error = await rejection(
    untyped.create({ customer: PSP_CUSTOMER_ID, amount: 1, destination: "x" }),
  );
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^psp\.transfers\.create necesita idempotencyKey/);
  config.apiKey = null;
  error = await rejection(PspBalance.retrieve());
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.deepEqual(api.requests, []);
});

for (const [action, response] of [
  ["block", PSP_CUSTOMER_BLOCKED],
  ["unblock", PSP_CUSTOMER_WITH_BALANCE],
  ["close", PSP_CUSTOMER_CLOSED],
  ["recreate", PSP_CUSTOMER_ACTIVE],
] as const) {
  test(`customer.${action}() desde la instancia devuelve un cliente nuevo`, async () => {
    const api = globalAPI();
    api.add(200, PSP_CUSTOMER_WITH_BALANCE);
    const customer = await PspCustomer.retrieve(PSP_CUSTOMER_ID);
    api.add(200, response);
    const updated = await customer[action]();
    assert.equal(updated.constructor, PspCustomer);
    assert.equal(updated.status, response.status);
    assert.equal(customer.status, "active"); // no muta el original
    assert.deepEqual(
      [api.last.method, api.last.url.pathname, api.last.body],
      ["POST", `/v1/psp/customers/${PSP_CUSTOMER_ID}/${action}`, undefined],
    );
    assert.ok(api.last.headers.get("idempotency-key")); // generada para esta llamada
  });
}

test("customer.close() usa el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(200, PSP_CUSTOMER_WITH_BALANCE);
  const customer = await client.psp.customers.retrieve(PSP_CUSTOMER_ID);
  otherApi.add(200, PSP_CUSTOMER_CLOSED);
  await customer.close({ idempotencyKey: "baja-1" });
  assert.equal(otherApi.last.url.pathname, `/v1/psp/customers/${PSP_CUSTOMER_ID}/close`);
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(otherApi.last.headers.get("idempotency-key"), "baja-1");
  assert.deepEqual(globalApi.requests, []);
});

test("los eventos psp.customer.* de Webhook.constructEvent usan el estilo global", async () => {
  const api = globalAPI();
  const body = JSON.stringify(EVENT_PSP_CUSTOMER_ACTIVATED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const customer = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(customer instanceof PspCustomer);
  api.add(200, PSP_CUSTOMER_BLOCKED);
  await customer.block({ idempotencyKey: "b-2" });
  assert.equal(api.last.url.pathname, `/v1/psp/customers/${PSP_CUSTOMER_ID}/block`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "b-2");
});

test("con client.constructEvent, customer.recreate() usa la clave de ese cliente", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const body = JSON.stringify(EVENT_PSP_CUSTOMER_ACTIVATED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = otherApi.client(OTHER_KEY).constructEvent(body, header, WEBHOOK_SECRET);
  const customer = event.data.object;
  assert.ok(customer instanceof PspCustomer);
  otherApi.add(202, PSP_CUSTOMER_PENDING);
  await customer.recreate();
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.deepEqual(globalApi.requests, []);
});

for (const [action, verb] of [
  ["block", "bloquear"],
  ["unblock", "desbloquear"],
  ["close", "dar de baja"],
  ["recreate", "recrear"],
] as const) {
  test(`customer.${action}() necesita un id`, async () => {
    const api = globalAPI();
    const customer = PspCustomer.constructFrom({ object: "psp.customer" });
    const error = await rejection(customer[action]());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, `Este PspCustomer no tiene id: no se puede ${verb}.`);
    assert.deepEqual(api.requests, []);
  });
}

// --- Facturador -------------------------------------------------------------------------------

test("Facturador: Invoice.create, retrieve y list, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(202, INVOICE_PENDING);
  const invoice = await Invoice.create(
    { dni: INVOICE_DNI, amount: "15000.00", metadata: { pedido_id: "1042" } },
    { idempotencyKey: "factura-1" },
  );
  assert.equal(invoice.constructor, Invoice);
  assert.equal(invoice.status, "pending");
  assert.equal(invoice.lastResponse?.httpStatus, 202);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/invoices"]);
  assert.equal(
    api.last.body,
    `{"dni":"${INVOICE_DNI}","amount":15000,"metadata":{"pedido_id":"1042"}}`,
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "factura-1");

  api.add(200, INVOICE_ISSUED);
  const issued = await Invoice.retrieve(INVOICE_ID);
  assert.equal(issued.cae, INVOICE_ISSUED.cae);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.headers.get("idempotency-key")],
    ["GET", `/v1/invoices/${INVOICE_ID}`, null],
  );

  api.add(200, INVOICE_LIST);
  const page = await Invoice.list({ status: "issued", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.ok(page.data.every((item) => item instanceof Invoice));
  assert.equal(api.last.url.search, "?status=issued&limit=2");
  assert.equal(api.requests.length, 3);
});

test("Invoice.create exige la idempotencyKey y, sin clave, no manda nada", async () => {
  const api = globalAPI();
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = Invoice as any;
  let error = await rejection(untyped.create({ dni: INVOICE_DNI, amount: 15000 }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^invoices\.create necesita idempotencyKey/);
  config.apiKey = null;
  error = await rejection(Invoice.retrieve(INVOICE_ID));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  error = await rejection(
    Invoice.create({ dni: INVOICE_DNI, amount: 15000 }, { idempotencyKey: "factura-2" }),
  );
  assert.ok(error instanceof AuthenticationError);
  assert.deepEqual(api.requests, []);
});

test("Invoice lee RAYA_SECRET_KEY y la apiKey de la llamada pisa la global", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, INVOICE_ISSUED);
  await Invoice.retrieve(INVOICE_ID);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  config.apiKey = TEST_KEY;
  api.add(200, INVOICE_LIST);
  await Invoice.list({}, { apiKey: OTHER_KEY });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
});

test("los eventos invoice.* de Webhook.constructEvent traen la Invoice", () => {
  globalAPI();
  const body = JSON.stringify(EVENT_INVOICE_ISSUED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const invoice = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(invoice instanceof Invoice);
  assert.equal(invoice.status, "issued");
  assert.equal(invoice.cae, INVOICE_ISSUED.cae);
  assert.equal(invoice.lastResponse, null);
});

// --- Merchants --------------------------------------------------------------------------------

test("Merchants: Merchant.create, retrieve, list, update, deactivate y reactivate, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, MERCHANT_ACTIVE);
  const merchant = await Merchant.create(
    { name: "Panadería Ejemplo", descriptor: "PANADERIA EJEMPLO", tax_id: MERCHANT_TAX_ID },
    { idempotencyKey: "alta-1" },
  );
  assert.equal(merchant.constructor, Merchant);
  assert.equal(merchant.lastResponse?.httpStatus, 201);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/payments/merchants"]);
  assert.equal(
    api.last.body,
    `{"name":"Panader\\u00eda Ejemplo","descriptor":"PANADERIA EJEMPLO","tax_id":"${MERCHANT_TAX_ID}"}`,
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-1");

  api.add(200, MERCHANT_ACTIVE);
  assert.equal((await Merchant.retrieve(MERCHANT_ID)).descriptor, "PANADERIA EJEMPLO");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.headers.get("idempotency-key")],
    ["GET", `/v1/payments/merchants/${MERCHANT_ID}`, null],
  );

  api.add(200, MERCHANT_LIST);
  const page = await Merchant.list({ status: "active", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.ok(page.data.every((item) => item instanceof Merchant));
  assert.equal(api.last.url.search, "?status=active&limit=2");

  api.add(200, MERCHANT_UPDATED);
  const updated = await Merchant.update(
    MERCHANT_ID,
    { descriptor: "PANADERIA EJEMPLO CENTRO" },
    { idempotencyKey: "cambio-1" },
  );
  assert.equal(updated.descriptor, "PANADERIA EJEMPLO CENTRO");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/payments/merchants/${MERCHANT_ID}`, '{"descriptor":"PANADERIA EJEMPLO CENTRO"}'],
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cambio-1");

  api.add(200, MERCHANT_INACTIVE);
  api.add(200, MERCHANT_ACTIVE);
  assert.equal((await Merchant.deactivate(MERCHANT_ID)).status, "inactive");
  assert.equal(
    (await Merchant.reactivate(MERCHANT_ID, { idempotencyKey: "alta-2" })).status,
    "active",
  );
  assert.deepEqual(
    api.requests.slice(-2).map((request) => [request.method, request.url.pathname, request.body]),
    [
      ["POST", `/v1/payments/merchants/${MERCHANT_ID}/deactivate`, undefined],
      ["POST", `/v1/payments/merchants/${MERCHANT_ID}/reactivate`, undefined],
    ],
  );
  assert.ok(api.requests[4]?.headers.get("idempotency-key")); // generada para esa llamada
  assert.equal(api.last.headers.get("idempotency-key"), "alta-2");
  assert.equal(api.requests.length, 6);
});

test("Payment.create con merchant: el estilo global también cobra a su nombre", async () => {
  const api = globalAPI();
  api.add(201, PAYMENT_WITH_MERCHANT);
  const payment = await Payment.create({ amount: 15000, merchant: MERCHANT_ID });
  assert.equal(payment.merchant, MERCHANT_ID);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/payments"]);
  assert.equal(api.last.body, `{"amount":15000,"merchant":"${MERCHANT_ID}"}`);
});

for (const [action, before, after] of [
  ["deactivate", MERCHANT_ACTIVE, MERCHANT_INACTIVE],
  ["reactivate", MERCHANT_INACTIVE, MERCHANT_ACTIVE],
] as const) {
  test(`merchant.${action}() desde la instancia devuelve un merchant nuevo`, async () => {
    const api = globalAPI();
    api.add(200, before);
    const merchant = await Merchant.retrieve(MERCHANT_ID);
    api.add(200, after);
    const changed = await merchant[action]();
    assert.equal(changed.constructor, Merchant);
    assert.equal(changed.status, after.status);
    assert.equal(merchant.status, before.status); // no muta el original
    assert.deepEqual(
      [api.last.method, api.last.url.pathname, api.last.body],
      ["POST", `/v1/payments/merchants/${MERCHANT_ID}/${action}`, undefined],
    );
    assert.ok(api.last.headers.get("idempotency-key")); // generada para esta llamada
  });
}

test("merchant.update() desde la instancia: el body en el orden de la API y tu clave", async () => {
  const api = globalAPI();
  api.add(200, MERCHANT_ACTIVE);
  const merchant = await Merchant.retrieve(MERCHANT_ID);
  api.add(200, MERCHANT_UPDATED);
  const updated = await merchant.update(
    { descriptor: "PANADERIA EJEMPLO CENTRO", name: "Panadería Ejemplo Centro" },
    { idempotencyKey: "cambio-2" },
  );
  assert.equal(updated.descriptor, "PANADERIA EJEMPLO CENTRO");
  assert.equal(merchant.descriptor, "PANADERIA EJEMPLO"); // no muta el original
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["POST", `/v1/payments/merchants/${MERCHANT_ID}`],
  );
  assert.equal(
    api.last.body,
    '{"name":"Panader\\u00eda Ejemplo Centro","descriptor":"PANADERIA EJEMPLO CENTRO"}',
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cambio-2");
});

test("merchant.deactivate() y merchant.update() usan el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(200, MERCHANT_ACTIVE);
  const merchant = await client.payments.merchants.retrieve(MERCHANT_ID);
  otherApi.add(200, MERCHANT_INACTIVE);
  otherApi.add(200, MERCHANT_UPDATED);
  await merchant.deactivate({ idempotencyKey: "baja-1" });
  assert.equal(otherApi.last.url.pathname, `/v1/payments/merchants/${MERCHANT_ID}/deactivate`);
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(otherApi.last.headers.get("idempotency-key"), "baja-1");
  await merchant.update({ name: "Panadería Ejemplo Centro" });
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.deepEqual(globalApi.requests, []);
});

for (const [action, verb] of [
  ["update", "actualizar"],
  ["deactivate", "desactivar"],
  ["reactivate", "reactivar"],
] as const) {
  test(`merchant.${action}() necesita un id`, async () => {
    const api = globalAPI();
    const merchant = Merchant.constructFrom({ object: "merchant" });
    const call = action === "update" ? merchant.update({ name: "Otro" }) : merchant[action]();
    const error = await rejection(call);
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, `Este Merchant no tiene id: no se puede ${verb}.`);
    assert.deepEqual(api.requests, []);
  });
}

test("Merchant lee RAYA_SECRET_KEY, la apiKey de la llamada pisa la global y, sin clave, no manda nada", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, MERCHANT_ACTIVE);
  await Merchant.retrieve(MERCHANT_ID);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  config.apiKey = TEST_KEY;
  api.add(200, MERCHANT_LIST);
  await Merchant.list({}, { apiKey: OTHER_KEY });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  delete process.env.RAYA_SECRET_KEY;
  config.apiKey = null;
  const error = await rejection(Merchant.deactivate(MERCHANT_ID));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.equal(api.requests.length, 2);
});

// --- Links de pago ----------------------------------------------------------------------------

test("Productos: Product.create, retrieve, list y update, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, PRODUCT);
  const product = await Product.create(
    { name: "Remera negra", unit_price: 15000, description: "Algodón peinado, talle único." },
    { idempotencyKey: "alta-1" },
  );
  assert.equal(product.constructor, Product);
  assert.equal(product.lastResponse?.httpStatus, 201);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/products"]);
  assert.equal(
    api.last.body,
    '{"name":"Remera negra","unit_price":15000,' +
      '"description":"Algod\\u00f3n peinado, talle \\u00fanico."}',
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-1");

  api.add(200, PRODUCT);
  assert.equal((await Product.retrieve(PRODUCT_ID)).name, "Remera negra");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.headers.get("idempotency-key")],
    ["GET", `/v1/products/${PRODUCT_ID}`, null],
  );

  api.add(200, productPage([PRODUCT_ID, "prod_4CdEfGhJkLmNpQrStUvWxYzA"], null));
  const page = await Product.list({ status: "active", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.ok(page.data.every((item) => item instanceof Product));
  assert.equal(api.last.url.search, "?status=active&limit=2");

  api.add(200, PRODUCT_ARCHIVED);
  const archived = await Product.update(
    PRODUCT_ID,
    { status: "archived", description: "" },
    { idempotencyKey: "cambio-1" },
  );
  assert.equal(archived.status, "archived");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/products/${PRODUCT_ID}`, '{"description":"","status":"archived"}'],
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cambio-1");
  assert.equal(api.requests.length, 4);
});

test("Links de pago: PaymentLink.create, retrieve, list, update, delete y listPayments, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, PAYMENT_LINK);
  const link = await PaymentLink.create(
    { items: [{ product: PRODUCT_ID }] },
    { idempotencyKey: "link-1" },
  );
  assert.equal(link.constructor, PaymentLink);
  assert.equal(link.checkout_url, PAYMENT_LINK_CHECKOUT_URL);
  assert.equal(link.lastResponse?.httpStatus, 201);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/payment_links"]);
  assert.equal(api.last.body, `{"items":[{"product":"${PRODUCT_ID}"}]}`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "link-1");

  api.add(200, PAYMENT_LINK);
  assert.equal((await PaymentLink.retrieve(PAYMENT_LINK_ID)).title, "Remera negra");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.headers.get("idempotency-key")],
    ["GET", `/v1/payment_links/${PAYMENT_LINK_ID}`, null],
  );

  api.add(200, paymentLinkPage([PAYMENT_LINK_ID, PAYMENT_LINK_ORDER.id], null));
  const page = await PaymentLink.list({ status: "active", limit: 2 });
  assert.equal(page.constructor, ListObject);
  assert.ok(page.data.every((item) => item instanceof PaymentLink));
  assert.equal(api.last.url.search, "?status=active&limit=2");

  api.add(200, PAYMENT_LINK);
  await PaymentLink.update(PAYMENT_LINK_ID, { max_payments: "" }, { idempotencyKey: "cambio-1" });
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/payment_links/${PAYMENT_LINK_ID}`, '{"max_payments":""}'],
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cambio-1");

  api.add(200, PAYMENT_LINK_INACTIVE);
  const deleted = await PaymentLink.delete(PAYMENT_LINK_ID);
  assert.equal(deleted.constructor, PaymentLink);
  assert.equal(deleted.status, "inactive");
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["DELETE", `/v1/payment_links/${PAYMENT_LINK_ID}`, undefined],
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), null);

  api.add(200, linkPaymentPage([PAYMENT_ID], null));
  const payments = await PaymentLink.listPayments(PAYMENT_LINK_ID, { status: "succeeded" });
  assert.equal(payments.constructor, ListObject);
  assert.ok(payments.data[0] instanceof Payment);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.url.search],
    ["GET", `/v1/payment_links/${PAYMENT_LINK_ID}/payments`, "?status=succeeded"],
  );
  assert.equal(api.requests.length, 6);
});

test("product.update() desde la instancia: el body en el orden de la API, tu clave y un producto nuevo", async () => {
  const api = globalAPI();
  api.add(200, PRODUCT);
  const product = await Product.retrieve(PRODUCT_ID);
  api.add(200, { ...PRODUCT, unit_price: 16500.5 });
  const updated = await product.update(
    { image_url: "", unit_price: "16500.50" },
    { idempotencyKey: "cambio-2" },
  );
  assert.equal(updated.constructor, Product);
  assert.equal(updated.unit_price, 16500.5);
  assert.equal(product.unit_price, 15000); // no muta el original
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/products/${PRODUCT_ID}`, '{"unit_price":16500.5,"image_url":""}'],
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cambio-2");
});

test("link.update(), link.delete() y link.listPayments() desde la instancia: no mutan el link", async () => {
  const api = globalAPI();
  api.add(201, PAYMENT_LINK);
  const link = await PaymentLink.create({ items: [{ product: PRODUCT_ID }] });

  api.add(200, { ...PAYMENT_LINK, title: "Remeras", max_payments: 100 });
  const updated = await link.update({ max_payments: 100, title: "Remeras" });
  assert.equal(updated.constructor, PaymentLink);
  assert.deepEqual([updated.title, updated.max_payments], ["Remeras", 100]);
  assert.deepEqual([link.title, link.max_payments], ["Remera negra", null]);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/payment_links/${PAYMENT_LINK_ID}`, '{"title":"Remeras","max_payments":100}'],
  );
  assert.ok(api.last.headers.get("idempotency-key")); // generada para esta llamada

  api.add(200, PAYMENT_LINK_INACTIVE);
  const deleted = await link.delete();
  assert.equal(deleted.constructor, PaymentLink);
  assert.deepEqual([deleted.status, link.status], ["inactive", "active"]);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["DELETE", `/v1/payment_links/${PAYMENT_LINK_ID}`, undefined],
  );
  assert.equal(api.last.headers.get("idempotency-key"), null); // un DELETE no la lleva

  // El que devolvió delete() se vuelve a activar, con la misma checkout_url.
  api.add(200, PAYMENT_LINK);
  const active = await deleted.update({ status: "active" }, { idempotencyKey: "activar-1" });
  assert.deepEqual([active.status, active.checkout_url], ["active", PAYMENT_LINK_CHECKOUT_URL]);
  assert.equal(api.last.body, '{"status":"active"}');
  assert.equal(api.last.headers.get("idempotency-key"), "activar-1");

  api.add(200, linkPaymentPage([PAYMENT_ID], null));
  const payments = await link.listPayments({ limit: 10, status: "succeeded" });
  assert.ok(payments.data[0] instanceof Payment);
  assert.equal(payments.data[0].metadata.payment_link, PAYMENT_LINK_ID);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.url.search],
    ["GET", `/v1/payment_links/${PAYMENT_LINK_ID}/payments`, "?status=succeeded&limit=10"],
  );
  assert.equal(api.requests.length, 5);
});

test("un producto, un link y sus pagos usan el cliente del que vinieron", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(200, PRODUCT);
  const product = await client.products.retrieve(PRODUCT_ID);
  otherApi.add(200, PAYMENT_LINK);
  const link = await client.paymentLinks.retrieve(PAYMENT_LINK_ID);

  otherApi.add(200, PRODUCT_ARCHIVED);
  await product.update({ status: "archived" });
  otherApi.add(200, PAYMENT_LINK);
  await link.update({ title: "Remera negra" });
  otherApi.add(200, PAYMENT_LINK_INACTIVE);
  await link.delete();
  otherApi.add(200, linkPaymentPage([PAYMENT_ID], null));
  const [payment] = (await link.listPayments()).data;
  otherApi.add(200, PAYMENT_REFUNDED);
  await payment?.refund();

  assert.deepEqual(
    otherApi.requests.slice(2).map((request) => [request.method, request.url.pathname]),
    [
      ["POST", `/v1/products/${PRODUCT_ID}`],
      ["POST", `/v1/payment_links/${PAYMENT_LINK_ID}`],
      ["DELETE", `/v1/payment_links/${PAYMENT_LINK_ID}`],
      ["GET", `/v1/payment_links/${PAYMENT_LINK_ID}/payments`],
      ["POST", `/v1/payments/${PAYMENT_ID}/refund`],
    ],
  );
  for (const request of otherApi.requests) {
    assert.equal(request.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  }
  assert.deepEqual(globalApi.requests, []);
});

test("un link armado a mano usa el estilo global", async () => {
  const api = globalAPI();
  const link = PaymentLink.constructFrom({ object: "payment_link", id: PAYMENT_LINK_ID });
  api.add(200, PAYMENT_LINK_INACTIVE);
  await link.delete({ timeout: 5000 });
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.headers.get("authorization")],
    ["DELETE", `/v1/payment_links/${PAYMENT_LINK_ID}`, `Bearer ${TEST_KEY}`],
  );
  assert.deepEqual(state.timeouts, [5000]);
});

test("product.update(), link.update(), link.delete() y link.listPayments() necesitan un id", async () => {
  const api = globalAPI();
  const product = Product.constructFrom({ object: "product" });
  const link = PaymentLink.constructFrom({ object: "payment_link", id: "" });
  for (const [call, message] of [
    [() => product.update({ name: "Otro" }), "Este Product no tiene id: no se puede actualizar."],
    [() => link.update({ title: "Otro" }), "Este PaymentLink no tiene id: no se puede actualizar."],
    [() => link.delete(), "Este PaymentLink no tiene id: no se puede eliminar."],
    [() => link.listPayments(), "Este PaymentLink no tiene id: no se pueden listar sus pagos."],
  ] as const) {
    const error = await rejection(call());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, message);
  }
  assert.deepEqual(api.requests, []);
});

test("PaymentLink y Product leen RAYA_SECRET_KEY, la apiKey de la llamada pisa la global y, sin clave, no mandan nada", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, PAYMENT_LINK);
  await PaymentLink.retrieve(PAYMENT_LINK_ID);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  config.apiKey = TEST_KEY;
  api.add(200, PAYMENT_LINK_INACTIVE);
  await PaymentLink.delete(PAYMENT_LINK_ID, { apiKey: OTHER_KEY });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  delete process.env.RAYA_SECRET_KEY;
  config.apiKey = null;
  for (const call of [
    () => PaymentLink.delete(PAYMENT_LINK_ID),
    () => Product.create({ name: "Remera negra", unit_price: 15000 }),
  ]) {
    const error = await rejection(call());
    assert.ok(error instanceof AuthenticationError);
    assert.equal(error.code, "API_KEY_MISSING");
  }
  assert.equal(api.requests.length, 2);
});

// --- Cuentas dedicadas ------------------------------------------------------------------------

test("Cuentas dedicadas: DedicatedAccount.create, retrieve y close, con la clave secreta", async () => {
  const api = globalAPI();
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  const account = await DedicatedAccount.create(
    { amount: 45000, external_reference: "cliente-8812" },
    { idempotencyKey: "alta-1" },
  );
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(account.lastResponse?.httpStatus, 201);
  assert.deepEqual([api.last.method, api.last.url.pathname], ["POST", "/v1/dedicated_accounts"]);
  assert.equal(api.last.body, '{"amount":45000,"external_reference":"cliente-8812"}');
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-1");

  // Sin parámetros también: la cuenta acepta cualquier monto y el body es {}.
  api.add(201, DEDICATED_ACCOUNT_ACTIVE);
  await DedicatedAccount.create();
  assert.equal(api.last.body, "{}");
  assert.ok(api.last.headers.get("idempotency-key")); // generada para esa llamada

  api.add(200, DEDICATED_ACCOUNT_ACTIVE);
  assert.equal(
    (await DedicatedAccount.retrieve(DEDICATED_ACCOUNT_CVU)).alias,
    "cliente_ejemplo_8812",
  );
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.headers.get("idempotency-key")],
    ["GET", `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_CVU}`, null],
  );

  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  const closed = await DedicatedAccount.close(DEDICATED_ACCOUNT_CVU, {
    idempotencyKey: "cierre-1",
  });
  assert.deepEqual([closed.status, closed.closed_by], ["closed", "account"]);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_CVU}/close`, undefined],
  );
  assert.equal(api.last.headers.get("idempotency-key"), "cierre-1");
  assert.equal(api.requests.length, 4);
});

test("Cuentas dedicadas: DedicatedAccount.create de un solo uso, con single_use en el orden de la API", async () => {
  const api = globalAPI();
  api.add(201, DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE);
  const account = await DedicatedAccount.create(
    { external_reference: "cliente-9031", single_use: true, amount: 45000 },
    { idempotencyKey: "alta-un-uso" },
  );
  assert.equal(account.constructor, DedicatedAccount);
  assert.deepEqual([account.single_use, account.status, account.closed_by], [true, "active", null]);
  assert.equal(
    api.last.body,
    '{"amount":45000,"single_use":true,"external_reference":"cliente-9031"}',
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "alta-un-uso");
  assert.equal(api.requests.length, 1);
});

test("account.close() desde la instancia devuelve una cuenta nueva", async () => {
  const api = globalAPI();
  api.add(200, DEDICATED_ACCOUNT_ACTIVE);
  const account = await DedicatedAccount.retrieve(DEDICATED_ACCOUNT_CVU);
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  const closed = await account.close();
  assert.equal(closed.constructor, DedicatedAccount);
  assert.equal(closed.status, "closed");
  assert.equal(account.status, "active"); // no muta el original
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_CVU}/close`, undefined],
  );
  assert.ok(api.last.headers.get("idempotency-key")); // generada para esta llamada
  // close es de la clase: ni el JSON ni el spread lo traen.
  assert.equal(Object.hasOwn(account, "close"), false);
});

test("account.close() usa el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(201, DEDICATED_ACCOUNT_ACTIVE);
  const account = await client.dedicatedAccounts.create({ amount: 45000 });
  otherApi.add(200, DEDICATED_ACCOUNT_CLOSED);
  await account.close({ idempotencyKey: "cierre-2" });
  assert.equal(otherApi.last.url.pathname, `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_CVU}/close`);
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(otherApi.last.headers.get("idempotency-key"), "cierre-2");
  assert.deepEqual(globalApi.requests, []);
});

test("los eventos dedicated_account.* de Webhook.constructEvent usan el estilo global", async () => {
  const api = globalAPI();
  const body = JSON.stringify(EVENT_DEDICATED_ACCOUNT_CREATED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const account = Webhook.constructEvent(body, header, WEBHOOK_SECRET).data.object;
  assert.ok(account instanceof DedicatedAccount);
  assert.equal(account.lastResponse, null);
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  await account.close({ idempotencyKey: "cierre-3" });
  assert.equal(api.last.url.pathname, `/v1/dedicated_accounts/${DEDICATED_ACCOUNT_CVU}/close`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), "cierre-3");
});

test("con client.constructEvent, account.close() usa la clave de ese cliente", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const body = JSON.stringify(EVENT_DEDICATED_ACCOUNT_CREATED);
  const header = WebhookSignature.generateHeader(body, WEBHOOK_SECRET);
  const event = otherApi.client(OTHER_KEY).constructEvent(body, header, WEBHOOK_SECRET);
  const account = event.data.object;
  assert.ok(account instanceof DedicatedAccount);
  otherApi.add(200, DEDICATED_ACCOUNT_CLOSED);
  await account.close();
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.deepEqual(globalApi.requests, []);
});

test("account.close() necesita un cvu", async () => {
  const api = globalAPI();
  for (const values of [
    { object: "dedicated_account" },
    { object: "dedicated_account", cvu: "" },
  ]) {
    const account = DedicatedAccount.constructFrom(values);
    const error = await rejection(account.close());
    assert.ok(error instanceof RangeError);
    assert.equal(error.message, "Esta DedicatedAccount no tiene cvu: no se puede cerrar.");
  }
  assert.deepEqual(api.requests, []);
});

test("DedicatedAccount lee RAYA_SECRET_KEY, la apiKey de la llamada pisa la global y, sin clave, no manda nada", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, DEDICATED_ACCOUNT_ACTIVE);
  await DedicatedAccount.retrieve(DEDICATED_ACCOUNT_CVU);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  config.apiKey = TEST_KEY;
  api.add(200, DEDICATED_ACCOUNT_CLOSED);
  await DedicatedAccount.close(DEDICATED_ACCOUNT_CVU, { apiKey: OTHER_KEY });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  delete process.env.RAYA_SECRET_KEY;
  config.apiKey = null;
  const error = await rejection(DedicatedAccount.create({ amount: 45000 }));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.equal(api.requests.length, 2);
});

// --- Conciliación -----------------------------------------------------------------------------

test("Conciliación: Reconciliation.create, con la clave secreta y sin Idempotency-Key", async () => {
  const api = globalAPI();
  api.add(200, RECONCILIATION_LISTED_PAYMENT);
  const reconciliation = await Reconciliation.create({ coelsa_id: RECONCILIATION_COELSA_ID });
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.equal(reconciliation.status, "listed");
  assert.ok(reconciliation.listed instanceof Payment);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname, api.last.body],
    ["POST", "/v1/reconciliations", `{"coelsa_id":"${RECONCILIATION_COELSA_ID}"}`],
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), null);
  assert.equal(reconciliation.lastResponse?.idempotencyKey, null);
  // El pago de listed usa la configuración global: su reembolso va con config.apiKey.
  api.add(200, PAYMENT_REFUNDED);
  const refunded = await reconciliation.listed.refund();
  assert.equal(refunded.status, "refunded");
  assert.equal(api.last.url.pathname, `/v1/payments/${PAYMENT_ID}/refund`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  assert.equal(api.requests.length, 2);
});

test("Conciliación: el listed de client.reconciliations usa el cliente del que vino", async () => {
  const globalApi = globalAPI();
  const otherApi = new MockAPI();
  const client = otherApi.client(OTHER_KEY);
  otherApi.add(200, RECONCILIATION_LISTED_PAYMENT);
  const reconciliation = await client.reconciliations.create({
    coelsa_id: RECONCILIATION_COELSA_ID,
  });
  const payment = reconciliation.listed;
  assert.ok(payment instanceof Payment);
  otherApi.add(200, PAYMENT_REFUNDED);
  await payment.refund({ idempotencyKey: "reembolso-1" });
  assert.equal(otherApi.last.url.pathname, `/v1/payments/${PAYMENT_ID}/refund`);
  assert.equal(otherApi.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  assert.equal(otherApi.last.headers.get("idempotency-key"), "reembolso-1");
  assert.deepEqual(globalApi.requests, []);
});

test("Reconciliation.create tampoco acepta idempotencyKey, lee RAYA_SECRET_KEY y, sin clave, no manda nada", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = Reconciliation as any;
  config.apiKey = TEST_KEY;
  let error = await rejection(
    untyped.create({ coelsa_id: RECONCILIATION_COELSA_ID }, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /^reconciliations\.create no acepta idempotencyKey en las opciones/);
  error = await rejection(untyped.create({ coelsa_id: 4729 }));
  assert.ok(error instanceof TypeError);
  assert.match(error.message, /^coelsa_id tiene que ser un string/);
  assert.deepEqual(api.requests, []);
  // Sin config.apiKey, la de RAYA_SECRET_KEY; la apiKey de la llamada pisa las dos.
  config.apiKey = null;
  process.env.RAYA_SECRET_KEY = OTHER_KEY;
  api.add(200, RECONCILIATION_NOT_FOUND);
  await Reconciliation.create({ coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG" });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${OTHER_KEY}`);
  api.add(200, RECONCILIATION_NOT_FOUND);
  await Reconciliation.create({ coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG" }, { apiKey: TEST_KEY });
  assert.equal(api.last.headers.get("authorization"), `Bearer ${TEST_KEY}`);
  delete process.env.RAYA_SECRET_KEY;
  error = await rejection(Reconciliation.create({ coelsa_id: RECONCILIATION_COELSA_ID }));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.equal(api.requests.length, 2);
});

// --- Sandbox ----------------------------------------------------------------------------------

test("Payment.simulateTransfer: el helper del sandbox en el estilo global", async () => {
  const api = globalAPI();
  config.apiKey = SANDBOX_SECRET_KEY; // la clave secreta de prueba del sandbox
  api.add(200, SANDBOX_PAYMENT_SUCCEEDED);
  const payment = await Payment.simulateTransfer(SANDBOX_PAYMENT_ID);
  assert.equal(payment.constructor, Payment);
  assert.deepEqual(
    [api.last.method, api.last.url.pathname],
    ["POST", `/v1/test/payments/${SANDBOX_PAYMENT_ID}/simulate_transfer`],
  );
  assert.equal(api.last.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  assert.equal(api.last.headers.get("idempotency-key"), null);
  assert.equal(api.last.body, undefined);

  api.add(200, SANDBOX_PAYMENT_FAILED);
  const failed = await Payment.simulateTransfer(SANDBOX_PAYMENT_ID, { amount: "1000.00" });
  assert.equal(failed.status, "failed");
  assert.equal(api.last.body, '{"amount":1000}');
  assert.equal(api.last.headers.get("idempotency-key"), null);

  // Con el id de una orden de Raya Connect, su ConnectOrder.
  api.add(200, SANDBOX_ORDER_SUCCEEDED);
  const order = await Payment.simulateTransfer(SANDBOX_ORDER_ID);
  assert.equal(order.constructor, ConnectOrder);

  // Lo que devuelve usa la configuración global: el reembolso de prueba va con config.apiKey.
  api.add(200, { ...SANDBOX_PAYMENT_SUCCEEDED, status: "refunded" });
  await payment.refund();
  assert.equal(api.last.url.pathname, `/v1/payments/${SANDBOX_PAYMENT_ID}/refund`);
  assert.equal(api.last.headers.get("authorization"), `Bearer ${SANDBOX_SECRET_KEY}`);
  assert.equal(api.requests.length, 4);
});

test("Payment.simulateTransfer tampoco acepta idempotencyKey y, sin clave, no manda nada", async () => {
  const api = new MockAPI();
  config.fetch = api.fetch;
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  const untyped = Payment as any;
  config.apiKey = SANDBOX_SECRET_KEY;
  let error = await rejection(
    untyped.simulateTransfer(SANDBOX_PAYMENT_ID, null, { idempotencyKey: "k" }),
  );
  assert.ok(error instanceof RangeError);
  assert.match(error.message, /no acepta idempotencyKey en las opciones/);
  config.apiKey = null;
  error = await rejection(Payment.simulateTransfer(SANDBOX_PAYMENT_ID));
  assert.ok(error instanceof AuthenticationError);
  assert.equal(error.code, "API_KEY_MISSING");
  assert.deepEqual(api.requests, []);
});
