import assert from "node:assert/strict";
import { test } from "node:test";
import util from "node:util";

import { errorFromResponse } from "../src/errors.ts";
import {
  APIConnectionError,
  APIError,
  AuthenticationError,
  ConflictError,
  IdempotencyError,
  InvalidRequestError,
  NotFoundError,
  PermissionDeniedError,
  RateLimitError,
  RayaError,
  SignatureVerificationError,
  UnprocessableEntityError,
} from "../src/index.ts";
import { shouldRetryResponse } from "../src/retry.ts";
import { isolate } from "./helpers.ts";

isolate();

// Los 75 códigos del contrato (api.md › Códigos de error), en el orden de
// publicapi/tests_catalog.py de la API, con los 3 del sandbox: SANDBOX_NOT_SUPPORTED (una
// credencial de prueba en un endpoint que todavía no está disponible en el sandbox, como Identidad,
// Raya PSP o el Facturador) y SANDBOX_ONLY (una credencial real en /v1/test/*), después de
// APP_DISABLED y antes de PAYOUT_ORIGIN_UNAVAILABLE, y PAYMENT_NOT_PENDING (simular la
// transferencia de un pago que ya no está pendiente), e IDENTITY_NOT_ACTIVATED (crear una
// verificación sin Identidad activada). Los 7 de Raya PSP van al final de su bloque de HTTP, como
// en la API: PSP_NOT_ACTIVATED (403), CUSTOMER_NOT_FOUND (404), CUSTOMER_ALREADY_EXISTS y
// CUSTOMER_STATUS_CONFLICT (409), y CUSTOMER_INSUFFICIENT_BALANCE, CUSTOMER_DATA_MISMATCH y
// TAX_ID_NOT_REGISTERED (422). Los 2 del Facturador van justo después de los de Raya PSP de su
// HTTP: FACTURADOR_NOT_READY (403, con el motivo en data.reason) después de PSP_NOT_ACTIVATED, e
// INVOICE_NOT_FOUND (404) después de CUSTOMER_NOT_FOUND. Los 2 de las claves restringidas van al
// final del bloque 403, después de FACTURADOR_NOT_READY: API_KEY_IP_NOT_ALLOWED (una request desde
// una IP que la clave no permite, con la IP en data.ip) y API_KEY_DESTINATION_NOT_ALLOWED (una
// transferencia a otro titular con una clave que solo transfiere al mismo titular). Los 3 de los
// merchants van al final de su bloque de HTTP: MERCHANT_NOT_FOUND (404) después de
// INVOICE_NOT_FOUND, MERCHANT_STATUS_CONFLICT (409) después de CUSTOMER_STATUS_CONFLICT y
// DESCRIPTOR_REJECTED (422) después de TAX_ID_NOT_REGISTERED. Los 5 últimos 403 van después de
// API_KEY_DESTINATION_NOT_ALLOWED: ACCOUNT_DESTINATION_NOT_ALLOWED (una transferencia a otro
// titular desde una cuenta que solo puede transferir al mismo titular, con cualquier clave),
// PAYOUTS_NOT_ACTIVATED (crear un payout sin los payouts activados en la cuenta),
// TRANSFERS_NOT_ENABLED (crear una transferencia sin las transferencias por API habilitadas en la
// cuenta: vienen deshabilitadas y las habilita Raya), BUSINESS_NAME_REQUIRED (crear algo que emite
// un CVU de cobro, o un link de pago, sin un nombre comercial aprobado) y
// CONNECTED_ACCOUNT_NAME_REQUIRED (un pago de Raya Connect para una cuenta conectada sin el suyo).
// Los 2 de las cuentas dedicadas van después de los de los merchants: DEDICATED_ACCOUNT_NOT_FOUND
// (404) después de MERCHANT_NOT_FOUND y ALIAS_UNAVAILABLE (422, el alias pedido no está
// disponible) después de DESCRIPTOR_REJECTED. Los 3 de los links de pago cierran su bloque de HTTP:
// PRODUCT_NOT_FOUND y PAYMENT_LINK_NOT_FOUND (404) después de DEDICATED_ACCOUNT_NOT_FOUND, y
// PRODUCT_ARCHIVED (409) después de MERCHANT_STATUS_CONFLICT.
const CATALOG: Array<[string, number, typeof RayaError]> = [
  ["INVALID_JSON", 400, InvalidRequestError],
  ["PARAMETER_MISSING", 400, InvalidRequestError],
  ["PARAMETER_INVALID", 400, InvalidRequestError],
  ["PARAMETER_UNKNOWN", 400, InvalidRequestError],
  ["OAUTH_GRANT_INVALID", 400, InvalidRequestError],
  ["OAUTH_GRANT_TYPE_UNSUPPORTED", 400, InvalidRequestError],
  ["API_KEY_MISSING", 401, AuthenticationError],
  ["API_KEY_INVALID", 401, AuthenticationError],
  ["API_KEY_PUBLISHABLE_NOT_ALLOWED", 401, AuthenticationError],
  ["API_KEY_EXPIRED", 401, AuthenticationError],
  ["ACCESS_TOKEN_MISSING", 401, AuthenticationError],
  ["ACCESS_TOKEN_INVALID", 401, AuthenticationError],
  ["ACCESS_TOKEN_REVOKED", 401, AuthenticationError],
  ["OAUTH_CLIENT_INVALID", 401, AuthenticationError],
  ["API_KEY_ACCOUNT_LOCKED", 403, PermissionDeniedError],
  ["API_NOT_ENABLED", 403, PermissionDeniedError],
  ["MERCHANT_NOT_CONFIGURED", 403, PermissionDeniedError],
  ["TRANSFERS_BLOCKED", 403, PermissionDeniedError],
  ["CONNECTED_ACCOUNT_LOCKED", 403, PermissionDeniedError],
  ["CONNECTED_ACCOUNT_NOT_CONFIGURED", 403, PermissionDeniedError],
  ["APP_DISABLED", 403, PermissionDeniedError],
  ["SANDBOX_NOT_SUPPORTED", 403, PermissionDeniedError],
  ["SANDBOX_ONLY", 403, PermissionDeniedError],
  ["PAYOUT_ORIGIN_UNAVAILABLE", 403, PermissionDeniedError],
  ["IDENTITY_NOT_ACTIVATED", 403, PermissionDeniedError],
  ["PSP_NOT_ACTIVATED", 403, PermissionDeniedError],
  ["FACTURADOR_NOT_READY", 403, PermissionDeniedError],
  ["API_KEY_IP_NOT_ALLOWED", 403, PermissionDeniedError],
  ["API_KEY_DESTINATION_NOT_ALLOWED", 403, PermissionDeniedError],
  ["ACCOUNT_DESTINATION_NOT_ALLOWED", 403, PermissionDeniedError],
  ["PAYOUTS_NOT_ACTIVATED", 403, PermissionDeniedError],
  ["TRANSFERS_NOT_ENABLED", 403, PermissionDeniedError],
  ["BUSINESS_NAME_REQUIRED", 403, PermissionDeniedError],
  ["CONNECTED_ACCOUNT_NAME_REQUIRED", 403, PermissionDeniedError],
  ["TRANSFER_NOT_FOUND", 404, NotFoundError],
  ["PAYMENT_NOT_FOUND", 404, NotFoundError],
  ["NOT_FOUND", 404, NotFoundError],
  ["USER_NOT_FOUND", 404, NotFoundError],
  ["ORDER_NOT_FOUND", 404, NotFoundError],
  ["PAYOUT_NOT_FOUND", 404, NotFoundError],
  ["VERIFICATION_NOT_FOUND", 404, NotFoundError],
  ["CUSTOMER_NOT_FOUND", 404, NotFoundError],
  ["INVOICE_NOT_FOUND", 404, NotFoundError],
  ["MERCHANT_NOT_FOUND", 404, NotFoundError],
  ["DEDICATED_ACCOUNT_NOT_FOUND", 404, NotFoundError],
  ["PRODUCT_NOT_FOUND", 404, NotFoundError],
  ["PAYMENT_LINK_NOT_FOUND", 404, NotFoundError],
  ["METHOD_NOT_ALLOWED", 405, InvalidRequestError],
  ["IDEMPOTENCY_KEY_REUSED", 409, IdempotencyError],
  ["IDEMPOTENCY_KEY_IN_USE", 409, IdempotencyError],
  ["PAYMENT_NOT_REFUNDABLE", 409, ConflictError],
  ["PAYMENT_NOT_PENDING", 409, ConflictError],
  ["VERIFICATION_NOT_CANCELABLE", 409, ConflictError],
  ["CUSTOMER_ALREADY_EXISTS", 409, ConflictError],
  ["CUSTOMER_STATUS_CONFLICT", 409, ConflictError],
  ["MERCHANT_STATUS_CONFLICT", 409, ConflictError],
  ["PRODUCT_ARCHIVED", 409, ConflictError],
  ["REQUEST_TOO_LARGE", 413, InvalidRequestError],
  ["INSUFFICIENT_BALANCE", 422, UnprocessableEntityError],
  ["LIMIT_EXCEEDED", 422, UnprocessableEntityError],
  ["DESTINATION_NOT_FOUND", 422, UnprocessableEntityError],
  ["DESTINATION_INACTIVE", 422, UnprocessableEntityError],
  ["DESTINATION_NOT_SUPPORTED", 422, UnprocessableEntityError],
  ["REFUND_FAILED", 422, UnprocessableEntityError],
  ["CUSTOMER_INSUFFICIENT_BALANCE", 422, UnprocessableEntityError],
  ["CUSTOMER_DATA_MISMATCH", 422, UnprocessableEntityError],
  ["TAX_ID_NOT_REGISTERED", 422, UnprocessableEntityError],
  ["DESCRIPTOR_REJECTED", 422, UnprocessableEntityError],
  ["ALIAS_UNAVAILABLE", 422, UnprocessableEntityError],
  ["RATE_LIMITED", 429, RateLimitError],
  ["INTERNAL_ERROR", 500, APIError],
  ["BANK_UNAVAILABLE", 503, APIError],
  ["CVU_UNAVAILABLE", 503, APIError],
  ["API_UNAVAILABLE", 503, APIError],
  ["TEMPORARILY_UNAVAILABLE", 503, APIError],
];

function makeError(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
  idempotencyKey: string | null = null,
): RayaError {
  return errorFromResponse({
    httpStatus: status,
    headers: new Headers({ "Raya-Request-Id": "req_abc", ...headers }),
    body: typeof body === "string" ? body : JSON.stringify(body),
    idempotencyKey,
  });
}

test("el catálogo tiene los 75 códigos", () => {
  assert.equal(CATALOG.length, 75);
  assert.equal(new Set(CATALOG.map(([code]) => code)).size, 75);
});

// Un código nuevo se suma en la posición de publicapi/tests_catalog.py: los tramos que más se
// tocaron (los 403 desde APP_DISABLED, los 404 y los 409) van enteros, y los status nunca bajan.
test("el catálogo va en el orden de la API", () => {
  const codes = CATALOG.map(([code]) => code);
  const run = (first: string, length: number) =>
    codes.slice(codes.indexOf(first), codes.indexOf(first) + length);
  assert.deepEqual(run("APP_DISABLED", 14), [
    "APP_DISABLED",
    "SANDBOX_NOT_SUPPORTED",
    "SANDBOX_ONLY",
    "PAYOUT_ORIGIN_UNAVAILABLE",
    "IDENTITY_NOT_ACTIVATED",
    "PSP_NOT_ACTIVATED",
    "FACTURADOR_NOT_READY",
    "API_KEY_IP_NOT_ALLOWED",
    "API_KEY_DESTINATION_NOT_ALLOWED",
    "ACCOUNT_DESTINATION_NOT_ALLOWED",
    "PAYOUTS_NOT_ACTIVATED",
    "TRANSFERS_NOT_ENABLED",
    "BUSINESS_NAME_REQUIRED",
    "CONNECTED_ACCOUNT_NAME_REQUIRED",
  ]);
  assert.deepEqual(run("TRANSFER_NOT_FOUND", 14), [
    "TRANSFER_NOT_FOUND",
    "PAYMENT_NOT_FOUND",
    "NOT_FOUND",
    "USER_NOT_FOUND",
    "ORDER_NOT_FOUND",
    "PAYOUT_NOT_FOUND",
    "VERIFICATION_NOT_FOUND",
    "CUSTOMER_NOT_FOUND",
    "INVOICE_NOT_FOUND",
    "MERCHANT_NOT_FOUND",
    "DEDICATED_ACCOUNT_NOT_FOUND",
    "PRODUCT_NOT_FOUND",
    "PAYMENT_LINK_NOT_FOUND",
    "METHOD_NOT_ALLOWED",
  ]);
  assert.deepEqual(run("IDEMPOTENCY_KEY_REUSED", 10), [
    "IDEMPOTENCY_KEY_REUSED",
    "IDEMPOTENCY_KEY_IN_USE",
    "PAYMENT_NOT_REFUNDABLE",
    "PAYMENT_NOT_PENDING",
    "VERIFICATION_NOT_CANCELABLE",
    "CUSTOMER_ALREADY_EXISTS",
    "CUSTOMER_STATUS_CONFLICT",
    "MERCHANT_STATUS_CONFLICT",
    "PRODUCT_ARCHIVED",
    "REQUEST_TOO_LARGE",
  ]);
  const statuses = CATALOG.map(([, status]) => status);
  assert.deepEqual(
    statuses,
    [...statuses].sort((a, b) => a - b),
  );
});

// Los 7 de Raya PSP con el mensaje textual de publicapi/errors.py de la API y la data que manda
// cada uno (DESIGN §5.8): la clase sale del status y `param`, de data.field.
const PSP_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  [
    "PSP_NOT_ACTIVATED",
    403,
    PermissionDeniedError,
    "Raya PSP todavía no está activado para tu cuenta. Activalo o mirá el estado de tu solicitud " +
      "en Negocios › Raya PSP.",
    null,
  ],
  ["CUSTOMER_NOT_FOUND", 404, NotFoundError, "No encontramos ese cliente.", { field: "customer" }],
  [
    "CUSTOMER_ALREADY_EXISTS",
    409,
    ConflictError,
    "Ya tenés un cliente con ese CUIL o CUIT.",
    { customer: "pspc_7Hq2Lm9Xw4Tz1Bv8Nc3Kd6Rf" },
  ],
  [
    "CUSTOMER_STATUS_CONFLICT",
    409,
    ConflictError,
    "El cliente no está en un estado que permita esta operación. Revisá su status.",
    { status: "blocked", blocked_by: "raya" },
  ],
  [
    "CUSTOMER_INSUFFICIENT_BALANCE",
    422,
    UnprocessableEntityError,
    "Tu cliente no tiene saldo suficiente para esta transferencia.",
    null,
  ],
  [
    "CUSTOMER_DATA_MISMATCH",
    422,
    UnprocessableEntityError,
    "Los datos del cliente no coinciden con los registros oficiales.",
    { field: "name" },
  ],
  [
    "TAX_ID_NOT_REGISTERED",
    422,
    UnprocessableEntityError,
    "No encontramos ese CUIT en el Registro Nacional de Sociedades.",
    null,
  ],
];

test("los 7 de Raya PSP están en el catálogo, con el mismo HTTP", () => {
  assert.equal(PSP_ERRORS.length, 7);
  for (const [code, status, ErrorType] of PSP_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
});

// Los 2 del Facturador, con el mensaje textual de la API y la data que manda cada uno:
// FACTURADOR_NOT_READY trae el motivo en data.reason.
const FACTURADOR_NOT_READY_MESSAGE =
  "El Facturador todavía no está listo para emitir facturas. Configuralo o mirá su estado en " +
  "Negocios › Facturador.";
const FACTURADOR_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  [
    "FACTURADOR_NOT_READY",
    403,
    PermissionDeniedError,
    FACTURADOR_NOT_READY_MESSAGE,
    { reason: "not_configured" },
  ],
  ["INVOICE_NOT_FOUND", 404, NotFoundError, "No encontramos esa factura.", null],
];

test("los 2 del Facturador están en el catálogo, con el mismo HTTP y en el lugar de la API", () => {
  assert.equal(FACTURADOR_ERRORS.length, 2);
  for (const [code, status, ErrorType] of FACTURADOR_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(codes.indexOf("FACTURADOR_NOT_READY"), codes.indexOf("PSP_NOT_ACTIVATED") + 1);
  assert.equal(codes.indexOf("INVOICE_NOT_FOUND"), codes.indexOf("CUSTOMER_NOT_FOUND") + 1);
});

for (const [code, status, ErrorType, message, data] of [...PSP_ERRORS, ...FACTURADOR_ERRORS]) {
  test(`${code}: ${ErrorType.name}, con su mensaje y su data`, () => {
    const body = { error: { code, message, data } };
    const error = makeError(status, body, {}, "key-psp");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.deepEqual(error.data, data);
    assert.equal(error.idempotencyKey, "key-psp");
    assert.equal(error.retryAfter, null);
    if (error instanceof InvalidRequestError) {
      assert.equal(error.param, (data?.field as string | undefined) ?? null);
    }
  });
}

// Los 2 de las claves restringidas, con el mensaje textual de la API y la data que manda cada uno:
// API_KEY_IP_NOT_ALLOWED trae la IP que vio la API en data.ip (o data null, si no la pudo
// determinar) y API_KEY_DESTINATION_NOT_ALLOWED, data null. La IP es de documentación.
const RESTRICTED_KEY_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  [
    "API_KEY_IP_NOT_ALLOWED",
    403,
    PermissionDeniedError,
    "Esta clave de API no acepta requests desde esta IP. Revisá sus IPs permitidas en " +
      "Developers › API Keys.",
    { ip: "203.0.113.7" },
  ],
  [
    "API_KEY_IP_NOT_ALLOWED",
    403,
    PermissionDeniedError,
    "Esta clave de API no acepta requests desde esta IP. Revisá sus IPs permitidas en " +
      "Developers › API Keys.",
    null,
  ],
  [
    "API_KEY_DESTINATION_NOT_ALLOWED",
    403,
    PermissionDeniedError,
    "Esta clave de API solo puede transferir a cuentas del mismo titular.",
    null,
  ],
];

test("los 2 de las claves restringidas están en el catálogo, después de FACTURADOR_NOT_READY", () => {
  for (const [code, status, ErrorType] of RESTRICTED_KEY_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(codes.indexOf("API_KEY_IP_NOT_ALLOWED"), codes.indexOf("FACTURADOR_NOT_READY") + 1);
  assert.equal(
    codes.indexOf("API_KEY_DESTINATION_NOT_ALLOWED"),
    codes.indexOf("API_KEY_IP_NOT_ALLOWED") + 1,
  );
});

for (const [code, status, ErrorType, message, data] of RESTRICTED_KEY_ERRORS) {
  test(`${code} con data ${JSON.stringify(data)}: ${ErrorType.name}, con su mensaje`, () => {
    const error = makeError(status, { error: { code, message, data } }, {}, "key-restricted");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.deepEqual(error.data, data);
    assert.equal(error.idempotencyKey, "key-restricted");
    assert.equal(error.retryAfter, null);
  });
}

// Los 3 que cerraban el bloque 403 hasta la 1.7.0, con el mensaje textual de la API y data null:
// ACCOUNT_DESTINATION_NOT_ALLOWED (la cuenta solo puede transferir al mismo titular, con cualquier
// clave), PAYOUTS_NOT_ACTIVATED (crear un payout sin los payouts activados en la cuenta) y
// TRANSFERS_NOT_ENABLED (crear una transferencia sin las transferencias por API habilitadas en la
// cuenta: vienen deshabilitadas y se piden a soporte@raya.cash).
const ACCOUNT_DESTINATION_NOT_ALLOWED_MESSAGE =
  "Tu cuenta solo puede transferir a cuentas del mismo titular.";
const PAYOUTS_NOT_ACTIVATED_MESSAGE =
  "Los payouts todavía no están activados para tu cuenta. Activalos o mirá el estado de tu " +
  "solicitud en Negocios › Connect › Transferencias.";
const TRANSFERS_NOT_ENABLED_MESSAGE =
  "Las transferencias por API no están habilitadas para tu cuenta. Escribinos a " +
  "soporte@raya.cash para habilitarlas.";
const LAST_403_ERRORS: Array<[string, number, typeof RayaError, string]> = [
  [
    "ACCOUNT_DESTINATION_NOT_ALLOWED",
    403,
    PermissionDeniedError,
    ACCOUNT_DESTINATION_NOT_ALLOWED_MESSAGE,
  ],
  ["PAYOUTS_NOT_ACTIVATED", 403, PermissionDeniedError, PAYOUTS_NOT_ACTIVATED_MESSAGE],
  ["TRANSFERS_NOT_ENABLED", 403, PermissionDeniedError, TRANSFERS_NOT_ENABLED_MESSAGE],
];

test("ACCOUNT_DESTINATION_NOT_ALLOWED, PAYOUTS_NOT_ACTIVATED y TRANSFERS_NOT_ENABLED van en el lugar de la API", () => {
  for (const [code, status, ErrorType] of LAST_403_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(
    codes.indexOf("ACCOUNT_DESTINATION_NOT_ALLOWED"),
    codes.indexOf("API_KEY_DESTINATION_NOT_ALLOWED") + 1,
  );
  assert.equal(
    codes.indexOf("PAYOUTS_NOT_ACTIVATED"),
    codes.indexOf("ACCOUNT_DESTINATION_NOT_ALLOWED") + 1,
  );
  assert.equal(codes.indexOf("TRANSFERS_NOT_ENABLED"), codes.indexOf("PAYOUTS_NOT_ACTIVATED") + 1);
  // Desde la 1.8.0 los siguen los 2 del nombre comercial, que cierran el bloque (ver abajo).
  assert.equal(codes[codes.indexOf("TRANSFERS_NOT_ENABLED") + 1], "BUSINESS_NAME_REQUIRED");
});

for (const [code, status, ErrorType, message] of LAST_403_ERRORS) {
  test(`${code}: ${ErrorType.name}, con su mensaje, data null y sin reintentos`, () => {
    const error = makeError(status, { error: { code, message, data: null } }, {}, "key-403");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.equal(error.data, null);
    assert.equal(error.idempotencyKey, "key-403");
    assert.equal(error.retryAfter, null);
    assert.equal("param" in error, false); // param es de InvalidRequestError
    // Un 403 no cambia con otro intento: el SDK no lo reintenta (lo mismo que mira el requestor).
    assert.equal(shouldRetryResponse(error.httpStatus ?? 0, error.code, error.retryAfter), false);
  });
}

// Los 2 del nombre comercial, con el mensaje textual de la API (en tuteo el primero, con la URL
// entre comillas simples y sin punto final) y la data que manda cada uno: BUSINESS_NAME_REQUIRED
// trae data.missing en ["business_name"] y CONNECTED_ACCOUNT_NAME_REQUIRED, data null.
const BUSINESS_NAME_REQUIRED_MESSAGE =
  "Debes configurar tu nombre comercial en 'https://raya.cash/dashboard/settings/business' para " +
  "usar este endpoint";
const CONNECTED_ACCOUNT_NAME_REQUIRED_MESSAGE =
  "La cuenta conectada tiene que configurar su nombre comercial en " +
  "'https://raya.cash/dashboard/settings/business' para recibir pagos";
const BUSINESS_NAME_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  [
    "BUSINESS_NAME_REQUIRED",
    403,
    PermissionDeniedError,
    BUSINESS_NAME_REQUIRED_MESSAGE,
    { missing: ["business_name"] },
  ],
  [
    "CONNECTED_ACCOUNT_NAME_REQUIRED",
    403,
    PermissionDeniedError,
    CONNECTED_ACCOUNT_NAME_REQUIRED_MESSAGE,
    null,
  ],
];

test("BUSINESS_NAME_REQUIRED y CONNECTED_ACCOUNT_NAME_REQUIRED cierran el bloque 403", () => {
  for (const [code, status, ErrorType] of BUSINESS_NAME_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(codes.indexOf("BUSINESS_NAME_REQUIRED"), codes.indexOf("TRANSFERS_NOT_ENABLED") + 1);
  assert.equal(
    codes.indexOf("CONNECTED_ACCOUNT_NAME_REQUIRED"),
    codes.indexOf("BUSINESS_NAME_REQUIRED") + 1,
  );
  // Después ya empiezan los 404.
  assert.equal(codes[codes.indexOf("CONNECTED_ACCOUNT_NAME_REQUIRED") + 1], "TRANSFER_NOT_FOUND");
});

for (const [code, status, ErrorType, message, data] of BUSINESS_NAME_ERRORS) {
  test(`${code}: ${ErrorType.name}, con su mensaje, su data y sin reintentos`, () => {
    const error = makeError(status, { error: { code, message, data } }, {}, "key-name");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.deepEqual(error.data, data);
    assert.equal(error.idempotencyKey, "key-name"); // la que reusás cuando lo aprobemos
    assert.equal(error.retryAfter, null);
    assert.equal("param" in error, false); // param es de InvalidRequestError
    assert.equal(shouldRetryResponse(error.httpStatus ?? 0, error.code, error.retryAfter), false);
  });
}

// Los 3 de los merchants, con el mensaje textual de la API y la data que manda cada uno:
// MERCHANT_NOT_FOUND trae data null (o data.field en merchant, en payments.create),
// MERCHANT_STATUS_CONFLICT el status y quién lo desactivó, y DESCRIPTOR_REJECTED, data.field en
// descriptor.
const MERCHANT_NOT_FOUND_MESSAGE = "No encontramos ese merchant.";
const MERCHANT_STATUS_CONFLICT_MESSAGE =
  "El merchant no está en un estado que permita esta operación. Revisá su status.";
const MERCHANT_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  ["MERCHANT_NOT_FOUND", 404, NotFoundError, MERCHANT_NOT_FOUND_MESSAGE, null],
  ["MERCHANT_NOT_FOUND", 404, NotFoundError, MERCHANT_NOT_FOUND_MESSAGE, { field: "merchant" }],
  [
    "MERCHANT_STATUS_CONFLICT",
    409,
    ConflictError,
    MERCHANT_STATUS_CONFLICT_MESSAGE,
    { status: "inactive", deactivated_by: "account" },
  ],
  [
    "MERCHANT_STATUS_CONFLICT",
    409,
    ConflictError,
    MERCHANT_STATUS_CONFLICT_MESSAGE,
    { status: "inactive", deactivated_by: "raya" },
  ],
  [
    "DESCRIPTOR_REJECTED",
    422,
    UnprocessableEntityError,
    "No aceptamos ese descriptor. Probá con otro.",
    { field: "descriptor" },
  ],
];

test("los 3 de los merchants están en el catálogo, en el lugar de la API", () => {
  for (const [code, status, ErrorType] of MERCHANT_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(codes.indexOf("MERCHANT_NOT_FOUND"), codes.indexOf("INVOICE_NOT_FOUND") + 1);
  assert.equal(
    codes.indexOf("MERCHANT_STATUS_CONFLICT"),
    codes.indexOf("CUSTOMER_STATUS_CONFLICT") + 1,
  );
  assert.equal(codes.indexOf("DESCRIPTOR_REJECTED"), codes.indexOf("TAX_ID_NOT_REGISTERED") + 1);
  // Los 3 cerraban su bloque hasta la 1.5.1: desde la 1.6.0, a MERCHANT_NOT_FOUND y a
  // DESCRIPTOR_REJECTED los siguen los de las cuentas dedicadas, y desde la 1.8.0, a
  // MERCHANT_STATUS_CONFLICT, el de los productos (ver abajo).
  assert.equal(codes[codes.indexOf("MERCHANT_STATUS_CONFLICT") + 1], "PRODUCT_ARCHIVED");
  assert.equal(codes[codes.indexOf("MERCHANT_NOT_FOUND") + 1], "DEDICATED_ACCOUNT_NOT_FOUND");
  assert.equal(codes[codes.indexOf("DESCRIPTOR_REJECTED") + 1], "ALIAS_UNAVAILABLE");
});

for (const [code, status, ErrorType, message, data] of MERCHANT_ERRORS) {
  test(`${code} con data ${JSON.stringify(data)}: ${ErrorType.name}, con su mensaje`, () => {
    const error = makeError(status, { error: { code, message, data } }, {}, "key-merchant");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.deepEqual(error.data, data);
    assert.equal(error.idempotencyKey, "key-merchant");
    assert.equal(error.retryAfter, null);
    if (error instanceof InvalidRequestError) {
      assert.equal(error.param, (data?.field as string | undefined) ?? null);
    }
  });
}

test("BANK_UNAVAILABLE de un merchant trae retryAfter en 120: el SDK no lo reintenta solo", () => {
  const error = makeError(
    503,
    {
      error: {
        code: "BANK_UNAVAILABLE",
        message: "No pudimos completar la operación. Probá de nuevo en unos minutos.",
        data: null,
      },
    },
    { "Retry-After": "120" },
    "key-merchant",
  );
  assert.equal(error.constructor, APIError);
  assert.equal(error.retryAfter, 120);
  assert.equal(error.idempotencyKey, "key-merchant");
});

// Los 2 de las cuentas dedicadas, con el mensaje textual de la API y la data que manda cada uno:
// DEDICATED_ACCOUNT_NOT_FOUND trae data null (un CVU que no es de una cuenta dedicada tuya, también
// uno mal formado) y ALIAS_UNAVAILABLE (el alias que pediste no está disponible), data.field en
// alias.
const DEDICATED_ACCOUNT_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  ["DEDICATED_ACCOUNT_NOT_FOUND", 404, NotFoundError, "No encontramos esa cuenta dedicada.", null],
  [
    "ALIAS_UNAVAILABLE",
    422,
    UnprocessableEntityError,
    "Ese alias no está disponible. Probá con otro.",
    { field: "alias" },
  ],
];

test("los 2 de las cuentas dedicadas van después de los de los merchants, en el lugar de la API", () => {
  for (const [code, status, ErrorType] of DEDICATED_ACCOUNT_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(
    codes.indexOf("DEDICATED_ACCOUNT_NOT_FOUND"),
    codes.indexOf("MERCHANT_NOT_FOUND") + 1,
  );
  assert.equal(codes.indexOf("ALIAS_UNAVAILABLE"), codes.indexOf("DESCRIPTOR_REJECTED") + 1);
  // ALIAS_UNAVAILABLE cierra su bloque: el siguiente ya es de otro HTTP. DEDICATED_ACCOUNT_NOT_FOUND
  // lo cerraba hasta la 1.7.0: desde la 1.8.0 lo siguen los de los links de pago (ver abajo).
  assert.equal(codes[codes.indexOf("DEDICATED_ACCOUNT_NOT_FOUND") + 1], "PRODUCT_NOT_FOUND");
  assert.equal(codes[codes.indexOf("ALIAS_UNAVAILABLE") + 1], "RATE_LIMITED");
});

for (const [code, status, ErrorType, message, data] of DEDICATED_ACCOUNT_ERRORS) {
  test(`${code}: ${ErrorType.name}, con su mensaje, su data y sin reintentos`, () => {
    const error = makeError(status, { error: { code, message, data } }, {}, "key-dedicated");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.deepEqual(error.data, data);
    assert.equal(error.idempotencyKey, "key-dedicated");
    assert.equal(error.retryAfter, null);
    if (error instanceof InvalidRequestError) {
      assert.equal(error.param, null); // el 404 no trae data.field
    } else {
      assert.equal("param" in error, false); // param es de InvalidRequestError
    }
    // Un 404 o un 422 no cambia con otro intento: el SDK no lo reintenta.
    assert.equal(shouldRetryResponse(error.httpStatus ?? 0, error.code, error.retryAfter), false);
  });
}

// Los 3 de los links de pago, con el mensaje textual de la API y la data que manda cada uno:
// PRODUCT_NOT_FOUND trae data null con el id en la ruta, o data.field con el ítem que lo pidió, y
// PRODUCT_ARCHIVED siempre dice cuál (crear un link); PAYMENT_LINK_NOT_FOUND, data null.
const PRODUCT_NOT_FOUND_MESSAGE = "No encontramos ese producto.";
const PAYMENT_LINK_ERRORS: Array<
  [string, number, typeof RayaError, string, Record<string, unknown> | null]
> = [
  ["PRODUCT_NOT_FOUND", 404, NotFoundError, PRODUCT_NOT_FOUND_MESSAGE, null],
  [
    "PRODUCT_NOT_FOUND",
    404,
    NotFoundError,
    PRODUCT_NOT_FOUND_MESSAGE,
    { field: "items[0].product" },
  ],
  ["PAYMENT_LINK_NOT_FOUND", 404, NotFoundError, "No encontramos ese link de pago.", null],
  [
    "PRODUCT_ARCHIVED",
    409,
    ConflictError,
    "Ese producto está archivado. Volvé a activarlo o usá otro.",
    { field: "items[1].product" },
  ],
];

test("los 3 de los links de pago cierran su bloque de HTTP, en el lugar de la API", () => {
  for (const [code, status, ErrorType] of PAYMENT_LINK_ERRORS) {
    assert.ok(
      CATALOG.some(([c, s, t]) => c === code && s === status && t === ErrorType),
      code,
    );
  }
  const codes = CATALOG.map(([code]) => code);
  assert.equal(
    codes.indexOf("PRODUCT_NOT_FOUND"),
    codes.indexOf("DEDICATED_ACCOUNT_NOT_FOUND") + 1,
  );
  assert.equal(codes.indexOf("PAYMENT_LINK_NOT_FOUND"), codes.indexOf("PRODUCT_NOT_FOUND") + 1);
  assert.equal(codes.indexOf("PRODUCT_ARCHIVED"), codes.indexOf("MERCHANT_STATUS_CONFLICT") + 1);
  // Cada bloque termina ahí: el siguiente ya es de otro HTTP.
  assert.equal(codes[codes.indexOf("PAYMENT_LINK_NOT_FOUND") + 1], "METHOD_NOT_ALLOWED");
  assert.equal(codes[codes.indexOf("PRODUCT_ARCHIVED") + 1], "REQUEST_TOO_LARGE");
});

for (const [code, status, ErrorType, message, data] of PAYMENT_LINK_ERRORS) {
  test(`${code} con data ${JSON.stringify(data)}: ${ErrorType.name}, con su mensaje y sin reintentos`, () => {
    const error = makeError(status, { error: { code, message, data } }, {}, "key-link");
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, message);
    assert.deepEqual(error.data, data);
    assert.equal(error.idempotencyKey, "key-link");
    assert.equal(error.retryAfter, null);
    if (error instanceof InvalidRequestError) {
      assert.equal(error.param, (data?.field as string | undefined) ?? null); // el camino entero
    } else {
      assert.equal("param" in error, false); // un 409 lo dice en data.field
    }
    assert.equal(shouldRetryResponse(error.httpStatus ?? 0, error.code, error.retryAfter), false);
  });
}

// Los topes de los links de pago son LIMIT_EXCEEDED, con su mensaje: data.limit dice cuál y data.max,
// cuánto es.
const PAYMENT_LINK_LIMITS: Array<[string, number, string]> = [
  [
    "payment_links",
    10000,
    "Llegaste al máximo de links de pago activos. Eliminá los que ya no uses.",
  ],
  [
    "products",
    500,
    "Llegaste al máximo de productos (los archivados también cuentan). Podés crear el link con un " +
      "ítem suelto: name y unit_price.",
  ],
  [
    "product_images",
    1000,
    "Llegaste al máximo de imágenes de productos por hoy. Probá de nuevo mañana.",
  ],
];

for (const [limit, max, message] of PAYMENT_LINK_LIMITS) {
  test(`LIMIT_EXCEEDED de los links de pago: data.limit en ${limit}, con su máximo y sin reintentos`, () => {
    const body = { error: { code: "LIMIT_EXCEEDED", message, data: { limit, max } } };
    const error = makeError(422, body, {}, "key-limit");
    assert.equal(error.constructor, UnprocessableEntityError);
    assert.equal(error.code, "LIMIT_EXCEEDED");
    assert.equal(error.message, message);
    assert.deepEqual(error.data, { limit, max });
    assert.equal(error.idempotencyKey, "key-limit");
    assert.equal(shouldRetryResponse(error.httpStatus ?? 0, error.code, error.retryAfter), false);
  });
}

for (const [code, status, ErrorType] of CATALOG) {
  test(`${code} (${status}) es ${ErrorType.name}`, () => {
    const error = makeError(status, { error: { code, message: "Texto.", data: null } });
    assert.equal(error.constructor, ErrorType);
    assert.ok(error instanceof RayaError);
    assert.ok(error instanceof Error);
    assert.equal(error.code, code);
    assert.equal(error.httpStatus, status);
    assert.equal(error.message, "Texto.");
    assert.equal(error.requestId, "req_abc");
    assert.equal(error.name, ErrorType.name);
  });
}

test("los atributos del error", () => {
  const body = {
    error: {
      code: "PARAMETER_INVALID",
      message: "amount tiene que ser un número con hasta 2 decimales.",
      data: { field: "amount" },
    },
  };
  const error = makeError(400, body, { "Retry-After": "3" }, "key-1");
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, "amount");
  assert.deepEqual(error.data, { field: "amount" });
  assert.deepEqual(error.jsonBody, body);
  assert.equal(error.httpBody, JSON.stringify(body));
  assert.equal(error.headers.get("raya-request-id"), "req_abc");
  assert.equal(error.idempotencyKey, "key-1");
  assert.equal(error.retryAfter, 3);
  assert.equal(error.userMessage, error.message);
  assert.equal(
    String(error),
    "InvalidRequestError: Request req_abc: amount tiene que ser un número con hasta 2 decimales. " +
      "(PARAMETER_INVALID)",
  );
  // console.log(error) muestra lo útil y no los headers ni el body.
  assert.deepEqual(Object.keys(error), [
    "code",
    "data",
    "httpStatus",
    "requestId",
    "idempotencyKey",
    "retryAfter",
  ]);
  const shown = util.inspect(error);
  assert.match(shown, /code: 'PARAMETER_INVALID'/);
  assert.doesNotMatch(shown, /Headers/);
  assert.ok(error.stack?.startsWith("InvalidRequestError: amount tiene que ser"));
});

test("param es null sin field", () => {
  const error = makeError(400, { error: { code: "INVALID_JSON", message: "x", data: null } });
  assert.ok(error instanceof InvalidRequestError);
  assert.equal(error.param, null);
});

test("PAYMENT_NOT_REFUNDABLE con y sin reason", () => {
  const withReason = makeError(409, {
    error: {
      code: "PAYMENT_NOT_REFUNDABLE",
      message: "x",
      data: { status: "succeeded", reason: "refund_window_expired" },
    },
  });
  assert.deepEqual(withReason.data, { status: "succeeded", reason: "refund_window_expired" });
  const without = makeError(409, {
    error: { code: "PAYMENT_NOT_REFUNDABLE", message: "x", data: { status: "refunded" } },
  });
  assert.equal(without.constructor, ConflictError);
  assert.deepEqual(without.data, { status: "refunded" });
});

test("CONNECTED_ACCOUNT_LOCKED trae la razón, como API_KEY_ACCOUNT_LOCKED", () => {
  const error = makeError(403, {
    error: {
      code: "CONNECTED_ACCOUNT_LOCKED",
      message: "La cuenta conectada no puede operar en este momento.",
      data: { reason: "user_blocked" },
    },
  });
  assert.equal(error.constructor, PermissionDeniedError);
  assert.deepEqual(error.data, { reason: "user_blocked" });
});

test("PAYMENT_NOT_PENDING lleva el estado del pago en data", () => {
  const error = makeError(409, {
    error: {
      code: "PAYMENT_NOT_PENDING",
      message: "Solo podés simular la transferencia de un pago pendiente.",
      data: { status: "expired" },
    },
  });
  assert.equal(error.constructor, ConflictError);
  assert.equal(error.code, "PAYMENT_NOT_PENDING");
  assert.deepEqual(error.data, { status: "expired" });
});

test("SANDBOX_ONLY y SANDBOX_NOT_SUPPORTED son PermissionDeniedError, sin data", () => {
  const only = makeError(403, {
    error: {
      code: "SANDBOX_ONLY",
      message: "Este endpoint solo funciona en un sandbox: usá una credencial de prueba.",
      data: null,
    },
  });
  assert.equal(only.constructor, PermissionDeniedError);
  assert.equal(only.data, null);
  const notSupported = makeError(403, {
    error: {
      code: "SANDBOX_NOT_SUPPORTED",
      message: "Este endpoint todavía no está disponible en un sandbox.",
      data: null,
    },
  });
  assert.equal(notSupported.constructor, PermissionDeniedError);
  assert.equal(notSupported.code, "SANDBOX_NOT_SUPPORTED");
});

// Por qué el Facturador todavía no puede emitir: el motivo viene en data.reason.
for (const reason of [
  "not_configured",
  "checking",
  "action_required",
  "certificate_expired",
  "disabled",
]) {
  test(`FACTURADOR_NOT_READY con data.reason ${reason}: PermissionDeniedError, sin param`, () => {
    const error = makeError(403, {
      error: {
        code: "FACTURADOR_NOT_READY",
        message: FACTURADOR_NOT_READY_MESSAGE,
        data: { reason },
      },
    });
    assert.equal(error.constructor, PermissionDeniedError);
    assert.equal(error.code, "FACTURADOR_NOT_READY");
    assert.deepEqual(error.data, { reason });
    assert.equal(error.retryAfter, null);
    assert.equal("param" in error, false); // param es de InvalidRequestError
  });
}

test("VERIFICATION_NOT_CANCELABLE lleva el estado de la verificación en data", () => {
  const error = makeError(409, {
    error: {
      code: "VERIFICATION_NOT_CANCELABLE",
      message: "Solo podés cancelar verificaciones pending o in_progress.",
      data: { status: "processing" },
    },
  });
  assert.equal(error.constructor, ConflictError);
  assert.equal(error.code, "VERIFICATION_NOT_CANCELABLE");
  assert.deepEqual(error.data, { status: "processing" });
});

test("el tope de verificaciones de Identidad: RATE_LIMITED con limit y Retry-After", () => {
  const error = makeError(
    429,
    {
      error: {
        code: "RATE_LIMITED",
        message: "Llegaste al máximo de verificaciones abiertas.",
        data: { limit: "open" },
      },
    },
    { "Retry-After": "3600" },
  );
  assert.equal(error.constructor, RateLimitError);
  assert.equal(error.retryAfter, 3600);
  assert.deepEqual(error.data, { limit: "open" });
});

const UNKNOWN_CODES: Array<[number, string, typeof RayaError]> = [
  [422, "NEW_BUSINESS_RULE", UnprocessableEntityError],
  [409, "NEW_CONFLICT", ConflictError],
  [409, "IDEMPOTENCY_KEY_NEW", IdempotencyError],
  [418, "TEAPOT", InvalidRequestError],
  [410, "GONE", InvalidRequestError],
  [599, "WEIRD", APIError],
  [302, "MOVED", APIError],
];

for (const [status, code, ErrorType] of UNKNOWN_CODES) {
  test(`un código desconocido sigue al status: ${status} ${code} → ${ErrorType.name}`, () => {
    const error = makeError(status, { error: { code, message: "x", data: null } });
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
  });
}

const WITHOUT_ENVELOPE: Array<[number, unknown, typeof RayaError, string]> = [
  [502, "<html>Bad gateway</html>", APIError, "INTERNAL_ERROR"],
  [504, "", APIError, "INTERNAL_ERROR"],
  [408, "timeout", APIError, "INTERNAL_ERROR"],
  [429, "<html>Cloudflare</html>", RateLimitError, "RATE_LIMITED"],
  [404, "<h1>Not Found</h1>", NotFoundError, "INVALID_RESPONSE"],
  [403, { detail: "CSRF" }, PermissionDeniedError, "INVALID_RESPONSE"],
  [400, { error: "texto" }, InvalidRequestError, "INVALID_RESPONSE"],
  [500, ["no", "es", "un", "objeto"], APIError, "INTERNAL_ERROR"],
];

for (const [status, body, ErrorType, code] of WITHOUT_ENVELOPE) {
  test(`una respuesta ${status} sin el objeto error da ${code}`, () => {
    const error = makeError(status, body);
    assert.equal(error.constructor, ErrorType);
    assert.equal(error.code, code);
    assert.ok(error.message); // siempre hay un mensaje en castellano
    assert.equal(error.data, null);
  });
}

test("el mensaje se completa si falta el código", () => {
  const error = makeError(500, { error: { message: "Algo falló.", data: { x: 1 } } });
  assert.equal(error.code, "INTERNAL_ERROR");
  assert.equal(error.message, "Algo falló.");
  assert.deepEqual(error.data, { x: 1 });
});

test("toString sin request id ni código", () => {
  assert.equal(String(new RayaError("Hola")), "RayaError: Hola");
  assert.equal(String(new RayaError()), "RayaError: <sin mensaje>");
  assert.equal(String(new RayaError("Hola", { code: "X" })), "RayaError: Hola (X)");
});

test("los errores de conexión y de firma", () => {
  const cause = new TypeError("fetch failed");
  const error = new APIConnectionError("Sin red.", {
    code: "NETWORK_ERROR",
    shouldRetry: true,
    cause,
  });
  assert.equal(error.shouldRetry, true);
  assert.equal(error.httpStatus, null);
  assert.equal(error.cause, cause);
  assert.equal(error.headers.get("raya-request-id"), null);
  const signature = new SignatureVerificationError("Mala firma.", "t=1,v1=x", "{}");
  assert.equal(signature.sigHeader, "t=1,v1=x");
  assert.equal(signature.httpBody, "{}");
  assert.equal(signature.code, null);
  assert.equal(signature.name, "SignatureVerificationError");
});
