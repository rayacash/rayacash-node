// @ts-check
// Después del build: el paquete se carga con import (dist/esm) y con require (dist/cjs), los dos
// exportan los mismos nombres (todos los de la 1.1.0, también los alias deprecados) y hacen una
// request con un fetch falso. Nunca sale a la red.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const KEY = "raya_sk_live_0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKL";

// Lo que exporta el paquete en runtime: lo de la 1.1.0 (Checkout es el alias deprecado de
// ConnectOrder, hasta la 2.0.0) más ConnectOrder, ConnectPayout, IdentityVerification e
// IdentityVerificationFiles (1.2.0), las clases de Raya PSP: PspBalance, PspCustomer,
// PspCustomerBalance, PspDocumentRequest y PspTransfer (1.3.0), Invoice, del Facturador (1.4.0),
// Merchant (1.5.0), DedicatedAccount y DedicatedAccountTransfer, de las cuentas dedicadas (1.6.0),
// Reconciliation, de la conciliación (1.7.0), y PaymentLink y Product, de los links de pago (1.8.0).
// Sacar un nombre rompe el código de alguien.
const NAMES = [
  "APIConnectionError",
  "APIError",
  "AuthenticationError",
  "Balance",
  "Checkout",
  "ConflictError",
  "ConnectOrder",
  "ConnectPayout",
  "DEFAULT_API_BASE",
  "DedicatedAccount",
  "DedicatedAccountTransfer",
  "Event",
  "IdempotencyError",
  "IdentityVerification",
  "IdentityVerificationFiles",
  "InvalidRequestError",
  "Invoice",
  "ListObject",
  "Merchant",
  "NotFoundError",
  "OAuth",
  "OAuthToken",
  "Payment",
  "PaymentLink",
  "PermissionDeniedError",
  "Product",
  "PspBalance",
  "PspCustomer",
  "PspCustomerBalance",
  "PspDocumentRequest",
  "PspTransfer",
  "RateLimitError",
  "RayaClient",
  "RayaError",
  "RayaObject",
  "RayaResponse",
  "Reconciliation",
  "SignatureVerificationError",
  "Transfer",
  "UnprocessableEntityError",
  "User",
  "VERSION",
  "Webhook",
  "WebhookSignature",
  "config",
  "setAppInfo",
];

// client.checkout avisa con process.emitWarning: acá se guarda el código en vez de mostrarlo.
/** @type {Array<string | undefined>} */
const warnings = [];
const emitWarning = process.emitWarning;
/** @param {string | Error} _warning @param {{ code?: string }} [options] */
function recordWarning(_warning, options) {
  warnings.push(options?.code);
}
process.emitWarning = /** @type {typeof process.emitWarning} */ (recordWarning);

/** @param {string} url @param {RequestInit} init */
async function fakeFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/balance");
  assert.equal(new Headers(init.headers).get("authorization"), `Bearer ${KEY}`);
  return new Response(JSON.stringify({ object: "balance", available: 1500, currency: "ARS" }), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check" },
  });
}

// Identidad: client.identity llega a dist y su respuesta se hidrata como IdentityVerification.
/** @param {string} url @param {RequestInit} init */
async function identityFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/identity/verifications/idv_check");
  assert.equal(init.method, "GET");
  const verification = { id: "idv_check", object: "identity.verification", status: "pending" };
  return new Response(JSON.stringify(verification), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check_identity" },
  });
}

// Raya PSP: client.psp llega a dist y su respuesta se hidrata como PspCustomer (el object con el
// punto, como los de Identidad).
/** @param {string} url @param {RequestInit} init */
async function pspFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/psp/customers/pspc_check/block");
  assert.equal(init.method, "POST");
  assert.equal(init.body, undefined);
  const customer = { id: "pspc_check", object: "psp.customer", status: "blocked" };
  return new Response(JSON.stringify(customer), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check_psp" },
  });
}

// Facturador: client.invoices llega a dist, crear manda el body en el orden de la API con la
// idempotencyKey obligatoria, y la respuesta (202) se hidrata como Invoice.
/** @param {string} url @param {RequestInit} init */
async function invoiceFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/invoices");
  assert.equal(init.method, "POST");
  assert.equal(init.body, '{"dni":"12345678","amount":15000}');
  assert.equal(new Headers(init.headers).get("idempotency-key"), "factura-check");
  const invoice = { id: "inv_check", object: "invoice", status: "pending" };
  return new Response(JSON.stringify(invoice), {
    status: 202,
    headers: { "Raya-Request-Id": "req_check_invoice" },
  });
}

// Merchants: client.payments.merchants llega a dist, desactivar va sin body y la respuesta se
// hidrata como Merchant.
/** @param {string} url @param {RequestInit} init */
async function merchantFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/payments/merchants/mch_check/deactivate");
  assert.equal(init.method, "POST");
  assert.equal(init.body, undefined);
  const merchant = { id: "mch_check", object: "merchant", status: "inactive" };
  return new Response(JSON.stringify(merchant), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check_merchant" },
  });
}

// Links de pago: client.paymentLinks llega a dist, eliminar es un DELETE sin body, sin Content-Type
// y sin Idempotency-Key, y la respuesta se hidrata como PaymentLink.
/** @param {string} url @param {RequestInit} init */
async function paymentLinkFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/payment_links/plink_check");
  assert.equal(init.method, "DELETE");
  assert.equal(init.body, undefined);
  const headers = new Headers(init.headers);
  assert.equal(headers.get("content-type"), null);
  assert.equal(headers.get("idempotency-key"), null);
  const link = { id: "plink_check", object: "payment_link", status: "inactive" };
  return new Response(JSON.stringify(link), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check_payment_link" },
  });
}

// Cuentas dedicadas: client.dedicatedAccounts llega a dist, cerrar va sin body (el CVU en la ruta,
// como string) y la respuesta se hidrata como DedicatedAccount.
/** @param {string} url @param {RequestInit} init */
async function dedicatedAccountFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/dedicated_accounts/0000123360268641645335/close");
  assert.equal(init.method, "POST");
  assert.equal(init.body, undefined);
  const account = { cvu: "0000123360268641645335", object: "dedicated_account", status: "closed" };
  return new Response(JSON.stringify(account), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check_dedicated_account" },
  });
}

// Conciliación: client.reconciliations llega a dist, va sin Idempotency-Key con solo coelsa_id en
// el body, y la respuesta se hidrata como Reconciliation, con el objeto de listed en su clase.
/** @param {string} url @param {RequestInit} init */
async function reconciliationFetch(url, init) {
  assert.equal(url, "https://api.raya.cash/v1/reconciliations");
  assert.equal(init.method, "POST");
  assert.equal(init.body, '{"coelsa_id":"M8R2T5W1Z4C7F0H3K6N9PQ"}');
  assert.equal(new Headers(init.headers).get("idempotency-key"), null);
  const reconciliation = {
    object: "reconciliation",
    coelsa_id: "M8R2T5W1Z4C7F0H3K6N9PQ",
    status: "listed",
    destination: "payment",
    dedicated_account: null,
    transfer: null,
    listed: { id: "c2a7e5d1-9b34-4f0a-8e62-71d5b3c9a0f8", object: "payment", status: "succeeded" },
    returned: null,
  };
  return new Response(JSON.stringify(reconciliation), {
    status: 200,
    headers: { "Raya-Request-Id": "req_check_reconciliation" },
  });
}

// Por el nombre del paquete (self-reference), como lo cargaría quien lo instala.
const esm = await import("rayacash");
const cjs = require("rayacash");

assert.deepEqual(Object.keys(esm).sort(), [...NAMES].sort(), "esm: los nombres");
assert.deepEqual(Object.keys(cjs).sort(), [...NAMES].sort(), "cjs: los nombres");
for (const [format, sdk] of Object.entries({ esm, cjs: /** @type {typeof esm} */ (cjs) })) {
  assert.equal(sdk.VERSION, pkg.version, `${format}: VERSION`);
  const client = new sdk.RayaClient(KEY, { fetch: fakeFetch });
  const balance = await client.balance.retrieve();
  assert.ok(balance instanceof sdk.Balance, `${format}: Balance`);
  assert.equal(balance.available, 1500);
  assert.equal(balance.lastResponse?.requestId, "req_check");
  assert.match(
    new sdk.APIError("x").toString(),
    /^APIError: x$/,
    `${format}: los errores tienen su name`,
  );
  const identity = new sdk.RayaClient(KEY, { fetch: identityFetch }).identity;
  const verification = await identity.verifications.retrieve("idv_check");
  assert.ok(verification instanceof sdk.IdentityVerification, `${format}: IdentityVerification`);
  assert.equal(verification.lastResponse?.requestId, "req_check_identity");
  const psp = new sdk.RayaClient(KEY, { fetch: pspFetch }).psp;
  const customer = await psp.customers.block("pspc_check");
  assert.ok(customer instanceof sdk.PspCustomer, `${format}: PspCustomer`);
  assert.equal(customer.lastResponse?.requestId, "req_check_psp");
  const invoices = new sdk.RayaClient(KEY, { fetch: invoiceFetch }).invoices;
  const invoice = await invoices.create(
    { dni: "12345678", amount: 15000 },
    { idempotencyKey: "factura-check" },
  );
  assert.ok(invoice instanceof sdk.Invoice, `${format}: Invoice`);
  assert.equal(invoice.lastResponse?.httpStatus, 202);
  assert.equal(invoice.lastResponse?.requestId, "req_check_invoice");
  const merchants = new sdk.RayaClient(KEY, { fetch: merchantFetch }).payments.merchants;
  const merchant = await merchants.deactivate("mch_check");
  assert.ok(merchant instanceof sdk.Merchant, `${format}: Merchant`);
  assert.equal(merchant.lastResponse?.requestId, "req_check_merchant");
  const paymentLinks = new sdk.RayaClient(KEY, { fetch: paymentLinkFetch }).paymentLinks;
  const link = await paymentLinks.delete("plink_check");
  assert.ok(link instanceof sdk.PaymentLink, `${format}: PaymentLink`);
  assert.equal(link.lastResponse?.requestId, "req_check_payment_link");
  assert.equal(link.lastResponse?.idempotencyKey, null);
  const dedicated = new sdk.RayaClient(KEY, { fetch: dedicatedAccountFetch }).dedicatedAccounts;
  const account = await dedicated.close("0000123360268641645335");
  assert.ok(account instanceof sdk.DedicatedAccount, `${format}: DedicatedAccount`);
  assert.equal(account.lastResponse?.requestId, "req_check_dedicated_account");
  const reconciliations = new sdk.RayaClient(KEY, { fetch: reconciliationFetch }).reconciliations;
  const reconciliation = await reconciliations.create({ coelsa_id: "M8R2T5W1Z4C7F0H3K6N9PQ" });
  assert.ok(reconciliation instanceof sdk.Reconciliation, `${format}: Reconciliation`);
  assert.ok(reconciliation.listed instanceof sdk.Payment, `${format}: Reconciliation.listed`);
  assert.equal(reconciliation.lastResponse?.requestId, "req_check_reconciliation");
  assert.equal(reconciliation.lastResponse?.idempotencyKey, null);
  // Los alias de la 1.1.0 son los mismos objetos que los de Raya Connect; client.checkout avisa
  // una vez (cada formato es una copia, con sus propios avisos).
  assert.equal(sdk.Checkout, sdk.ConnectOrder, `${format}: Checkout`);
  const before = warnings.length;
  assert.equal(client.checkout, client.connect, `${format}: client.checkout`);
  assert.equal(client.checkout.orders, client.connect.orders, `${format}: client.checkout.orders`);
  assert.deepEqual(warnings.slice(before), ["RAYACASH_DEP_CHECKOUT"], `${format}: el aviso`);
  // Y desde JavaScript se puede reasignar, como en la 1.1.0: queda como propiedad propia.
  const mock = { orders: {} };
  /** @type {{ checkout: unknown }} */ (client).checkout = mock;
  assert.equal(client.checkout, mock, `${format}: reasignar client.checkout`);
}
process.emitWarning = emitWarning;
console.log(
  `rayacash ${pkg.version}: ESM y CJS exportan lo mismo (${Object.keys(esm).length} nombres, con ` +
    "los alias de la 1.1.0) y funcionan.",
);
