import assert from "node:assert/strict";
import { test } from "node:test";
import util from "node:util";

import {
  ConnectOrder,
  ConnectPayout,
  DedicatedAccount,
  DedicatedAccountTransfer,
  Event,
  IdentityVerification,
  IdentityVerificationFiles,
  Invoice,
  ListObject,
  Merchant,
  OAuthToken,
  Payment,
  PaymentLink,
  Product,
  PspBalance,
  PspCustomer,
  PspCustomerBalance,
  PspDocumentRequest,
  PspTransfer,
  RayaObject,
  Reconciliation,
  Transfer,
  User,
} from "../src/index.ts";
import { convertValue } from "../src/rayaObject.ts";
import {
  ACCESS_TOKEN,
  DEDICATED_ACCOUNT_ACTIVE,
  DEDICATED_ACCOUNT_ANY_AMOUNT,
  DEDICATED_ACCOUNT_CLOSED,
  DEDICATED_ACCOUNT_CLOSED_BY_RAYA,
  DEDICATED_ACCOUNT_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE,
  DEDICATED_ACCOUNT_SINGLE_USE_CVU,
  DEDICATED_ACCOUNT_SINGLE_USE_USED,
  DEDICATED_TRANSFER_RECEIVED,
  DEDICATED_TRANSFER_RECEIVED_ID,
  DEDICATED_TRANSFER_RETURNED,
  EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE,
  EVENT_DEDICATED_ACCOUNT_CREATED,
  EVENT_DEDICATED_TRANSFER_RECEIVED,
  EVENT_INVOICE_ISSUED,
  EVENT_ORDER_SUCCEEDED,
  EVENT_PAYMENT_SUCCEEDED,
  EVENT_PSP_CUSTOMER_ACTIVATED,
  EVENT_PSP_DOCUMENT_REQUEST_CREATED,
  EVENT_PSP_TRANSFER_RECEIVED,
  EVENT_SANDBOX_PAYMENT_SUCCEEDED,
  EVENT_VERIFICATION_CANCELED,
  EVENT_VERIFICATION_VERIFIED,
  INVOICE_FAILED,
  INVOICE_ID,
  INVOICE_ISSUED,
  INVOICE_LIST,
  INVOICE_PENDING,
  INVOICE_REJECTED,
  INVOICE_TYPE_C_ISSUED,
  LINK_PAYMENT,
  LINK_PAYMENT_METADATA,
  linkPaymentPage,
  MERCHANT_ACTIVE,
  MERCHANT_DEACTIVATED_BY_RAYA,
  MERCHANT_ID,
  MERCHANT_INACTIVE,
  MERCHANT_LIST,
  MERCHANT_OTHER_INACTIVE,
  MERCHANT_UPDATED,
  OAUTH_TOKEN,
  ORDER_SUCCEEDED,
  PAYMENT_LINK,
  PAYMENT_LINK_CHECKOUT_URL,
  PAYMENT_LINK_ID,
  PAYMENT_LINK_INACTIVE,
  PAYMENT_LINK_ITEM_ID,
  PAYMENT_LINK_OPEN_AMOUNT,
  PAYMENT_LINK_ORDER,
  PAYMENT_LINK_SUBSCRIPTION,
  PAYMENT_OPEN_PENDING,
  PAYMENT_OPEN_SUCCEEDED,
  PAYMENT_PENDING,
  PAYMENT_SUCCEEDED,
  PAYMENT_SUCCEEDED_WITHOUT_MERCHANT,
  PAYMENT_WITH_MERCHANT,
  PAYOUT_COMPLETED,
  PAYOUT_PENDING,
  PRODUCT,
  PRODUCT_ARCHIVED,
  PRODUCT_ID,
  PRODUCT_WITH_IMAGE,
  PSP_BALANCE,
  PSP_COMPANY_VERIFYING,
  PSP_CUSTOMER_ACTIVE,
  PSP_CUSTOMER_BALANCE,
  PSP_CUSTOMER_CLOSED,
  PSP_CUSTOMER_ID,
  PSP_CUSTOMER_LIST,
  PSP_CUSTOMER_REJECTED,
  PSP_DOCUMENT_REQUEST,
  PSP_TRANSFER_INBOUND,
  PSP_TRANSFER_LIST,
  PSP_TRANSFER_OUTBOUND_PENDING,
  RECONCILIATION_LISTED_ACCOUNT,
  RECONCILIATION_LISTED_DEDICATED_ACCOUNT,
  RECONCILIATION_LISTED_PAYMENT,
  RECONCILIATION_NOT_FOUND,
  RECONCILIATION_RECEIVED_DEDICATED_ACCOUNT,
  RECONCILIATION_RECEIVED_PAYMENT,
  RECONCILIATION_RETURNED_PAYMENT,
  RECONCILIATIONS,
  SANDBOX_ACCESS_TOKEN,
  SANDBOX_ORDER_SUCCEEDED,
  SANDBOX_PAYMENT_SUCCEEDED,
  SANDBOX_PAYMENT_WITH_MERCHANT,
  TRANSFER_INBOUND,
  TRANSFER_LIST,
  USER,
  VERIFICATION_DECLINED,
  VERIFICATION_FILES,
  VERIFICATION_ID,
  VERIFICATION_LIST,
  VERIFICATION_PENDING,
  VERIFICATION_PERSON,
  VERIFICATION_VERIFIED,
} from "./fixtures.ts";
import { isolate, thrown } from "./helpers.ts";

isolate();

// biome-ignore lint/suspicious/noExplicitAny: los tests miran campos de cualquier objeto.
function convert(value: unknown): any {
  return convertValue(JSON.parse(JSON.stringify(value)));
}

test("una transferencia es su clase, con acceso por propiedad", () => {
  const transfer = convert(TRANSFER_INBOUND);
  assert.equal(transfer.constructor, Transfer);
  assert.equal(transfer instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(transfer.id, TRANSFER_INBOUND.id);
  assert.equal(transfer.fee, 130.41);
  assert.equal(transfer.counterparty.alias, null);
  assert.equal(transfer.counterparty.account, "0000123319112992888845");
  assert.equal(Object.getPrototypeOf(transfer.counterparty), Object.prototype);
});

test("los valores quedan como el JSON crudo", () => {
  const transfer = convert(TRANSFER_INBOUND);
  assert.deepEqual(JSON.parse(JSON.stringify(transfer)), TRANSFER_INBOUND);
  assert.deepEqual(transfer.toJSON(), TRANSFER_INBOUND);
  assert.deepEqual({ ...transfer, counterparty: { ...transfer.counterparty } }, TRANSFER_INBOUND);
  assert.deepEqual(Object.keys(transfer), Object.keys(TRANSFER_INBOUND));
  assert.equal(typeof transfer.amount, "number");
  assert.equal(typeof transfer.created_at, "string");
});

test("los sub-objetos de un pago y la metadata plana", () => {
  const pending = convert(PAYMENT_PENDING);
  assert.equal(pending.constructor, Payment);
  assert.equal(pending.bank_transfer.cvu, "0000123322813466534007");
  assert.equal(pending.payer, null);
  assert.equal(Object.getPrototypeOf(pending.metadata), Object.prototype);
  const succeeded = convert(PAYMENT_SUCCEEDED);
  assert.equal(succeeded.payer.name, "María Ejemplo");
});

test("las claves de la metadata son tuyas: nunca se convierten", () => {
  const payment = convert({ ...PAYMENT_PENDING, metadata: { object: "payment", keys: "x" } });
  assert.deepEqual(payment.metadata, { object: "payment", keys: "x" });
  assert.equal(Object.getPrototypeOf(payment.metadata), Object.prototype);
});

test("los campos y objetos desconocidos se conservan", () => {
  const transfer = convert({
    ...TRANSFER_INBOUND,
    nuevo_campo: { a: 1 },
    otro: [{ object: "algo_nuevo", x: 2 }],
  });
  assert.deepEqual(transfer.nuevo_campo, { a: 1 });
  assert.equal(transfer.otro[0].constructor, RayaObject);
  assert.equal(transfer.otro[0].x, 2);
  assert.equal(convert({ object: "nuevo" }).constructor, RayaObject);
  assert.deepEqual(convert([1, "x", null]), [1, "x", null]);
});

test("un __proto__ del JSON queda como dato", () => {
  const transfer = convert(JSON.parse(`{"object":"transfer","__proto__":{"polluted":true}}`));
  assert.equal(transfer.constructor, Transfer);
  assert.equal(transfer.polluted, undefined);
  assert.ok(Object.hasOwn(transfer, "__proto__"));
});

test("console.log muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const payment = convert(PAYMENT_PENDING);
  const shown = util.inspect(payment);
  assert.ok(shown.startsWith("Payment {"));
  assert.match(shown, /status: 'pending'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
  assert.equal(String(new RayaObject()), "[object Object]");
});

test("structuredClone y el spread dan datos planos", () => {
  const payment = convert(PAYMENT_SUCCEEDED);
  const clone = structuredClone(payment);
  assert.deepEqual(clone, PAYMENT_SUCCEEDED);
  clone.metadata.cliente_id = "otro";
  assert.equal(payment.metadata.cliente_id, "8812");
});

test("un evento hidrata su objeto", () => {
  const event = Event.constructFrom(EVENT_PAYMENT_SUCCEEDED);
  assert.equal(event.constructor, Event);
  assert.equal(event.data.object.constructor, Payment);
  assert.equal((event.data.object as Payment).status, "succeeded");
  const testEvent = Event.constructFrom({
    id: "evt_x",
    object: "event",
    type: "webhook.test",
    data: { object: { object: "test" } },
  });
  assert.equal(testEvent.data.object.constructor, RayaObject);
});

test("constructFrom necesita un objeto y no tiene respuesta HTTP", () => {
  const payment = Payment.constructFrom({ object: "payment", id: "p" });
  assert.equal(payment.lastResponse, null);
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  assert.ok(thrown(() => Payment.constructFrom([] as any)) instanceof TypeError);
});

test("una ListObject recorre su data", () => {
  const page = convert(TRANSFER_LIST);
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((transfer: Transfer) => transfer.id),
    [TRANSFER_LIST.data[0]?.id, TRANSFER_LIST.data[1]?.id],
  );
  assert.equal(page.data.length, 2);
  assert.ok(page.data.every((transfer: unknown) => transfer instanceof Transfer));
  assert.equal(page.has_more, true);
  assert.equal(page.next_cursor, TRANSFER_LIST.next_cursor);
  assert.deepEqual(JSON.parse(JSON.stringify(page)), TRANSFER_LIST);
  assert.deepEqual(page.toJSON(), TRANSFER_LIST);
});

test("una ListObject sin data", () => {
  const page = ListObject.constructFrom({ object: "list" });
  assert.deepEqual([...page], []);
});

test("un pago de Connect: ítems y back_urls planos, metadata tuya", () => {
  const order = convert(ORDER_SUCCEEDED);
  assert.equal(order.constructor, ConnectOrder);
  assert.equal(order.net_amount, 44500);
  assert.equal(order.items[0].unit_price, 45000);
  assert.equal(Object.getPrototypeOf(order.items[0]), Object.prototype);
  assert.equal(order.back_urls.failure, "https://tienda.example.com/pedidos/1042/error");
  assert.equal(order.payer.name, "María Ejemplo");
  assert.equal(Object.getPrototypeOf(order.metadata), Object.prototype);
  assert.deepEqual(JSON.parse(JSON.stringify(order)), ORDER_SUCCEEDED);
  assert.deepEqual(Object.keys(order), Object.keys(ORDER_SUCCEEDED));
  assert.ok(util.inspect(order).startsWith("ConnectOrder {"));
});

test("un usuario y sus sub-objetos", () => {
  const user = convert(USER);
  assert.equal(user.constructor, User);
  assert.equal(user.identification.type, "DNI");
  assert.equal(user.address.province, "Santa Fe");
  assert.equal(user.business, null);
  assert.equal(user.merchant.name, "Almacén Ejemplo");
  assert.equal(user.identity_verified, true);
  assert.deepEqual(user.toJSON(), USER);
  const business = convert({
    ...USER,
    type: "business",
    business: {
      legal_name: "Almacén Ejemplo S. A.",
      tax_id: "30123456782",
      company_type: "SA",
      representative: { first_name: "Lucía", last_name: "Ejemplo", tax_id: "27345678901" },
    },
  });
  assert.equal(business.business.representative.last_name, "Ejemplo");
});

test("una empresa: los campos sin dato llegan en null y quedan null", () => {
  const business = convert({
    ...USER,
    type: "business",
    first_name: "Almacén Ejemplo S. A.",
    last_name: null,
    full_name: "Almacén Ejemplo S. A.",
    identification: { type: "CUIT", number: "30123456782" },
    tax_id: "30123456782",
    business: {
      legal_name: "Almacén Ejemplo S. A.",
      tax_id: "30123456782",
      company_type: null,
      representative: { first_name: "Lucía", last_name: "Ejemplo", tax_id: null },
    },
  });
  assert.equal(business.last_name, null);
  assert.equal(business.full_name, "Almacén Ejemplo S. A.");
  assert.equal(business.identification.type, "CUIT");
  assert.equal(business.business.company_type, null);
  assert.equal(business.business.representative.tax_id, null);
});

test("console.log de un OAuthToken enmascara el access_token", () => {
  const token = convert(OAUTH_TOKEN);
  assert.equal(token.constructor, OAuthToken);
  assert.equal(token.access_token, ACCESS_TOKEN); // el valor está entero
  const shown = util.inspect(token);
  assert.ok(shown.startsWith("OAuthToken {"));
  assert.match(shown, /access_token: 'raya_at_live_…fG9h'/);
  assert.ok(!shown.includes(ACCESS_TOKEN));
  assert.match(shown, /user_id: '9d4f2b7e-3c61-4e0a-9b8f-2a5c7d1e6f40'/);
  // Para guardarlo, entero.
  assert.equal(JSON.stringify(token), JSON.stringify(OAUTH_TOKEN));
  assert.deepEqual(token.toJSON(), OAUTH_TOKEN);
  const empty = OAuthToken.constructFrom({ object: "oauth_token" });
  assert.equal(util.inspect(empty), "OAuthToken { object: 'oauth_token' }");
});

test("console.log de un OAuthToken de prueba lo enmascara con su prefijo", () => {
  // El de un usuario de prueba de un sandbox (raya_at_test_…): la misma máscara, con su prefijo.
  const fields = { ...OAUTH_TOKEN, access_token: SANDBOX_ACCESS_TOKEN };
  const token = convert(fields);
  assert.equal(token.constructor, OAuthToken);
  assert.equal(token.access_token, SANDBOX_ACCESS_TOKEN);
  const shown = util.inspect(token);
  assert.match(shown, /access_token: 'raya_at_test_…hgfe'/);
  assert.ok(!shown.includes(SANDBOX_ACCESS_TOKEN));
  assert.deepEqual(token.toJSON(), fields); // para guardarlo, entero
});

test("un evento connect.order.* hidrata un ConnectOrder", () => {
  const event = Event.constructFrom(EVENT_ORDER_SUCCEEDED);
  assert.equal(event.type, "connect.order.succeeded");
  assert.equal(event.data.object.constructor, ConnectOrder);
  assert.equal((event.data.object as ConnectOrder).fee, 500);
});

test("un payout de Connect es su clase, con origin y counterparty planos", () => {
  const payout = convert(PAYOUT_PENDING);
  assert.equal(payout.constructor, ConnectPayout);
  assert.equal(ConnectPayout.OBJECT_NAME, "connect.payout");
  assert.equal(payout.origin.name, "Tienda Ejemplo");
  assert.equal(payout.counterparty.alias, "ana.ejemplo");
  assert.equal(Object.getPrototypeOf(payout.origin), Object.prototype);
  assert.equal(Object.getPrototypeOf(payout.counterparty), Object.prototype);
  assert.deepEqual(JSON.parse(JSON.stringify(payout)), PAYOUT_PENDING);
  assert.deepEqual(Object.keys(payout), Object.keys(PAYOUT_PENDING));
  assert.equal(typeof payout.processing_fee, "number");
  assert.ok(util.inspect(payout).startsWith("ConnectPayout {"));
});

test("el registro de connect.payout: una lista hidrata cada payout con su clase", () => {
  const page = convert({
    object: "list",
    data: [PAYOUT_PENDING, PAYOUT_COMPLETED],
    has_more: false,
    next_cursor: null,
  });
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    page.data.map((payout: unknown) => (payout as object).constructor),
    [ConnectPayout, ConnectPayout],
  );
  assert.equal(page.data[1].reference, "M7Q2X9T4K1V6N3B8R5W0ZD");
});

// --- Identidad --------------------------------------------------------------------------------

test("una verificación es su clase (el object lleva un punto), con acceso por propiedad", () => {
  const verification = convert(VERIFICATION_VERIFIED);
  assert.equal(verification.constructor, IdentityVerification);
  assert.equal(IdentityVerification.OBJECT_NAME, "identity.verification");
  assert.equal(verification instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(verification.id, VERIFICATION_ID);
  assert.equal(verification.amount, 1000);
  assert.equal(verification.currency, "ARS");
  assert.equal(verification.checks.liveness.confidence, 99.1);
  assert.equal(verification.checks.registry.face_match, "hit");
  assert.equal(verification.person.cuil, VERIFICATION_PERSON.cuil);
  assert.equal(verification.person.address.municipality, "Rosario");
});

test("una verificación queda como el JSON crudo y en su orden (19 claves)", () => {
  const verification = convert(VERIFICATION_VERIFIED);
  assert.deepEqual(JSON.parse(JSON.stringify(verification)), VERIFICATION_VERIFIED);
  assert.deepEqual(verification.toJSON(), VERIFICATION_VERIFIED);
  assert.deepEqual(Object.keys(verification), Object.keys(VERIFICATION_VERIFIED));
  assert.equal(Object.keys(verification).length, 19);
  assert.equal(typeof verification.amount, "number");
  assert.equal(typeof verification.created_at, "string");
});

test("los sub-objetos de una verificación son planos", () => {
  const verification = convert(VERIFICATION_VERIFIED);
  for (const value of [
    verification.person,
    verification.person.address,
    verification.person.document,
    verification.checks,
    verification.checks.document,
    verification.checks.liveness,
    verification.checks.face_match,
    verification.checks.registry,
    verification.metadata,
  ]) {
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
  }
  const declined = convert(VERIFICATION_DECLINED);
  assert.equal(Object.getPrototypeOf(declined.decline_reason), Object.prototype);
  assert.equal(declined.decline_reason.code, "registry_data_mismatch");
  assert.equal(declined.person, null);
});

test("las claves de la metadata de una verificación son tuyas: nunca se convierten", () => {
  const verification = convert({
    ...VERIFICATION_PENDING,
    metadata: { object: "identity.verification", keys: "x" },
  });
  assert.deepEqual(verification.metadata, { object: "identity.verification", keys: "x" });
  assert.equal(Object.getPrototypeOf(verification.metadata), Object.prototype);
});

test("una verificación conserva los campos y objetos desconocidos", () => {
  const verification = convert({
    ...VERIFICATION_PENDING,
    nuevo_campo: { a: 1 },
    otro: [{ object: "algo_nuevo", x: 2 }],
  });
  assert.equal(verification.constructor, IdentityVerification);
  assert.deepEqual(verification.nuevo_campo, { a: 1 });
  assert.equal(verification.otro[0].constructor, RayaObject);
  assert.equal(verification.otro[0].x, 2);
});

test("console.log de una verificación muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const shown = util.inspect(convert(VERIFICATION_PENDING));
  assert.ok(shown.startsWith("IdentityVerification {"));
  assert.match(shown, /status: 'pending'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
});

test("structuredClone de una verificación da datos planos", () => {
  const verification = convert(VERIFICATION_VERIFIED);
  const clone = structuredClone(verification);
  assert.deepEqual(clone, VERIFICATION_VERIFIED);
  clone.metadata.plan = "otro";
  assert.equal(verification.metadata.plan, "pro");
});

test("un evento identity.verification.* hidrata una IdentityVerification, siempre con person en null", () => {
  for (const fixture of [EVENT_VERIFICATION_VERIFIED, EVENT_VERIFICATION_CANCELED]) {
    const event = Event.constructFrom(fixture);
    assert.equal(event.constructor, Event);
    assert.equal(event.type, fixture.type);
    const verification = event.data.object;
    assert.ok(verification instanceof IdentityVerification);
    assert.equal(verification.id, VERIFICATION_ID);
    assert.equal(verification.status, fixture.data.object.status);
    assert.equal(verification.person, null);
  }
});

test("IdentityVerification.constructFrom arma una verificación sin respuesta HTTP", () => {
  const verification = IdentityVerification.constructFrom({
    object: "identity.verification",
    id: "idv_x",
  });
  assert.equal(verification.constructor, IdentityVerification);
  assert.equal(verification.lastResponse, null);
  // biome-ignore lint/suspicious/noExplicitAny: lo que haría alguien desde JavaScript.
  assert.ok(thrown(() => IdentityVerification.constructFrom([] as any)) instanceof TypeError);
});

test("una lista de verificaciones hidrata cada una con su clase", () => {
  const page = convert(VERIFICATION_LIST);
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((verification: IdentityVerification) => verification.id),
    [VERIFICATION_LIST.data[0]?.id, VERIFICATION_LIST.data[1]?.id],
  );
  assert.ok(page.data.every((item: unknown) => item instanceof IdentityVerification));
  assert.equal(page.has_more, true);
  assert.equal(page.next_cursor, VERIFICATION_LIST.next_cursor);
  assert.deepEqual(JSON.parse(JSON.stringify(page)), VERIFICATION_LIST);
});

test("IdentityVerificationFiles: su clase, sus entradas planas y las que faltan en null", () => {
  const files = convert(VERIFICATION_FILES);
  assert.equal(files.constructor, IdentityVerificationFiles);
  assert.equal(IdentityVerificationFiles.OBJECT_NAME, "identity.verification_files");
  assert.equal(Object.getPrototypeOf(files.front), Object.prototype);
  assert.equal(files.front.url, VERIFICATION_FILES.front.url);
  assert.deepEqual(files.toJSON(), VERIFICATION_FILES);
  assert.ok(util.inspect(files).startsWith("IdentityVerificationFiles {"));
  // Una biometric no tiene el DNI: front y back vienen en null.
  const biometric = convert({ ...VERIFICATION_FILES, front: null, back: null });
  assert.equal(biometric.constructor, IdentityVerificationFiles);
  assert.equal(biometric.front, null);
  assert.equal(biometric.back, null);
  assert.equal(biometric.selfie.url, VERIFICATION_FILES.selfie.url);
  assert.equal(Object.getPrototypeOf(biometric.selfie), Object.prototype);
});

// --- Raya PSP ---------------------------------------------------------------------------------

test("un cliente de Raya PSP es su clase (el object lleva un punto), con acceso por propiedad", () => {
  const customer = convert(PSP_CUSTOMER_ACTIVE);
  assert.equal(customer.constructor, PspCustomer);
  assert.equal(PspCustomer.OBJECT_NAME, "psp.customer");
  assert.equal(customer instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(customer.id, PSP_CUSTOMER_ID);
  assert.equal(customer.person_type, "F");
  assert.equal(customer.balance, 0);
  assert.equal(customer.cvu.account, PSP_CUSTOMER_ACTIVE.cvu.account);
  assert.equal(customer.cvu.holder_name, "MARIA LAURA EJEMPLO");
  assert.equal(Object.getPrototypeOf(customer.cvu), Object.prototype);
  assert.equal(Object.getPrototypeOf(customer.metadata), Object.prototype);
  const rejected = convert(PSP_CUSTOMER_REJECTED);
  assert.equal(Object.getPrototypeOf(rejected.decline_reason), Object.prototype);
  assert.equal(rejected.decline_reason.code, "face_mismatch");
  const closed = convert(PSP_CUSTOMER_CLOSED);
  assert.equal(closed.cvu.status, "closing");
  assert.equal(closed.cvu.closed_at, "2026-10-24T19:00:00Z");
});

test("un cliente queda como el JSON crudo y en su orden (15 claves, sin terms_accepted_at)", () => {
  for (const fixture of [PSP_CUSTOMER_ACTIVE, PSP_COMPANY_VERIFYING, PSP_CUSTOMER_REJECTED]) {
    const customer = convert(fixture);
    assert.deepEqual(JSON.parse(JSON.stringify(customer)), fixture);
    assert.deepEqual(customer.toJSON(), fixture);
    assert.deepEqual(Object.keys(customer), [
      "id",
      "object",
      "status",
      "person_type",
      "tax_id",
      "name",
      "balance",
      "currency",
      "cvu",
      "blocked_by",
      "identity_verification",
      "decline_reason",
      "external_reference",
      "metadata",
      "created_at",
    ]);
  }
  assert.deepEqual(Object.keys(PSP_CUSTOMER_ACTIVE.cvu), [
    "account",
    "alias",
    "holder_name",
    "status",
    "created_at",
    "closed_at",
  ]);
});

test("las claves de la metadata de un cliente son tuyas: nunca se convierten", () => {
  const customer = convert({
    ...PSP_CUSTOMER_ACTIVE,
    metadata: { object: "psp.transfer", keys: "x" },
  });
  assert.deepEqual(customer.metadata, { object: "psp.transfer", keys: "x" });
  assert.equal(Object.getPrototypeOf(customer.metadata), Object.prototype);
});

test("un cliente conserva los campos y objetos desconocidos", () => {
  const customer = convert({
    ...PSP_CUSTOMER_ACTIVE,
    nuevo_campo: { a: 1 },
    otro: [{ object: "algo_nuevo", x: 2 }],
  });
  assert.equal(customer.constructor, PspCustomer);
  assert.deepEqual(customer.nuevo_campo, { a: 1 });
  assert.equal(customer.otro[0].constructor, RayaObject);
  assert.equal(customer.otro[0].x, 2);
});

test("console.log de un cliente muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const shown = util.inspect(convert(PSP_CUSTOMER_ACTIVE));
  assert.ok(shown.startsWith("PspCustomer {"));
  assert.match(shown, /status: 'active'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
});

const PSP_OBJECTS: Array<[string, Record<string, unknown>, unknown, string[]]> = [
  [
    "el saldo de un cliente",
    PSP_CUSTOMER_BALANCE,
    PspCustomerBalance,
    ["object", "customer", "available", "transferable", "currency"],
  ],
  [
    "una transferencia de un cliente",
    PSP_TRANSFER_OUTBOUND_PENDING,
    PspTransfer,
    [
      "id",
      "object",
      "customer",
      "direction",
      "status",
      "amount",
      "fee",
      "net_amount",
      "currency",
      "account",
      "counterparty",
      "description",
      "reference",
      "created_at",
    ],
  ],
  [
    "el saldo de Raya PSP",
    PSP_BALANCE,
    PspBalance,
    ["object", "available", "customers_balance", "currency"],
  ],
  [
    "un pedido de documentación",
    PSP_DOCUMENT_REQUEST,
    PspDocumentRequest,
    [
      "id",
      "object",
      "customer",
      "status",
      "subject",
      "message",
      "created_at",
      "submitted_at",
      "closed_at",
    ],
  ],
];

for (const [label, fixture, cls, keys] of PSP_OBJECTS) {
  test(`${label} es su clase, registrada con el object entero, y queda como el JSON crudo`, () => {
    const obj = convert(fixture);
    assert.equal(obj.constructor, cls);
    assert.equal((cls as typeof RayaObject).OBJECT_NAME, fixture.object);
    assert.deepEqual(obj.toJSON(), fixture);
    assert.deepEqual(Object.keys(obj), keys);
    assert.ok(util.inspect(obj).startsWith(`${(cls as typeof RayaObject).name} {`));
  });
}

test("la contraparte de una transferencia de un cliente es un objeto plano", () => {
  const transfer = convert(PSP_TRANSFER_INBOUND);
  assert.equal(Object.getPrototypeOf(transfer.counterparty), Object.prototype);
  assert.deepEqual(Object.keys(transfer.counterparty), ["name", "tax_id", "account", "alias"]);
  assert.equal(transfer.counterparty.alias, null);
  assert.equal(typeof transfer.fee, "number");
});

test("una lista de clientes y una de transferencias hidratan cada elemento con su clase", () => {
  const customers = convert(PSP_CUSTOMER_LIST);
  assert.equal(customers.constructor, ListObject);
  assert.ok(customers.data.every((item: unknown) => item instanceof PspCustomer));
  assert.deepEqual(JSON.parse(JSON.stringify(customers)), PSP_CUSTOMER_LIST);
  const transfers = convert(PSP_TRANSFER_LIST);
  assert.deepEqual(
    [...transfers].map((transfer: PspTransfer) => transfer.constructor),
    [PspTransfer, PspTransfer],
  );
});

test("un evento psp.* hidrata su objeto: PspCustomer, PspTransfer o PspDocumentRequest", () => {
  for (const [fixture, cls] of [
    [EVENT_PSP_CUSTOMER_ACTIVATED, PspCustomer],
    [EVENT_PSP_TRANSFER_RECEIVED, PspTransfer],
    [EVENT_PSP_DOCUMENT_REQUEST_CREATED, PspDocumentRequest],
  ] as const) {
    const event = Event.constructFrom(fixture);
    assert.equal(event.constructor, Event);
    assert.equal(event.type, fixture.type);
    assert.equal(event.livemode, true);
    assert.equal(event.data.object.constructor, cls);
    assert.deepEqual(JSON.parse(JSON.stringify(event)), fixture);
  }
});

test("PspCustomer.constructFrom arma un cliente sin respuesta HTTP", () => {
  const customer = PspCustomer.constructFrom({ object: "psp.customer", id: PSP_CUSTOMER_ID });
  assert.equal(customer.constructor, PspCustomer);
  assert.equal(customer.lastResponse, null);
  assert.equal(PspTransfer.constructFrom({ object: "psp.transfer" }).constructor, PspTransfer);
});

// --- Facturador -------------------------------------------------------------------------------

// Las 20 claves de una factura, en el orden en que las manda la API.
const INVOICE_KEYS = [
  "id",
  "object",
  "type",
  "status",
  "amount",
  "net_amount",
  "vat_amount",
  "currency",
  "dni",
  "point_of_sale",
  "number",
  "concept",
  "cae",
  "cae_expires_on",
  "issued_on",
  "failure_reason",
  "arca_messages",
  "metadata",
  "issued_at",
  "created_at",
];

test("una factura es su clase, con acceso por propiedad y sus sub-objetos planos", () => {
  const invoice = convert(INVOICE_REJECTED);
  assert.equal(invoice.constructor, Invoice);
  assert.equal(Invoice.OBJECT_NAME, "invoice");
  assert.equal(invoice instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(invoice.type, "B");
  assert.equal(invoice.status, "rejected");
  assert.equal(invoice.vat_amount, 2603.31);
  assert.equal(Object.getPrototypeOf(invoice.failure_reason), Object.prototype);
  assert.equal(invoice.failure_reason.code, "arca_rejected");
  assert.ok(Array.isArray(invoice.arca_messages));
  assert.equal(Object.getPrototypeOf(invoice.arca_messages[0]), Object.prototype);
  assert.deepEqual(Object.keys(invoice.arca_messages[0]), ["type", "code", "message"]);
  assert.equal(typeof invoice.arca_messages[0].code, "number");
  assert.equal(Object.getPrototypeOf(invoice.metadata), Object.prototype);
  const issued = convert(INVOICE_ISSUED);
  assert.equal(issued.cae, INVOICE_ISSUED.cae);
  assert.equal(issued.number, 1234);
  assert.equal(issued.failure_reason, null);
  const typeC = convert(INVOICE_TYPE_C_ISSUED);
  assert.equal(typeC.type, "C");
  assert.equal(typeC.vat_amount, null);
  assert.equal(typeC.net_amount, typeC.amount);
});

test("una factura queda como el JSON crudo y en su orden (20 claves)", () => {
  assert.equal(INVOICE_KEYS.length, 20);
  for (const fixture of [
    INVOICE_PENDING,
    INVOICE_ISSUED,
    INVOICE_REJECTED,
    INVOICE_FAILED,
    INVOICE_TYPE_C_ISSUED,
  ]) {
    const invoice = convert(fixture);
    assert.deepEqual(JSON.parse(JSON.stringify(invoice)), fixture);
    assert.deepEqual(invoice.toJSON(), fixture);
    assert.deepEqual({ ...invoice }, fixture);
    assert.deepEqual(Object.keys(invoice), INVOICE_KEYS);
  }
  assert.deepEqual(Object.keys(INVOICE_REJECTED.failure_reason), ["code", "message"]);
});

test("las claves de la metadata de una factura son tuyas: nunca se convierten", () => {
  const invoice = convert({ ...INVOICE_PENDING, metadata: { object: "invoice", type: "C" } });
  assert.deepEqual(invoice.metadata, { object: "invoice", type: "C" });
  assert.equal(Object.getPrototypeOf(invoice.metadata), Object.prototype);
});

test("una factura conserva los campos y objetos desconocidos", () => {
  const invoice = convert({
    ...INVOICE_ISSUED,
    qr_url: "https://example.com/qr",
    otro: [{ object: "algo_nuevo", x: 2 }],
    arca_messages: [{ type: "warning", code: 1, message: "Un tipo nuevo.", extra: true }],
  });
  assert.equal(invoice.constructor, Invoice);
  assert.equal(invoice.qr_url, "https://example.com/qr");
  assert.equal(invoice.otro[0].constructor, RayaObject);
  assert.equal(invoice.otro[0].x, 2);
  assert.deepEqual(invoice.arca_messages[0], {
    type: "warning",
    code: 1,
    message: "Un tipo nuevo.",
    extra: true,
  });
});

test("console.log de una factura muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const shown = util.inspect(convert(INVOICE_ISSUED));
  assert.ok(shown.startsWith("Invoice {"));
  assert.match(shown, /status: 'issued'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
});

test("una lista de facturas hidrata cada elemento con su clase", () => {
  const page = convert(INVOICE_LIST);
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((invoice: Invoice) => invoice.constructor),
    [Invoice, Invoice],
  );
  assert.deepEqual(JSON.parse(JSON.stringify(page)), INVOICE_LIST);
});

test("un evento invoice.* hidrata su Invoice", () => {
  const event = Event.constructFrom(EVENT_INVOICE_ISSUED);
  assert.equal(event.constructor, Event);
  assert.equal(event.type, "invoice.issued");
  assert.equal(event.livemode, true);
  assert.equal(event.data.object.constructor, Invoice);
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_INVOICE_ISSUED);
});

test("Invoice.constructFrom arma una factura sin respuesta HTTP", () => {
  const invoice = Invoice.constructFrom({ object: "invoice", id: INVOICE_ID, status: "issued" });
  assert.equal(invoice.constructor, Invoice);
  assert.equal(invoice.status, "issued");
  assert.equal(invoice.lastResponse, null);
  // Sin object, constructFrom igual arma la clase que lo llama.
  assert.equal(Invoice.constructFrom({ id: INVOICE_ID }).constructor, Invoice);
});

// --- Merchants --------------------------------------------------------------------------------

// Las 8 claves de un merchant, en el orden en que las manda la API.
const MERCHANT_KEYS = [
  "id",
  "object",
  "name",
  "descriptor",
  "tax_id",
  "status",
  "deactivated_by",
  "created_at",
];

// Las 19 claves de un pago con la clave secreta (y en los webhooks payment.*), con merchant justo
// después de payer.
const PAYMENT_KEYS = [
  "id",
  "object",
  "status",
  "amount",
  "amount_received",
  "currency",
  "description",
  "external_reference",
  "bank_transfer",
  "checkout_url",
  "return_url",
  "payer",
  "merchant",
  "failure_code",
  "metadata",
  "expires_at",
  "paid_at",
  "refunded_at",
  "created_at",
];

test("un merchant es su clase, con acceso por propiedad", () => {
  const merchant = convert(MERCHANT_ACTIVE);
  assert.equal(merchant.constructor, Merchant);
  assert.equal(Merchant.OBJECT_NAME, "merchant");
  assert.equal(merchant instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(merchant.id, MERCHANT_ID);
  assert.equal(merchant.descriptor, "PANADERIA EJEMPLO");
  assert.equal(merchant.status, "active");
  assert.equal(merchant.deactivated_by, null);
  const inactive = convert(MERCHANT_INACTIVE);
  assert.deepEqual([inactive.status, inactive.deactivated_by], ["inactive", "account"]);
  const byRaya = convert(MERCHANT_DEACTIVATED_BY_RAYA);
  assert.deepEqual([byRaya.status, byRaya.deactivated_by], ["inactive", "raya"]);
});

test("un merchant queda como el JSON crudo y en su orden (8 claves)", () => {
  assert.equal(MERCHANT_KEYS.length, 8);
  for (const fixture of [
    MERCHANT_ACTIVE,
    MERCHANT_UPDATED,
    MERCHANT_INACTIVE,
    MERCHANT_DEACTIVATED_BY_RAYA,
    MERCHANT_OTHER_INACTIVE,
  ]) {
    const merchant = convert(fixture);
    assert.deepEqual(JSON.parse(JSON.stringify(merchant)), fixture);
    assert.deepEqual(merchant.toJSON(), fixture);
    assert.deepEqual({ ...merchant }, fixture);
    assert.deepEqual(Object.keys(merchant), MERCHANT_KEYS);
  }
});

test("un merchant conserva los campos desconocidos, y sus métodos no son campos", () => {
  const merchant = convert({
    ...MERCHANT_ACTIVE,
    external_reference: "cliente-8812",
    otro: [{ object: "algo_nuevo", x: 2 }],
  });
  assert.equal(merchant.constructor, Merchant);
  assert.equal(merchant.external_reference, "cliente-8812");
  assert.equal(merchant.otro[0].constructor, RayaObject);
  assert.equal(merchant.otro[0].x, 2);
  // update, deactivate y reactivate son de la clase: ni el JSON ni el spread los traen.
  for (const method of ["update", "deactivate", "reactivate"]) {
    assert.equal(typeof merchant[method], "function", method);
    assert.equal(Object.hasOwn(merchant, method), false, method);
  }
  assert.deepEqual(Object.keys(merchant), [...MERCHANT_KEYS, "external_reference", "otro"]);
});

test("console.log de un merchant muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const shown = util.inspect(convert(MERCHANT_ACTIVE));
  assert.ok(shown.startsWith("Merchant {"));
  assert.match(shown, /descriptor: 'PANADERIA EJEMPLO'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
});

test("una lista de merchants hidrata cada elemento con su clase", () => {
  const page = convert(MERCHANT_LIST);
  assert.equal(page.constructor, ListObject);
  assert.deepEqual(
    [...page].map((merchant: Merchant) => merchant.constructor),
    [Merchant, Merchant],
  );
  assert.deepEqual(JSON.parse(JSON.stringify(page)), MERCHANT_LIST);
});

test("Merchant.constructFrom arma un merchant sin respuesta HTTP", () => {
  const merchant = Merchant.constructFrom({
    object: "merchant",
    id: MERCHANT_ID,
    status: "active",
  });
  assert.equal(merchant.constructor, Merchant);
  assert.equal(merchant.status, "active");
  assert.equal(merchant.lastResponse, null);
  // Sin object, constructFrom igual arma la clase que lo llama.
  assert.equal(Merchant.constructFrom({ id: MERCHANT_ID }).constructor, Merchant);
});

test("un pago trae merchant justo después de payer: las 19 claves en el orden de la API", () => {
  // Un pago de monto abierto no suma claves: amount va en su lugar, en null hasta que se paga.
  for (const fixture of [
    PAYMENT_PENDING,
    PAYMENT_SUCCEEDED,
    PAYMENT_WITH_MERCHANT,
    PAYMENT_OPEN_PENDING,
    PAYMENT_OPEN_SUCCEEDED,
    SANDBOX_PAYMENT_SUCCEEDED,
    SANDBOX_PAYMENT_WITH_MERCHANT,
  ]) {
    assert.deepEqual(Object.keys(fixture), PAYMENT_KEYS);
    const payment = convert(fixture);
    assert.equal(payment.constructor, Payment);
    assert.deepEqual(Object.keys(payment), PAYMENT_KEYS);
    assert.deepEqual(payment.toJSON(), fixture);
  }
  // Un id (un string), no un objeto: no se hidrata.
  assert.equal(convert(PAYMENT_WITH_MERCHANT).merchant, MERCHANT_ID);
  assert.equal(convert(PAYMENT_PENDING).merchant, null);
  // amount queda como vino: null en un pago de monto abierto pendiente, un number después.
  assert.equal(convert(PAYMENT_OPEN_PENDING).amount, null);
  assert.equal(typeof convert(PAYMENT_OPEN_SUCCEEDED).amount, "number");
});

test("un pago de antes de que existiera merchant se arma igual, sin la clave", () => {
  // El replay de una Idempotency-Key vieja o un webhook reenviado: el body es el que se guardó.
  const payment = convert(PAYMENT_SUCCEEDED_WITHOUT_MERCHANT);
  assert.equal(payment.constructor, Payment);
  assert.equal(payment.merchant, undefined);
  assert.equal(Object.hasOwn(payment, "merchant"), false);
  assert.equal(payment.merchant ?? null, null);
  assert.deepEqual(
    Object.keys(payment),
    PAYMENT_KEYS.filter((key) => key !== "merchant"),
  );
  assert.deepEqual(payment.toJSON(), PAYMENT_SUCCEEDED_WITHOUT_MERCHANT);
  // El evento de antes de livemode tampoco lo trae.
  const event = Event.constructFrom(EVENT_PAYMENT_SUCCEEDED);
  assert.ok(event.data.object instanceof Payment);
  assert.equal(Object.hasOwn(event.data.object, "merchant"), false);
});

test("user.merchant (el negocio de la cuenta conectada, sin object) no es un Merchant", () => {
  const user = convert(USER);
  assert.equal(user.constructor, User);
  assert.equal(Object.getPrototypeOf(user.merchant), Object.prototype);
  assert.equal(user.merchant instanceof Merchant, false);
  assert.deepEqual(user.toJSON(), USER);
});

// --- Links de pago ----------------------------------------------------------------------------

// Las 10 claves de un producto, en el orden de la API.
const PRODUCT_KEYS = [
  "id",
  "object",
  "status",
  "name",
  "description",
  "unit_price",
  "currency",
  "image_url",
  "created_at",
  "archived_at",
];

// Las 19 claves de un link de pago, en el orden de la API.
const PAYMENT_LINK_KEYS = [
  "id",
  "object",
  "status",
  "title",
  "checkout_url",
  "open_amount",
  "items",
  "currency",
  "promotion",
  "recurring",
  "max_quantity",
  "max_payments",
  "collect",
  "after_payment",
  "sold_out",
  "paid_count",
  "paid_amount",
  "created_at",
  "deactivated_at",
];

const PAYMENT_LINKS = [
  PAYMENT_LINK,
  PAYMENT_LINK_INACTIVE,
  PAYMENT_LINK_ORDER,
  PAYMENT_LINK_SUBSCRIPTION,
  PAYMENT_LINK_OPEN_AMOUNT,
];

test("un producto es su clase, con acceso por propiedad y sus null", () => {
  const product = convert(PRODUCT);
  assert.equal(product.constructor, Product);
  assert.equal(Product.OBJECT_NAME, "product");
  assert.equal(product instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(product.id, PRODUCT_ID);
  assert.equal(product.unit_price, 15000);
  assert.equal(product.currency, "ARS");
  assert.deepEqual(
    [product.status, product.image_url, product.archived_at],
    ["active", null, null],
  );
  // La imagen, cuando la procesamos: una URL de nuestro CDN.
  assert.match(convert(PRODUCT_WITH_IMAGE).image_url, /^https:\/\/cdn\.raya\.cash\//);
  const archived = convert(PRODUCT_ARCHIVED);
  assert.deepEqual(
    [archived.status, archived.description, archived.unit_price, archived.archived_at],
    ["archived", null, 15000.5, "2026-12-24T12:00:00Z"],
  );
});

test("un producto queda como el JSON crudo y en su orden (10 claves)", () => {
  assert.equal(PRODUCT_KEYS.length, 10);
  for (const fixture of [PRODUCT, PRODUCT_WITH_IMAGE, PRODUCT_ARCHIVED]) {
    assert.deepEqual(Object.keys(fixture), PRODUCT_KEYS);
    const product = convert(fixture);
    assert.equal(JSON.stringify(product), JSON.stringify(fixture));
    assert.deepEqual(product.toJSON(), fixture);
    assert.deepEqual({ ...product }, fixture);
    assert.deepEqual(Object.keys(product), PRODUCT_KEYS);
  }
});

test("un link de pago es su clase, con acceso por propiedad", () => {
  const link = convert(PAYMENT_LINK);
  assert.equal(link.constructor, PaymentLink);
  assert.equal(PaymentLink.OBJECT_NAME, "payment_link");
  assert.equal(link instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(link.id, PAYMENT_LINK_ID);
  assert.equal(link.checkout_url, PAYMENT_LINK_CHECKOUT_URL);
  assert.deepEqual(
    [link.status, link.open_amount, link.recurring, link.max_quantity, link.sold_out],
    ["active", false, false, 10, false],
  );
  // Sin promoción, sin tope y sin eliminar: null.
  assert.deepEqual([link.promotion, link.max_payments, link.deactivated_at], [null, null, null]);
  // Eliminado: la misma checkout_url.
  const inactive = convert(PAYMENT_LINK_INACTIVE);
  assert.deepEqual(
    [inactive.status, inactive.deactivated_at, inactive.checkout_url],
    ["inactive", "2026-12-24T12:00:00Z", PAYMENT_LINK_CHECKOUT_URL],
  );
});

test("un link de pago queda como el JSON crudo y en su orden (19 claves)", () => {
  assert.equal(PAYMENT_LINK_KEYS.length, 19);
  for (const fixture of PAYMENT_LINKS) {
    assert.deepEqual(Object.keys(fixture), PAYMENT_LINK_KEYS);
    const link = convert(fixture);
    // Byte a byte: también el orden de las claves de lo que va adentro.
    assert.equal(JSON.stringify(link), JSON.stringify(fixture));
    assert.deepEqual(link.toJSON(), fixture);
    assert.deepEqual({ ...link }, fixture);
    assert.deepEqual(Object.keys(link), PAYMENT_LINK_KEYS);
  }
});

test("los ítems, collect, after_payment y promotion de un link son objetos comunes", () => {
  const link = convert(PAYMENT_LINK_SUBSCRIPTION);
  assert.ok(Array.isArray(link.items));
  assert.equal(link.items.length, 2);
  for (const item of link.items) {
    assert.equal(Object.getPrototypeOf(item), Object.prototype);
    assert.deepEqual(Object.keys(item), [
      "id",
      "product",
      "name",
      "description",
      "unit_price",
      "image_url",
    ]);
  }
  assert.deepEqual(
    link.items.map((item: PaymentLink.Item) => [item.name, item.unit_price]),
    [
      ["Club de vinos", 30000],
      ["Club de cafés", 18000],
    ],
  );
  for (const [value, expected] of [
    [link.promotion, { name: "3x2", buy: 3, pay: 2 }],
    [link.collect, { email: true, dni: true, dni_each: false, phone: false, address: false }],
    [link.after_payment, { type: "message", message: "¡Bienvenido al club!", url: null }],
  ]) {
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assert.equal(value instanceof RayaObject, false);
    assert.deepEqual(value, expected);
    assert.deepEqual(Object.keys(value), Object.keys(expected));
  }
  assert.deepEqual([link.recurring, link.paid_count, link.paid_amount], [true, 12, 372000]);
});

test("los null de un link: un ítem suelto no tiene product, y promotion es null si no hay", () => {
  const order = convert(PAYMENT_LINK_ORDER);
  assert.equal(order.promotion, null);
  const [item] = order.items;
  assert.deepEqual([item.product, item.image_url], [null, null]);
  assert.deepEqual(
    [item.name, item.description, item.unit_price],
    ["Pedido 1042", "3 remeras y envío", 48500.5],
  );
  assert.deepEqual([order.max_quantity, order.max_payments], [1, 1]);
  assert.deepEqual(order.after_payment, {
    type: "redirect",
    message: null,
    url: "https://tienda.example.com/pedidos/1042",
  });
  // El de un producto trae su id, no el Product: no se hidrata.
  const [listed] = convert(PAYMENT_LINK).items;
  assert.deepEqual([listed.id, listed.product], [PAYMENT_LINK_ITEM_ID, PRODUCT_ID]);
  // Uno de monto abierto no tiene ítems: [], nunca null.
  const open = convert(PAYMENT_LINK_OPEN_AMOUNT);
  assert.equal(open.open_amount, true);
  assert.deepEqual(open.items, []);
  assert.equal(open.promotion, null);
});

test("un producto y un link conservan los campos desconocidos, y sus métodos no son campos", () => {
  const extra = { campo_nuevo: "x", otro: [{ object: "algo_nuevo", x: 2 }] };
  for (const [fixture, cls, keys, methods] of [
    [PRODUCT, Product, PRODUCT_KEYS, ["update"]],
    [PAYMENT_LINK, PaymentLink, PAYMENT_LINK_KEYS, ["update", "delete", "listPayments"]],
  ] as const) {
    const obj = convert({ ...fixture, ...extra });
    assert.equal(obj.constructor, cls);
    assert.equal(obj.campo_nuevo, "x");
    assert.equal(obj.otro[0].constructor, RayaObject);
    assert.equal(obj.otro[0].x, 2);
    // Los métodos son de la clase: ni el JSON ni el spread los traen.
    for (const method of methods) {
      assert.equal(typeof obj[method], "function", method);
      assert.equal(Object.hasOwn(obj, method), false, method);
    }
    assert.deepEqual(Object.keys(obj), [...keys, "campo_nuevo", "otro"]);
  }
  // También adentro de un ítem, y un status que el SDK no conoce pasa tal cual.
  const link = convert({
    ...PAYMENT_LINK,
    status: "paused",
    items: [{ ...PAYMENT_LINK.items[0], stock: 4 }],
  });
  assert.equal(link.constructor, PaymentLink);
  assert.equal(link.status, "paused");
  assert.equal(link.items[0].stock, 4);
});

test("console.log de un producto y de un link muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const product = util.inspect(convert(PRODUCT));
  assert.ok(product.startsWith("Product {"));
  assert.match(product, /name: 'Remera negra'/);
  const link = util.inspect(convert(PAYMENT_LINK));
  assert.ok(link.startsWith("PaymentLink {"));
  assert.match(link, /checkout_url: 'https:\/\/checkout\.raya\.cash\/abcdefghjkmn'/);
  for (const shown of [product, link]) assert.doesNotMatch(shown, /lastResponse|requestor/);
});

test("una lista de productos, una de links y una de los pagos de un link hidratan cada elemento", () => {
  const list = (data: unknown[]) => ({ object: "list", data, has_more: false, next_cursor: null });
  for (const [fixture, cls, length] of [
    [list([PRODUCT, PRODUCT_ARCHIVED]), Product, 2],
    [list(PAYMENT_LINKS), PaymentLink, 5],
    [linkPaymentPage(["a", "b", "c"], null), Payment, 3], // los pagos de un link son Payment
  ] as const) {
    const page = convert(fixture);
    assert.equal(page.constructor, ListObject);
    assert.deepEqual(
      [...page].map((item: RayaObject) => item.constructor),
      Array.from({ length }, () => cls),
    );
    assert.deepEqual(JSON.parse(JSON.stringify(page)), fixture);
  }
});

test("un pago de un link es un Payment como cualquiera: su metadata dice de qué link y qué ítem es", () => {
  assert.deepEqual(Object.keys(LINK_PAYMENT), PAYMENT_KEYS);
  const payment = convert(LINK_PAYMENT);
  assert.equal(payment.constructor, Payment);
  assert.deepEqual(payment.metadata, LINK_PAYMENT_METADATA);
  assert.deepEqual(payment.metadata, {
    payment_link: PAYMENT_LINK_ID,
    item: PAYMENT_LINK_ITEM_ID,
    quantity: 1, // un número, no un texto
  });
  assert.equal(Object.getPrototypeOf(payment.metadata), Object.prototype);
  // El evento es el payment.succeeded de siempre.
  const event = Event.constructFrom({
    ...EVENT_PAYMENT_SUCCEEDED,
    data: { object: LINK_PAYMENT },
  });
  assert.equal(event.type, "payment.succeeded");
  assert.ok(event.data.object instanceof Payment);
  assert.equal(event.data.object.metadata.payment_link, PAYMENT_LINK_ID);
  assert.equal(Number(event.data.object.metadata.quantity), 1);
});

test("Product.constructFrom y PaymentLink.constructFrom arman el objeto sin respuesta HTTP", () => {
  const product = Product.constructFrom(PRODUCT);
  assert.equal(product.constructor, Product);
  assert.equal(product.lastResponse, null);
  const link = PaymentLink.constructFrom(PAYMENT_LINK_ORDER);
  assert.equal(link.constructor, PaymentLink);
  assert.equal(link.items[0]?.product, null);
  assert.equal(link.lastResponse, null);
  // Sin object, constructFrom igual arma la clase que lo llama.
  assert.equal(Product.constructFrom({ id: PRODUCT_ID }).constructor, Product);
  assert.equal(PaymentLink.constructFrom({ id: PAYMENT_LINK_ID }).constructor, PaymentLink);
});

// --- Cuentas dedicadas ------------------------------------------------------------------------

// Las 15 claves de una cuenta dedicada, en el orden de la API: sin id (la identifica su cvu),
// single_use justo después de amount y expires_at justo después de created_at.
const DEDICATED_ACCOUNT_KEYS = [
  "cvu",
  "object",
  "alias",
  "holder_name",
  "status",
  "amount",
  "single_use",
  "currency",
  "description",
  "external_reference",
  "metadata",
  "created_at",
  "expires_at",
  "closed_at",
  "closed_by",
];

// Las 13 claves de una transferencia a una cuenta dedicada, en el orden de la API.
const DEDICATED_TRANSFER_KEYS = [
  "id",
  "object",
  "dedicated_account",
  "status",
  "amount",
  "currency",
  "payer",
  "reference",
  "external_reference",
  "metadata",
  "return_reason",
  "created_at",
  "returned_at",
];

test("una cuenta dedicada es su clase, con acceso por propiedad", () => {
  const account = convert(DEDICATED_ACCOUNT_ACTIVE);
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(DedicatedAccount.OBJECT_NAME, "dedicated_account");
  assert.equal(account instanceof RayaObject, true); // sin assert.ok: el instanceof achicaría el any
  assert.equal(account.cvu, DEDICATED_ACCOUNT_CVU);
  assert.equal(account.id, undefined);
  assert.equal(account.alias, "cliente_ejemplo_8812");
  assert.equal(account.status, "active");
  assert.equal(account.amount, 45000);
  assert.equal(account.single_use, false);
  assert.equal(account.closed_by, null);
  const closed = convert(DEDICATED_ACCOUNT_CLOSED);
  assert.deepEqual([closed.status, closed.closed_by], ["closed", "account"]);
  const byRaya = convert(DEDICATED_ACCOUNT_CLOSED_BY_RAYA);
  assert.deepEqual([byRaya.status, byRaya.closed_by], ["closed", "raya"]);
  const any = convert(DEDICATED_ACCOUNT_ANY_AMOUNT);
  assert.deepEqual([any.amount, any.alias, any.single_use], [null, null, false]);
});

test("una cuenta dedicada de un solo uso: single_use en true y, ya usada, closed_by en single_use", () => {
  // Recién creada sigue active, con closed_at y closed_by en null.
  const fresh = convert(DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE);
  assert.equal(fresh.constructor, DedicatedAccount);
  assert.deepEqual(
    [fresh.cvu, fresh.single_use, fresh.status, fresh.closed_at, fresh.closed_by],
    [DEDICATED_ACCOUNT_SINGLE_USE_CVU, true, "active", null, null],
  );
  // Con la primera transferencia que aceptamos la cerramos sola: closed_at es cuándo la aceptamos.
  const used = convert(DEDICATED_ACCOUNT_SINGLE_USE_USED);
  assert.equal(used.constructor, DedicatedAccount);
  assert.deepEqual(
    [used.single_use, used.status, used.closed_at, used.closed_by],
    [true, "closed", "2026-10-24T16:45:09Z", "single_use"],
  );
  assert.deepEqual(
    [used.amount, used.alias, used.external_reference, used.metadata],
    [45000, "cliente_ejemplo_9031", "cliente-9031", { cliente_id: "9031" }],
  );
  // single_use es un boolean, nunca null: el false de una común viaja tal cual al JSON.
  assert.equal(JSON.parse(JSON.stringify(convert(DEDICATED_ACCOUNT_ACTIVE))).single_use, false);
});

test("closed_by es un string abierto: un valor que el SDK no conoce pasa tal cual", () => {
  const account = convert({ ...DEDICATED_ACCOUNT_CLOSED, closed_by: "otro_motivo" });
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(account.closed_by, "otro_motivo");
  assert.deepEqual(Object.keys(account), DEDICATED_ACCOUNT_KEYS);
});

test("expires_at: null en una cuenta sin vencimiento, o hasta cuándo el CVU es de esa cuenta", () => {
  const account = convert(DEDICATED_ACCOUNT_ACTIVE);
  assert.equal(account.expires_at, null);
  assert.equal(JSON.parse(JSON.stringify(account)).expires_at, null); // null, no ausente
  // De un negocio con vencimiento: una fecha, tal como vino.
  const expiresAt = "2026-11-23T13:05:12Z";
  const fixture = { ...DEDICATED_ACCOUNT_ACTIVE, expires_at: expiresAt };
  const dated = convert(fixture);
  assert.equal(dated.constructor, DedicatedAccount);
  assert.equal(dated.expires_at, expiresAt);
  assert.deepEqual(dated.toJSON(), fixture);
  assert.deepEqual(Object.keys(dated), DEDICATED_ACCOUNT_KEYS);
  // Vencida: la cerramos, con closed_by en expired.
  const expired = convert({
    ...fixture,
    status: "closed",
    closed_at: expiresAt,
    closed_by: "expired",
  });
  assert.deepEqual(
    [expired.status, expired.expires_at, expired.closed_at, expired.closed_by],
    ["closed", expiresAt, expiresAt, "expired"],
  );
  // Un webhook reenviado de antes de que existiera el campo se arma igual, sin la clave.
  const { expires_at: _, ...before } = DEDICATED_ACCOUNT_ACTIVE;
  const old = convert(before);
  assert.equal(old.constructor, DedicatedAccount);
  assert.equal(Object.hasOwn(old, "expires_at"), false);
});

test("una cuenta dedicada queda como el JSON crudo y en su orden (15 claves, sin id)", () => {
  assert.equal(DEDICATED_ACCOUNT_KEYS.length, 15);
  for (const fixture of [
    DEDICATED_ACCOUNT_ACTIVE,
    DEDICATED_ACCOUNT_CLOSED,
    DEDICATED_ACCOUNT_CLOSED_BY_RAYA,
    DEDICATED_ACCOUNT_ANY_AMOUNT,
    DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE,
    DEDICATED_ACCOUNT_SINGLE_USE_USED,
  ]) {
    assert.deepEqual(Object.keys(fixture), DEDICATED_ACCOUNT_KEYS);
    const account = convert(fixture);
    assert.deepEqual(JSON.parse(JSON.stringify(account)), fixture);
    assert.deepEqual(account.toJSON(), fixture);
    assert.deepEqual({ ...account, metadata: { ...account.metadata } }, fixture);
    assert.deepEqual(Object.keys(account), DEDICATED_ACCOUNT_KEYS);
  }
});

test("las claves de la metadata de una cuenta dedicada son tuyas: nunca se convierten", () => {
  const metadata = { object: "payment", cliente_id: "8812" };
  for (const fixture of [DEDICATED_ACCOUNT_ACTIVE, DEDICATED_TRANSFER_RECEIVED]) {
    const obj = convert({ ...fixture, metadata });
    assert.equal(Object.getPrototypeOf(obj.metadata), Object.prototype);
    assert.equal(obj.metadata instanceof Payment, false);
    assert.deepEqual(obj.metadata, metadata);
  }
});

test("una cuenta dedicada conserva los campos desconocidos, y close no es un campo", () => {
  const account = convert({
    ...DEDICATED_ACCOUNT_ACTIVE,
    campo_nuevo: "x",
    otro: [{ object: "algo_nuevo", x: 2 }],
  });
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(account.campo_nuevo, "x");
  assert.equal(account.otro[0].constructor, RayaObject);
  assert.equal(account.otro[0].x, 2);
  // close es de la clase: ni el JSON ni el spread lo traen.
  assert.equal(typeof account.close, "function");
  assert.equal(Object.hasOwn(account, "close"), false);
  assert.deepEqual(Object.keys(account), [...DEDICATED_ACCOUNT_KEYS, "campo_nuevo", "otro"]);
});

test("console.log de una cuenta dedicada muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const shown = util.inspect(convert(DEDICATED_ACCOUNT_ACTIVE));
  assert.ok(shown.startsWith("DedicatedAccount {"));
  assert.match(shown, /cvu: '0000123360268641645335'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
});

test("una transferencia a una cuenta dedicada es su clase (el object lleva un punto), con payer plano", () => {
  for (const fixture of [DEDICATED_TRANSFER_RECEIVED, DEDICATED_TRANSFER_RETURNED]) {
    assert.deepEqual(Object.keys(fixture), DEDICATED_TRANSFER_KEYS);
    const transfer = convert(fixture);
    assert.equal(transfer.constructor, DedicatedAccountTransfer);
    assert.equal(DedicatedAccountTransfer.OBJECT_NAME, "dedicated_account.transfer");
    assert.equal(transfer.dedicated_account, DEDICATED_ACCOUNT_CVU);
    assert.equal(Object.getPrototypeOf(transfer.payer), Object.prototype);
    assert.deepEqual(Object.keys(transfer.payer), ["name", "tax_id", "account"]);
    assert.equal(Object.getPrototypeOf(transfer.metadata), Object.prototype);
    assert.deepEqual(transfer.toJSON(), fixture);
    assert.deepEqual(Object.keys(transfer), DEDICATED_TRANSFER_KEYS);
    assert.ok(util.inspect(transfer).startsWith("DedicatedAccountTransfer {"));
  }
  const received = convert(DEDICATED_TRANSFER_RECEIVED);
  assert.deepEqual(
    [received.id, received.status, received.return_reason, received.returned_at],
    [DEDICATED_TRANSFER_RECEIVED_ID, "received", null, null],
  );
  const returned = convert(DEDICATED_TRANSFER_RETURNED);
  assert.deepEqual(
    [returned.status, returned.amount, returned.return_reason, returned.returned_at],
    ["returned", 40000, "amount_mismatch", "2026-10-24T15:04:12Z"],
  );
});

test("una transferencia sin importe legible ni datos de quien paga: amount y payer en null", () => {
  // amount_not_supported: un importe que no pudimos leer llega en null, y payer puede faltar.
  const fixture = {
    ...DEDICATED_TRANSFER_RETURNED,
    amount: null,
    payer: null,
    reference: null,
    return_reason: "amount_not_supported",
  };
  const transfer = convert(fixture);
  assert.equal(transfer.constructor, DedicatedAccountTransfer);
  assert.deepEqual([transfer.amount, transfer.payer, transfer.reference], [null, null, null]);
  assert.deepEqual(transfer.toJSON(), fixture);
  // Cada dato de quien paga también puede venir en null.
  const partial = convert({
    ...DEDICATED_TRANSFER_RECEIVED,
    payer: { name: null, tax_id: null, account: "x" },
  });
  assert.deepEqual(partial.payer, { name: null, tax_id: null, account: "x" });
});

test("un evento dedicated_account.* hidrata su objeto: DedicatedAccount o DedicatedAccountTransfer", () => {
  for (const [fixture, cls] of [
    [EVENT_DEDICATED_ACCOUNT_CREATED, DedicatedAccount],
    [EVENT_DEDICATED_TRANSFER_RECEIVED, DedicatedAccountTransfer],
    [EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE, DedicatedAccount],
  ] as const) {
    const event = Event.constructFrom(fixture);
    assert.equal(event.constructor, Event);
    assert.equal(event.type, fixture.type);
    assert.equal(event.livemode, true);
    assert.equal(event.data.object.constructor, cls);
    assert.deepEqual(JSON.parse(JSON.stringify(event)), fixture);
  }
});

test("DedicatedAccount.constructFrom y DedicatedAccountTransfer.constructFrom arman el objeto sin respuesta HTTP", () => {
  const account = DedicatedAccount.constructFrom({
    object: "dedicated_account",
    cvu: DEDICATED_ACCOUNT_CVU,
    status: "active",
  });
  assert.equal(account.constructor, DedicatedAccount);
  assert.equal(account.status, "active");
  assert.equal(account.lastResponse, null);
  // Sin object, constructFrom igual arma la clase que lo llama.
  assert.equal(
    DedicatedAccount.constructFrom({ cvu: DEDICATED_ACCOUNT_CVU }).constructor,
    DedicatedAccount,
  );
  const transfer = DedicatedAccountTransfer.constructFrom(DEDICATED_TRANSFER_RECEIVED);
  assert.equal(transfer.constructor, DedicatedAccountTransfer);
  assert.equal(transfer.payer?.name, "Juan Ejemplo");
  assert.equal(transfer.lastResponse, null);
});

// --- Conciliación -----------------------------------------------------------------------------

// Las 8 claves de una conciliación, en el orden de la API: sin id (no se guarda nada), con object
// primero.
const RECONCILIATION_KEYS = [
  "object",
  "coelsa_id",
  "status",
  "destination",
  "dedicated_account",
  "transfer",
  "listed",
  "returned",
];

test("una conciliación es su clase, con sus 8 claves en el orden de la API", () => {
  assert.equal(Reconciliation.OBJECT_NAME, "reconciliation");
  assert.equal(RECONCILIATION_KEYS.length, 8);
  for (const fixture of Object.values(RECONCILIATIONS)) {
    assert.deepEqual(Object.keys(fixture), RECONCILIATION_KEYS);
    const reconciliation = convert(fixture);
    assert.equal(reconciliation.constructor, Reconciliation);
    assert.equal(reconciliation instanceof RayaObject, true); // sin assert.ok: achicaría el any
    assert.equal(reconciliation.id, undefined);
    assert.deepEqual(JSON.parse(JSON.stringify(reconciliation)), fixture);
    assert.deepEqual(reconciliation.toJSON(), fixture);
    assert.deepEqual(Object.keys(reconciliation), RECONCILIATION_KEYS);
    assert.match(reconciliation.coelsa_id, /^[A-Z0-9]{22}$/);
  }
});

test("listed es el objeto donde ya está la transferencia, en su clase: Payment, Transfer o DedicatedAccountTransfer", () => {
  for (const [fixture, cls] of [
    [RECONCILIATION_LISTED_PAYMENT, Payment],
    [RECONCILIATION_LISTED_ACCOUNT, Transfer],
    [RECONCILIATION_LISTED_DEDICATED_ACCOUNT, DedicatedAccountTransfer],
  ] as const) {
    const reconciliation = convert(fixture);
    assert.equal(reconciliation.status, "listed");
    assert.equal(reconciliation.listed.constructor, cls);
    assert.deepEqual(reconciliation.listed.toJSON(), fixture.listed);
    assert.deepEqual(Object.keys(reconciliation.listed), Object.keys(fixture.listed));
    // Sus sub-objetos quedan como siempre: la metadata (y lo demás sin object), plano.
    if ("metadata" in fixture.listed) {
      assert.equal(Object.getPrototypeOf(reconciliation.listed.metadata), Object.prototype);
    }
    assert.deepEqual([reconciliation.transfer, reconciliation.returned], [null, null]);
  }
  // Son los mismos objetos de los demás ejemplos de la referencia: el pago pagado, la
  // transferencia aceptada por una cuenta dedicada y el depósito (con taxes, que suma la API).
  assert.deepEqual(RECONCILIATION_LISTED_PAYMENT.listed, PAYMENT_SUCCEEDED);
  assert.deepEqual(
    Object.keys(RECONCILIATION_LISTED_PAYMENT.listed),
    Object.keys(PAYMENT_SUCCEEDED),
  );
  assert.deepEqual(RECONCILIATION_LISTED_DEDICATED_ACCOUNT.listed, DEDICATED_TRANSFER_RECEIVED);
  assert.deepEqual(
    Object.keys(RECONCILIATION_LISTED_DEDICATED_ACCOUNT.listed),
    Object.keys(DEDICATED_TRANSFER_RECEIVED),
  );
  const { taxes, ...deposit } = RECONCILIATION_LISTED_ACCOUNT.listed;
  assert.deepEqual(taxes, []);
  assert.deepEqual(deposit, TRANSFER_INBOUND);
  // El COELSA ID es el reference de la Transfer y de la DedicatedAccountTransfer.
  for (const fixture of [RECONCILIATION_LISTED_ACCOUNT, RECONCILIATION_LISTED_DEDICATED_ACCOUNT]) {
    assert.equal(fixture.listed.reference, fixture.coelsa_id);
  }
  // En una cuenta dedicada, dedicated_account es el CVU de su cuenta, también en el objeto.
  const dedicated = convert(RECONCILIATION_LISTED_DEDICATED_ACCOUNT);
  assert.equal(dedicated.dedicated_account, DEDICATED_ACCOUNT_CVU);
  assert.equal(dedicated.listed.dedicated_account, DEDICATED_ACCOUNT_CVU);
});

test("transfer y returned no tienen object: quedan como objetos comunes", () => {
  for (const fixture of [
    RECONCILIATION_RECEIVED_PAYMENT,
    RECONCILIATION_RECEIVED_DEDICATED_ACCOUNT,
    RECONCILIATION_RETURNED_PAYMENT,
  ]) {
    const reconciliation = convert(fixture);
    assert.equal(Object.getPrototypeOf(reconciliation.transfer), Object.prototype);
    assert.deepEqual(Object.keys(reconciliation.transfer), ["amount", "created_at", "payer_name"]);
    assert.equal(typeof reconciliation.transfer.amount, "number");
    assert.equal(reconciliation.listed, null);
  }
  const returned = convert(RECONCILIATION_RETURNED_PAYMENT);
  assert.equal(Object.getPrototypeOf(returned.returned), Object.prototype);
  assert.deepEqual(Object.keys(returned.returned), ["status", "reason", "returned_at"]);
  assert.deepEqual(
    [returned.returned.status, returned.returned.reason, returned.returned.returned_at],
    ["returned", "expired_unpaid", "2026-10-25T15:40:03Z"],
  );
  // Cada dato de la transferencia puede llegar en null (no lo pudimos leer).
  const unreadable = convert({
    ...RECONCILIATION_RECEIVED_PAYMENT,
    status: "support",
    transfer: { amount: null, created_at: null, payer_name: null },
  });
  assert.deepEqual(unreadable.transfer, { amount: null, created_at: null, payer_name: null });
});

test("not_found trae todo en null salvo object, coelsa_id y status", () => {
  const reconciliation = convert(RECONCILIATION_NOT_FOUND);
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.deepEqual(
    RECONCILIATION_KEYS.slice(3).map((key) => reconciliation[key]),
    [null, null, null, null, null],
  );
  assert.deepEqual(
    [reconciliation.object, reconciliation.coelsa_id, reconciliation.status],
    ["reconciliation", "Z9X8C7V6B5N4M3L2K1J0HG", "not_found"],
  );
});

test("una conciliación conserva los campos y los valores que el SDK no conoce", () => {
  const reconciliation = convert({
    ...RECONCILIATION_LISTED_ACCOUNT,
    status: "otro_estado",
    destination: "otro_destino",
    campo_nuevo: "x",
    otro: [{ object: "algo_nuevo", x: 2 }],
  });
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.deepEqual(
    [reconciliation.status, reconciliation.destination],
    ["otro_estado", "otro_destino"],
  );
  assert.equal(reconciliation.campo_nuevo, "x");
  assert.equal(reconciliation.otro[0].constructor, RayaObject);
  assert.deepEqual(Object.keys(reconciliation), [...RECONCILIATION_KEYS, "campo_nuevo", "otro"]);
  // Un listed con un object que el SDK no conoce (o con uno que conoce de otro producto) es su
  // clase o RayaObject: listed sale siempre de su object.
  const unknown = convert({
    ...RECONCILIATION_LISTED_PAYMENT,
    listed: { object: "algo_nuevo", id: "x" },
  });
  assert.equal(unknown.listed.constructor, RayaObject);
  const order = convert({ ...RECONCILIATION_LISTED_PAYMENT, listed: ORDER_SUCCEEDED });
  assert.equal(order.listed.constructor, ConnectOrder);
  // listed en null también en listed: está registrada, pero sin un objeto en esta API.
  const bare = convert({ ...RECONCILIATION_LISTED_ACCOUNT, listed: null });
  assert.deepEqual([bare.status, bare.listed], ["listed", null]);
});

test("console.log de una conciliación muestra la clase y los campos, no el cliente ni la respuesta", () => {
  const shown = util.inspect(convert(RECONCILIATION_RECEIVED_PAYMENT));
  assert.ok(shown.startsWith("Reconciliation {"));
  assert.match(shown, /coelsa_id: 'M8R2T5W1Z4C7F0H3K6N9PQ'/);
  assert.doesNotMatch(shown, /lastResponse|requestor/);
});

test("Reconciliation.constructFrom arma la conciliación (y su listed) sin respuesta HTTP", () => {
  const reconciliation = Reconciliation.constructFrom(RECONCILIATION_LISTED_PAYMENT);
  assert.equal(reconciliation.constructor, Reconciliation);
  assert.equal(reconciliation.lastResponse, null);
  assert.ok(reconciliation.listed instanceof Payment);
  assert.equal(reconciliation.listed.lastResponse, null);
  // Sin object, constructFrom igual arma la clase que lo llama.
  assert.equal(
    Reconciliation.constructFrom({ coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG", status: "not_found" })
      .constructor,
    Reconciliation,
  );
});

// --- Sandbox ----------------------------------------------------------------------------------

test("un evento de un sandbox trae livemode en false, en su lugar del sobre", () => {
  const event = Event.constructFrom(EVENT_SANDBOX_PAYMENT_SUCCEEDED);
  assert.equal(event.constructor, Event);
  assert.equal(event.livemode, false);
  assert.deepEqual(Object.keys(event), [
    "id",
    "object",
    "type",
    "api_version",
    "created_at",
    "livemode",
    "data",
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_SANDBOX_PAYMENT_SUCCEEDED);
  // El pago de prueba es un Payment como cualquiera, con el CVU y el alias de prueba.
  const payment = event.data.object;
  assert.ok(payment instanceof Payment);
  assert.match(payment.bank_transfer.cvu, /^00000002\d{14}$/);
  assert.equal(payment.bank_transfer.alias, "sandbox.no.transferir");
  assert.ok(payment.checkout_url.endsWith(`/sandbox/pay/${payment.id}`));
  assert.equal(payment.payer?.name, "Pagador de prueba");
});

test("un evento de una cuenta real trae livemode en true", () => {
  for (const fixture of [EVENT_VERIFICATION_VERIFIED, EVENT_VERIFICATION_CANCELED]) {
    assert.equal(Event.constructFrom(fixture).livemode, true);
  }
});

test("un evento sin livemode (emitido antes de que la API lo sumara) se arma igual", () => {
  // Si se reenvía, el body es el que se guardó: sin el campo. livemode queda undefined y el JSON,
  // como llegó.
  assert.equal(Object.hasOwn(EVENT_PAYMENT_SUCCEEDED, "livemode"), false);
  const event = Event.constructFrom(EVENT_PAYMENT_SUCCEEDED);
  assert.equal(event.livemode, undefined);
  assert.equal(Object.hasOwn(event, "livemode"), false);
  assert.equal(event.data.object.constructor, Payment);
  assert.deepEqual(JSON.parse(JSON.stringify(event)), EVENT_PAYMENT_SUCCEEDED);
  assert.deepEqual(Object.keys(event), Object.keys(EVENT_PAYMENT_SUCCEEDED));
});

test("un pago y una orden de un sandbox son su clase, con el JSON tal cual", () => {
  const payment = convert(SANDBOX_PAYMENT_SUCCEEDED);
  assert.equal(payment.constructor, Payment);
  assert.deepEqual(payment.toJSON(), SANDBOX_PAYMENT_SUCCEEDED);
  assert.deepEqual(Object.keys(payment), Object.keys(PAYMENT_SUCCEEDED)); // las mismas que en live
  const order = convert(SANDBOX_ORDER_SUCCEEDED);
  assert.equal(order.constructor, ConnectOrder);
  assert.deepEqual(order.toJSON(), SANDBOX_ORDER_SUCCEEDED);
  assert.deepEqual(Object.keys(order), Object.keys(ORDER_SUCCEEDED));
  assert.equal(order.checkout_url, `https://raya.cash/checkout/${order.id}`);
});
