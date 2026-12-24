// Los objetos de ejemplo de la referencia de la API (raya.cash/llm/api.md), iguales a los de
// rayacash-python/tests/fixtures.py.

export const BALANCE = { object: "balance", available: 152340.5, currency: "ARS" };

export const TRANSFER_OUTBOUND_PENDING = {
  id: "8f4d2c1e-6b7a-4e39-9c05-2a1b3d4e5f60",
  object: "transfer",
  direction: "outbound",
  status: "pending",
  amount: 25000,
  fee: 0,
  net_amount: 25000,
  currency: "ARS",
  counterparty: {
    name: "Proveedora Ejemplo S. A.",
    tax_id: "30123456782",
    account: "0000123380736153041182",
    alias: "proveedor.ejemplo",
  },
  description: "Transferencia",
  reference: null,
  created_at: "2026-10-24T13:58:12Z",
};

export const TRANSFER_INBOUND = {
  id: "3b9e7a14-2c5d-4f86-a1b0-9d8c7e6f5a43",
  object: "transfer",
  direction: "inbound",
  status: "completed",
  amount: 48300,
  fee: 130.41,
  net_amount: 48169.59,
  currency: "ARS",
  counterparty: {
    name: "Juan Ejemplo",
    tax_id: "20123456785",
    account: "0000123319112992888845",
    alias: null,
  },
  description: "Alquiler octubre",
  reference: "K4P9W2X7M1Q8V3B6N5D0RT",
  created_at: "2026-10-24T14:05:41Z",
};

export const TRANSFER_OUTBOUND_COMPLETED = {
  ...TRANSFER_OUTBOUND_PENDING,
  status: "completed",
  reference: "R8T2N6V1X9K4M7Q3B5W0PZ",
};

export const NEXT_CURSOR =
  "MjAyNi0xMC0yNFQxMzo1ODoxMlp8OGY0ZDJjMWUtNmI3YS00ZTM5LTljMDUtMmExYjNkNGU1ZjYw";

export const TRANSFER_LIST = {
  object: "list",
  data: [TRANSFER_INBOUND, TRANSFER_OUTBOUND_COMPLETED],
  has_more: true,
  next_cursor: NEXT_CURSOR,
};

export function transferPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...TRANSFER_INBOUND, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

export const PAYMENT_ID = "c2a7e5d1-9b34-4f0a-8e62-71d5b3c9a0f8";

export const PAYMENT_PENDING = {
  id: PAYMENT_ID,
  object: "payment",
  status: "pending",
  amount: 15000,
  amount_received: null,
  currency: "ARS",
  description: "Pedido #1042",
  external_reference: "pedido-1042",
  bank_transfer: { cvu: "0000123322813466534007", alias: "raya.cash.ejemplo" },
  checkout_url: `https://raya.cash/payments/${PAYMENT_ID}`,
  return_url: "https://tienda.example.com/pedidos/1042",
  payer: null,
  // Justo después de payer, como lo manda la API: el id del merchant del pago, o null.
  merchant: null,
  failure_code: null,
  metadata: { cliente_id: "8812" },
  expires_at: "2026-10-25T14:00:00Z",
  paid_at: null,
  refunded_at: null,
  created_at: "2026-10-24T14:00:00Z",
};

export const PAYMENT_SUCCEEDED = {
  ...PAYMENT_PENDING,
  status: "succeeded",
  amount_received: 15000,
  payer: {
    name: "María Ejemplo",
    tax_id: "27123456781",
    account: "0000123300602983525937",
  },
  paid_at: "2026-10-24T14:12:09Z",
};

export const PAYMENT_REFUNDED = {
  ...PAYMENT_SUCCEEDED,
  status: "refunded",
  refunded_at: "2026-10-24T15:30:00Z",
};

// Un pago de monto abierto (creado sin amount): las mismas 19 claves, en el mismo orden, con amount
// en null mientras no llega la transferencia y checkout_url en /pago/<id>, la página sin monto.
export const OPEN_PAYMENT_ID = "8f3b2c71-5d4e-4a96-b0c8-2e7f1a9d6c53";
export const PAYMENT_OPEN_PENDING = {
  ...PAYMENT_PENDING,
  id: OPEN_PAYMENT_ID,
  amount: null,
  description: "Donación",
  external_reference: "donacion-731",
  checkout_url: `https://raya.cash/pago/${OPEN_PAYMENT_ID}`,
  return_url: null,
  metadata: {},
};

// Pagado: la primera transferencia es su monto, así que amount es igual a amount_received.
export const PAYMENT_OPEN_SUCCEEDED = {
  ...PAYMENT_OPEN_PENDING,
  status: "succeeded",
  amount: 2750.5,
  amount_received: 2750.5,
  payer: {
    name: "María Ejemplo",
    tax_id: "27123456781",
    account: "0000123300602983525937",
  },
  paid_at: "2026-10-24T14:12:09Z",
};

// Un pago de antes de que la API sumara merchant (el replay de una Idempotency-Key vieja o un
// webhook reenviado, cuyo body se guardó una vez): sin la clave. El SDK no la exige.
const { merchant: _merchant, ...paymentBeforeMerchant } = PAYMENT_SUCCEEDED;
export const PAYMENT_SUCCEEDED_WITHOUT_MERCHANT = paymentBeforeMerchant;

// Un evento de antes de que la API sumara livemode (y merchant, que llegó después): sin los dos.
export const EVENT_PAYMENT_SUCCEEDED = {
  id: "evt_4mQ8sT2vX7bN1kR5wZ9cH3jL",
  object: "event",
  type: "payment.succeeded",
  api_version: "2026-10-23",
  created_at: "2026-10-24T14:12:09Z",
  data: { object: PAYMENT_SUCCEEDED_WITHOUT_MERCHANT },
};

// Vectores fijos de la firma (raya-api webhooks/tests_crypto.py y api.md).
export const WEBHOOK_TEST_BODY = Buffer.from(
  '{"id":"evt_test","object":"event","type":"webhook.test"}',
);
export const WEBHOOK_TEST_TIMESTAMP = 1700000000;
export const WEBHOOK_SECRET = "whsec_test_5f2b8c1e";
export const WEBHOOK_SIGNATURE = "2d8099cd1fe615acd8a181903c2478d2526fc47c784558a9c4e512619c4e60d8";
export const WEBHOOK_OLD_SECRET = "whsec_old_0a9d";
export const WEBHOOK_OLD_SIGNATURE =
  "8e449e40286c1e331a636dd9e38ab4a548c3c9a09733fa05205d7a10623ecc45";

// Raya Connect (api.md › Connect y Usuarios): la app Tienda Ejemplo cobra a nombre
// del comercio conectado Almacén Ejemplo, con una comisión de 500 sobre un ítem de 45000.
export const CLIENT_ID = "7650337728110670";
export const CLIENT_SECRET = "raya_cs_live_Qx9Km2Pr4Tv6Wy8Za1Bc3De5Fg7Hj0KnLm2Np4Qr6St8Uv0W";
export const OAUTH_CODE = "c0d3ejemploQx9Km2Pr4Tv6Wy8Za1Bc3De5Fg7Hj0Kn";
export const REDIRECT_URI = "https://tienda.example.com/raya/callback";
export const USER_ID = "9d4f2b7e-3c61-4e0a-9b8f-2a5c7d1e6f40";
export const ACCESS_TOKEN = "raya_at_live_4mQ8sT2vX7bN1kR5wZ9cH3jLpD6fG0aEyU8iO2pA5sD7fG9h";

export const OAUTH_TOKEN = {
  object: "oauth_token",
  access_token: ACCESS_TOKEN,
  token_type: "Bearer",
  scope: "orders profile",
  user_id: USER_ID,
  expires_in: null,
  refresh_token: null,
};

export const USER = {
  id: USER_ID,
  object: "user",
  type: "personal",
  email: "lucia@almacen.example.com",
  first_name: "Lucía",
  last_name: "Ejemplo",
  full_name: "Lucía Ejemplo",
  identification: { type: "DNI", number: "34567890" },
  tax_id: "27345678901",
  phone: "+5493415550123",
  date_of_birth: "1990-05-17",
  sex: "F",
  nationality: "Argentina",
  address: {
    street: "Calle Ejemplo",
    number: "1234",
    floor: "2",
    apartment: "B",
    city: "Rosario",
    province: "Santa Fe",
    postal_code: "2000",
    country: "Argentina",
  },
  identity_verified: true,
  verified_at: "2026-10-24T15:35:08Z",
  business: null,
  merchant: { name: "Almacén Ejemplo", image: null },
  created_at: "2026-10-24T15:30:12Z",
};

export const ORDER_ID = "e7b3a9c2-4d1f-4a8e-b6c0-5f2d9e8a7b61";
export const NOTIFICATION_URL = "we_3fN8kQ2vX7mB1pR5tZ9cW4yD";
export const ORDER_ITEMS = [{ title: "Pedido 1042", quantity: 1, unit_price: 45000 }];
export const ORDER_BACK_URLS = {
  success: "https://tienda.example.com/pedidos/1042",
  failure: "https://tienda.example.com/pedidos/1042/error",
};

export const ORDER_PENDING = {
  id: ORDER_ID,
  object: "connect.order",
  status: "pending",
  amount: 45000,
  fee: 500,
  net_amount: 44500,
  amount_received: null,
  currency: "ARS",
  items: ORDER_ITEMS,
  description: "Pedido 1042",
  external_reference: "pedido-1042",
  account: USER_ID,
  bank_transfer: { cvu: "0000123390456538582824", alias: "raya.cash.ejemplo" },
  checkout_url: `https://raya.cash/checkout/${ORDER_ID}`,
  back_urls: ORDER_BACK_URLS,
  auto_return: "approved",
  notification_url: NOTIFICATION_URL,
  payer: null,
  failure_code: null,
  metadata: { pedido_id: "1042" },
  expires_at: "2026-10-25T16:00:00Z",
  paid_at: null,
  refunded_at: null,
  created_at: "2026-10-24T16:00:00Z",
};

export const ORDER_SUCCEEDED = {
  ...ORDER_PENDING,
  status: "succeeded",
  amount_received: 45000,
  payer: {
    name: "María Ejemplo",
    tax_id: "27123456781",
    account: "0000123300602983525937",
  },
  paid_at: "2026-10-24T16:07:41Z",
};

export const ORDER_REFUNDED = {
  ...ORDER_SUCCEEDED,
  status: "refunded",
  refunded_at: "2026-10-24T17:20:00Z",
};

export const EVENT_ORDER_SUCCEEDED = {
  id: "evt_7kP2mW9xB4nT1rV6yZ3cQ8jH",
  object: "event",
  type: "connect.order.succeeded",
  api_version: "2026-10-23",
  created_at: "2026-10-24T16:07:41Z",
  data: { object: ORDER_SUCCEEDED },
};

// Los payouts de Raya Connect (api.md › Connect): Tienda Ejemplo le envía a una vendedora desde su
// saldo. La comisión no da un porcentaje redondo a propósito: no es un valor fijo del contrato.
export const PAYOUT_ID = "4f6a1d8b-2e37-4c95-8a10-7b3e9d2c5f14";
export const PAYOUT_DESTINATION = "0000123305838495183140";

export const PAYOUT_PENDING = {
  id: PAYOUT_ID,
  object: "connect.payout",
  status: "pending",
  amount: 60000,
  processing_fee: 870.25,
  net_amount: 59129.75,
  currency: "ARS",
  origin: {
    account: "0000123368198805021689",
    alias: "raya.cash.ejemplo",
    name: "Tienda Ejemplo",
  },
  counterparty: {
    name: "Ana Ejemplo",
    tax_id: "20345678902",
    account: PAYOUT_DESTINATION,
    alias: "ana.ejemplo",
  },
  reference: null,
  created_at: "2026-10-24T17:40:06Z",
};

export const PAYOUT_COMPLETED = {
  ...PAYOUT_PENDING,
  status: "completed",
  reference: "M7Q2X9T4K1V6N3B8R5W0ZD",
};

export const PAYOUT_LIST = {
  object: "list",
  data: [PAYOUT_COMPLETED],
  has_more: false,
  next_cursor: null,
};

export function payoutPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...PAYOUT_COMPLETED, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

// Identidad (api.md › Identidad, los mismos que la referencia raya.cash/api/identity), con datos
// sintéticos. Los montos son ilustrativos: nunca una tarifa real.
export const VERIFICATION_ID = "idv_3kT9vQ2mXw7Lp0aBcD4eF6gH";
export const BIOMETRIC_VERIFICATION_ID = "idv_8Zr2Nf6Kq1Yc5Wd9Ht3Jm7Pa";

export const VERIFICATION_PENDING = {
  id: VERIFICATION_ID,
  object: "identity.verification",
  type: "document",
  status: "pending",
  url: `https://raya.cash/identity/${VERIFICATION_ID}`,
  external_reference: "cliente-8812",
  metadata: { plan: "pro" },
  return_url: "https://tienda.example.com/cuenta",
  reference: null,
  decline_reason: null,
  checks: {
    document: { status: "pending" },
    liveness: { status: "pending", confidence: null },
    face_match: { status: "pending", similarity: null },
    registry: { status: "pending", data_match: null, face_match: null },
  },
  person: null,
  amount: null,
  currency: "ARS",
  created_at: "2026-10-24T18:00:00Z",
  started_at: null,
  submitted_at: null,
  completed_at: null,
  expires_at: "2026-10-25T18:00:00Z",
};

export const VERIFICATION_PERSON = {
  first_name: "María Laura",
  last_name: "Ejemplo",
  document_type: "DNI",
  document_number: "12345678",
  sex: "F",
  birth_date: "1990-01-31",
  nationality: "Argentina",
  cuil: "27123456781",
  address: {
    street: "Calle Ejemplo",
    number: "1234",
    floor: null,
    apartment: null,
    city: "Rosario",
    municipality: "Rosario",
    province: "Santa Fe",
    postal_code: "2000",
    country: "Argentina",
  },
  document: { copy: "A", issue_date: "2020-01-31", expiry_date: "2035-01-31" },
};

const VERIFICATION_STAMPS = {
  started_at: "2026-10-24T18:07:12Z",
  submitted_at: "2026-10-24T18:09:40Z",
  completed_at: "2026-10-24T18:09:58Z",
};

export const VERIFICATION_VERIFIED = {
  ...VERIFICATION_PENDING,
  status: "verified",
  checks: {
    document: { status: "passed" },
    liveness: { status: "passed", confidence: 99.1 },
    face_match: { status: "passed", similarity: 97.4 },
    registry: { status: "passed", data_match: true, face_match: "hit" },
  },
  person: VERIFICATION_PERSON,
  amount: 1000,
  ...VERIFICATION_STAMPS,
};

export const VERIFICATION_DECLINED = {
  ...VERIFICATION_PENDING,
  status: "declined",
  decline_reason: {
    code: "registry_data_mismatch",
    message:
      "Los datos del documento no coinciden con los del Registro Nacional de las Personas (RENAPER).",
  },
  checks: {
    document: { status: "passed" },
    liveness: { status: "passed", confidence: 99.1 },
    face_match: { status: "passed", similarity: 97.4 },
    registry: { status: "failed", data_match: false, face_match: null },
  },
  ...VERIFICATION_STAMPS,
};

export const VERIFICATION_CANCELED = {
  ...VERIFICATION_PENDING,
  status: "canceled",
  completed_at: "2026-10-24T18:30:00Z",
};

export const VERIFICATION_BIOMETRIC_VERIFIED = {
  ...VERIFICATION_VERIFIED,
  id: BIOMETRIC_VERIFICATION_ID,
  type: "biometric",
  url: `https://raya.cash/identity/${BIOMETRIC_VERIFICATION_ID}`,
  return_url: null,
  reference: VERIFICATION_ID,
  checks: {
    document: { status: "not_applicable" },
    liveness: { status: "passed", confidence: 99.1 },
    face_match: { status: "passed", similarity: 98.2 },
    registry: { status: "not_applicable", data_match: null, face_match: null },
  },
  amount: 400,
  created_at: "2026-10-24T20:00:00Z",
  started_at: "2026-10-24T20:02:10Z",
  submitted_at: "2026-10-24T20:03:05Z",
  completed_at: "2026-10-24T20:03:05Z",
  expires_at: "2026-10-25T20:00:00Z",
};

export const VERIFICATION_NEXT_CURSOR =
  "MjAyNi0xMC0yNFQxODowMDowMFp8aWR2XzNrVDl2UTJtWHc3THAwYUJjRDRlRjZnSA";

export const VERIFICATION_LIST = {
  object: "list",
  data: [VERIFICATION_BIOMETRIC_VERIFIED, VERIFICATION_VERIFIED],
  has_more: true,
  next_cursor: VERIFICATION_NEXT_CURSOR,
};

export function verificationPage(
  ids: string[],
  nextCursor: string | null,
): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...VERIFICATION_VERIFIED, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

function verificationFile(name: string): { url: string; expires_at: string } {
  return {
    url: `https://files.example.com/${VERIFICATION_ID}/${name}.jpg?signature=ejemplo`,
    expires_at: "2026-10-24T18:25:00Z",
  };
}

export const VERIFICATION_FILES = {
  object: "identity.verification_files",
  front: verificationFile("front"),
  back: verificationFile("back"),
  selfie: verificationFile("selfie"),
};

// Los eventos traen la verificación siempre con person en null, y livemode en true, como todo evento
// de una cuenta real.
export const EVENT_VERIFICATION_VERIFIED = {
  id: "evt_7cW2pL9xT4bN6kR1mZ8vH3jQ",
  object: "event",
  type: "identity.verification.verified",
  api_version: "2026-10-23",
  created_at: "2026-10-24T18:09:58Z",
  livemode: true,
  data: { object: { ...VERIFICATION_VERIFIED, person: null } },
};

export const EVENT_VERIFICATION_CANCELED = {
  id: "evt_2nK8fR5yW3cV7qL1pX9dG4sM",
  object: "event",
  type: "identity.verification.canceled",
  api_version: "2026-10-23",
  created_at: "2026-10-24T18:30:00Z",
  livemode: true,
  data: { object: VERIFICATION_CANCELED },
};

// Un sandbox (api.md › Sandbox): sus credenciales de prueba, un pago de prueba (el CVU de prueba,
// que empieza con 00000002 y no existe, el alias sandbox.no.transferir y la página /sandbox/pay),
// el pagador fijo que deja la transferencia simulada y una orden de Raya Connect de un usuario de
// prueba. Sintéticos, como los demás.
export const SANDBOX_SECRET_KEY = "raya_sk_test_0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKL";
// El access_token de un usuario de prueba: oauth.token con el client_secret de prueba de la app.
export const SANDBOX_ACCESS_TOKEN = "raya_at_test_ZYXWVUTSRQPONMLKJIHGFEDCBAzyxwvutsrqponmlkjihgfe";
export const SANDBOX_PAYMENT_ID = "3bcae2bd-d5ae-4a6d-bb21-aef5e2693d16";
export const SANDBOX_ORDER_ID = "9118c0e4-a481-46ea-a241-3751453bd96a";
export const SANDBOX_TEST_USER_ID = "f5fef29c-d807-4f8d-8b74-8922f88efd9a";
export const SANDBOX_PAYER = {
  name: "Pagador de prueba",
  tax_id: "20000000001",
  account: "0000000200000000000001",
};

export const SANDBOX_PAYMENT_PENDING = {
  id: SANDBOX_PAYMENT_ID,
  object: "payment",
  status: "pending",
  amount: 15000,
  amount_received: null,
  currency: "ARS",
  description: "Pedido #1042",
  external_reference: "pedido-1042",
  bank_transfer: { cvu: "0000000271946305829174", alias: "sandbox.no.transferir" },
  checkout_url: `https://raya.cash/sandbox/pay/${SANDBOX_PAYMENT_ID}`,
  return_url: null,
  payer: null,
  merchant: null,
  failure_code: null,
  metadata: {},
  expires_at: "2026-11-12T14:00:00Z",
  paid_at: null,
  refunded_at: null,
  created_at: "2026-11-11T14:00:00Z",
};

export const SANDBOX_PAYMENT_SUCCEEDED = {
  ...SANDBOX_PAYMENT_PENDING,
  status: "succeeded",
  amount_received: 15000,
  payer: SANDBOX_PAYER,
  paid_at: "2026-11-11T14:05:12Z",
};

// Simulado con un amount menor: failed, sin el reembolso automático de una cuenta real.
export const SANDBOX_PAYMENT_FAILED = {
  ...SANDBOX_PAYMENT_PENDING,
  status: "failed",
  amount_received: 1000,
  payer: SANDBOX_PAYER,
  failure_code: "amount_mismatch",
};

// Un pago de prueba de monto abierto: checkout_url sigue en /sandbox/pay/<id> (el sandbox gana).
// Se simula con un amount, que queda como amount y amount_received.
export const SANDBOX_PAYMENT_OPEN_PENDING = {
  ...SANDBOX_PAYMENT_PENDING,
  amount: null,
  description: "Donación",
};
export const SANDBOX_PAYMENT_OPEN_SUCCEEDED = {
  ...SANDBOX_PAYMENT_OPEN_PENDING,
  status: "succeeded",
  amount: 1500.5,
  amount_received: 1500.5,
  payer: SANDBOX_PAYER,
  paid_at: "2026-11-11T14:05:12Z",
};

export const SANDBOX_ORDER_SUCCEEDED = {
  id: SANDBOX_ORDER_ID,
  object: "connect.order",
  status: "succeeded",
  amount: 1500,
  fee: 10,
  net_amount: 1490,
  amount_received: 1500,
  currency: "ARS",
  items: [{ title: "Pedido 7", quantity: 1, unit_price: 1500 }],
  description: "Pedido 7",
  external_reference: null,
  account: SANDBOX_TEST_USER_ID,
  bank_transfer: { cvu: "0000000250812748792077", alias: "sandbox.no.transferir" },
  checkout_url: `https://raya.cash/checkout/${SANDBOX_ORDER_ID}`,
  back_urls: { success: null, failure: null },
  auto_return: null,
  notification_url: null,
  payer: SANDBOX_PAYER,
  failure_code: null,
  metadata: {},
  expires_at: "2026-11-12T14:10:00Z",
  paid_at: "2026-11-11T14:12:40Z",
  refunded_at: null,
  created_at: "2026-11-11T14:10:00Z",
};

// Un evento de un sandbox: livemode en false, entre created_at y data, como lo arma la API.
export const EVENT_SANDBOX_PAYMENT_SUCCEEDED = {
  id: "evt_9tR3kW7nB2xL5qV8mZ1cH6jP",
  object: "event",
  type: "payment.succeeded",
  api_version: "2026-10-23",
  created_at: "2026-11-11T14:05:12Z",
  livemode: false,
  data: { object: SANDBOX_PAYMENT_SUCCEEDED },
};

// Raya PSP (los datos de ejemplo de raya.cash/api/psp, sintéticos): María Laura Ejemplo, una
// clienta persona humana creada con su verificación de Identidad, y Distribuidora Ejemplo S. A., una
// persona jurídica. Los CUIL y CUIT tienen el verificador cambiado a propósito, el CVU y el alias no
// pueden existir (el alias lleva un guion bajo) y las comisiones no dejan deducir un porcentaje.
export const PSP_CUSTOMER_ID = "pspc_7Hq2Lm9Xw4Tz1Bv8Nc3Kd6Rf";
export const PSP_COMPANY_ID = "pspc_5Ns1Ve8Jt3Wd0Hx6Pq9Bk2Gm";
export const PSP_OUTBOUND_ID = "pspt_4Wm8Qd2Zr6Yk0Ps3Hj7Ln1Cx";
export const PSP_INBOUND_ID = "pspt_9Bf5Tn2Gv8Xc4Mr0Ka6Wq3Ez";
export const PSP_DOCUMENT_REQUEST_ID = "pspd_2Kx7Rb4Np9Va1Dm6Ys3Lh8Qt";
export const PSP_TAX_ID = "27123456781";
export const PSP_COMPANY_TAX_ID = "30712345672";
export const PSP_ACCOUNT = "0000123300537571545575";
// A quién le transferís en nombre de la clienta: la proveedora de Crear una transferencia.
export const PSP_DESTINATION = "0000123380736153041182";
export const PSP_PHOTO_URLS = {
  document_front_url: "https://archivos.example.com/kyc/cliente-8812/dni-frente.jpg",
  document_back_url: "https://archivos.example.com/kyc/cliente-8812/dni-dorso.jpg",
  selfie_url: "https://archivos.example.com/kyc/cliente-8812/selfie.jpg",
};

const PSP_CVU = {
  account: PSP_ACCOUNT,
  alias: "maria_ejemplo",
  holder_name: "MARIA LAURA EJEMPLO",
  status: "active",
  created_at: "2026-10-24T13:05:12Z",
  closed_at: null,
};

// Recién creada con su verificación de Identidad: 201, con el CVU y el alias.
export const PSP_CUSTOMER_ACTIVE = {
  id: PSP_CUSTOMER_ID,
  object: "psp.customer",
  status: "active",
  person_type: "F",
  tax_id: PSP_TAX_ID,
  name: "María Laura Ejemplo",
  balance: 0,
  currency: "ARS",
  cvu: PSP_CVU,
  blocked_by: null,
  identity_verification: VERIFICATION_ID,
  decline_reason: null,
  external_reference: "cliente-8812",
  metadata: { plan: "pro" },
  created_at: "2026-10-24T13:05:09Z",
};

// Más tarde, con saldo: lo que recibió menos lo que se transfirió en su nombre.
export const PSP_CUSTOMER_WITH_BALANCE = { ...PSP_CUSTOMER_ACTIVE, balance: 23649.5 };

// Con las fotos: 202, mientras validamos la identidad (sin CVU todavía).
export const PSP_CUSTOMER_VERIFYING = {
  ...PSP_CUSTOMER_ACTIVE,
  status: "verifying",
  cvu: null,
  identity_verification: null,
};

// 202 mientras creamos el CVU: puede traer el número con el alias todavía en null.
export const PSP_CUSTOMER_PENDING = {
  ...PSP_CUSTOMER_ACTIVE,
  status: "pending",
  cvu: { ...PSP_CVU, alias: null },
};

export const PSP_CUSTOMER_BLOCKED = {
  ...PSP_CUSTOMER_WITH_BALANCE,
  status: "blocked",
  blocked_by: "account",
};

// CVU dado de baja: conserva el saldo, y la baja en el banco sigue en curso (closing).
export const PSP_CUSTOMER_CLOSED = {
  ...PSP_CUSTOMER_WITH_BALANCE,
  status: "closed",
  cvu: { ...PSP_CVU, status: "closing", closed_at: "2026-10-24T19:00:00Z" },
};

export const PSP_CUSTOMER_REJECTED = {
  ...PSP_CUSTOMER_VERIFYING,
  status: "rejected",
  decline_reason: {
    code: "face_mismatch",
    message: "No pudimos confirmar que la selfie sea de la misma persona del DNI.",
  },
};

export const PSP_CUSTOMER_FAILED = {
  ...PSP_CUSTOMER_ACTIVE,
  status: "failed",
  cvu: null,
  decline_reason: {
    code: "bank_rejected",
    message: "El banco rechazó el alta del CVU. Podés volver a intentarlo con recrear.",
  },
};

// Una persona jurídica: sin prueba biométrica, 202 mientras la revisamos.
export const PSP_COMPANY_VERIFYING = {
  id: PSP_COMPANY_ID,
  object: "psp.customer",
  status: "verifying",
  person_type: "J",
  tax_id: PSP_COMPANY_TAX_ID,
  name: "Distribuidora Ejemplo S. A.",
  balance: 0,
  currency: "ARS",
  cvu: null,
  blocked_by: null,
  identity_verification: null,
  decline_reason: null,
  external_reference: "empresa-42",
  metadata: {},
  created_at: "2026-10-24T13:20:00Z",
};

export const PSP_CUSTOMER_BALANCE = {
  object: "psp.customer_balance",
  customer: PSP_CUSTOMER_ID,
  available: 23649.5,
  transferable: 23649.5,
  currency: "ARS",
};

export const PSP_TRANSFER_OUTBOUND_PENDING = {
  id: PSP_OUTBOUND_ID,
  object: "psp.transfer",
  customer: PSP_CUSTOMER_ID,
  direction: "outbound",
  status: "pending",
  amount: 18350.5,
  fee: 61.37,
  net_amount: 18289.13,
  currency: "ARS",
  account: PSP_ACCOUNT,
  counterparty: {
    name: "Proveedora Ejemplo S. A.",
    tax_id: "30123456782",
    account: PSP_DESTINATION,
    alias: "proveedor.ejemplo",
  },
  description: "Transferencia",
  reference: null,
  created_at: "2026-10-24T15:20:31Z",
};

export const PSP_TRANSFER_OUTBOUND_COMPLETED = {
  ...PSP_TRANSFER_OUTBOUND_PENDING,
  status: "completed",
  reference: "P5W9K2T7N4X1R8M3V6B0QH",
};

export const PSP_TRANSFER_INBOUND = {
  id: PSP_INBOUND_ID,
  object: "psp.transfer",
  customer: PSP_CUSTOMER_ID,
  direction: "inbound",
  status: "completed",
  amount: 42000,
  fee: 133.9,
  net_amount: 41866.1,
  currency: "ARS",
  account: PSP_ACCOUNT,
  counterparty: {
    name: "Juan Ejemplo",
    tax_id: "20123456785",
    account: "0000123319112992888845",
    alias: null,
  },
  description: "Alquiler noviembre",
  reference: "H3V8N1Q6X9T2K7M4R5B0WD",
  created_at: "2026-10-24T14:47:03Z",
};

export const PSP_BALANCE = {
  object: "psp.balance",
  available: 640200.5,
  customers_balance: 512875.25,
  currency: "ARS",
};

export const PSP_DOCUMENT_REQUEST = {
  id: PSP_DOCUMENT_REQUEST_ID,
  object: "psp.document_request",
  customer: PSP_CUSTOMER_ID,
  status: "open",
  subject: "Origen de los fondos",
  message: "Mandanos un comprobante del origen de los fondos que recibió este cliente en octubre.",
  created_at: "2026-10-24T18:40:00Z",
  submitted_at: null,
  closed_at: null,
};

export const PSP_CUSTOMER_NEXT_CURSOR =
  "MjAyNi0xMC0yNFQxMzowNTowOVp8cHNwY183SHEyTG05WHc0VHoxQnY4TmMzS2Q2UmY";

export const PSP_CUSTOMER_LIST = {
  object: "list",
  data: [PSP_CUSTOMER_WITH_BALANCE, PSP_COMPANY_VERIFYING],
  has_more: true,
  next_cursor: PSP_CUSTOMER_NEXT_CURSOR,
};

export const PSP_TRANSFER_LIST = {
  object: "list",
  data: [PSP_TRANSFER_OUTBOUND_COMPLETED, PSP_TRANSFER_INBOUND],
  has_more: false,
  next_cursor: null,
};

export function pspCustomerPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...PSP_CUSTOMER_WITH_BALANCE, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

export function pspTransferPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...PSP_TRANSFER_INBOUND, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

// Los eventos traen el objeto como estaba en ese momento, con livemode en true: Raya PSP no está
// en el sandbox.
export const EVENT_PSP_CUSTOMER_ACTIVATED = {
  id: "evt_5hN2qW8xK3cV9mR1tZ6bL4jP",
  object: "event",
  type: "psp.customer.activated",
  api_version: "2026-10-23",
  created_at: "2026-10-24T13:05:12Z",
  livemode: true,
  data: { object: PSP_CUSTOMER_ACTIVE },
};

export const EVENT_PSP_TRANSFER_RECEIVED = {
  id: "evt_8rT4mK1xW6bN3qV9cZ2hJ7pL",
  object: "event",
  type: "psp.transfer.received",
  api_version: "2026-10-23",
  created_at: "2026-10-24T14:47:03Z",
  livemode: true,
  data: { object: PSP_TRANSFER_INBOUND },
};

export const EVENT_PSP_DOCUMENT_REQUEST_CREATED = {
  id: "evt_3jL7pX2mQ9vK5tR8bN1cW6hZ",
  object: "event",
  type: "psp.document_request.created",
  api_version: "2026-10-23",
  created_at: "2026-10-24T18:40:00Z",
  livemode: true,
  data: { object: PSP_DOCUMENT_REQUEST },
};

// El Facturador (los datos de ejemplo de raya.cash/api/invoices, sintéticos): una Factura B de 15000
// a un consumidor final con DNI 12345678, desde el punto de venta 5. El neto es el total / 1,21
// redondeado al centavo (al par) y el IVA, lo que falta para el total, como lo calcula la API. El
// CAE y los mensajes de ARCA son inventados.
export const INVOICE_ID = "inv_4Rt8Wq2Zm6Xk0Np3Hj7Lc1Vb";
export const INVOICE_REJECTED_ID = "inv_9Kd3Xv7Bn1Qw5Ty8Mc2Hf6Rp";
export const INVOICE_FAILED_ID = "inv_2Hs6Lm0Ta4Ye8Wk1Zq5Nd9Gc";
export const INVOICE_TYPE_C_ID = "inv_7Vb1Pq5Jr9Cx3Fm6Ks0Wt4Ly";
export const INVOICE_DNI = "12345678";
export const INVOICE_CAE = "76543210987654";

// Recién creada: 202, mientras la emitimos (sin número ni CAE todavía).
export const INVOICE_PENDING = {
  id: INVOICE_ID,
  object: "invoice",
  type: "B",
  status: "pending",
  amount: 15000,
  net_amount: 12396.69,
  vat_amount: 2603.31,
  currency: "ARS",
  dni: INVOICE_DNI,
  point_of_sale: 5,
  number: null,
  concept: "products",
  cae: null,
  cae_expires_on: null,
  issued_on: null,
  failure_reason: null,
  arca_messages: [],
  metadata: { pedido_id: "1042" },
  issued_at: null,
  created_at: "2026-11-18T14:30:05Z",
};

// ARCA la autorizó: con su número, su CAE, el vencimiento del CAE y la fecha del comprobante.
export const INVOICE_ISSUED = {
  ...INVOICE_PENDING,
  status: "issued",
  number: 1234,
  cae: INVOICE_CAE,
  cae_expires_on: "2026-11-28",
  issued_on: "2026-11-18",
  issued_at: "2026-11-18T14:30:09Z",
};

// ARCA la rechazó (un rechazo del detalle): el motivo y las observaciones de ARCA, tal como llegan.
export const INVOICE_REJECTED = {
  ...INVOICE_PENDING,
  id: INVOICE_REJECTED_ID,
  status: "rejected",
  failure_reason: {
    code: "arca_rejected",
    message: "ARCA rechazó la factura: arca_messages dice por qué.",
  },
  arca_messages: [
    {
      type: "observation",
      code: 10063,
      message: "Mensaje de ejemplo de ARCA: el documento del receptor no es válido.",
    },
  ],
  created_at: "2026-11-18T15:02:41Z",
};

// No la pudimos emitir y no quedó registrada en ARCA.
export const INVOICE_FAILED = {
  ...INVOICE_PENDING,
  id: INVOICE_FAILED_ID,
  status: "failed",
  failure_reason: {
    code: "not_issued",
    message: "No pudimos emitirla y no quedó registrada en ARCA. Creala de nuevo.",
  },
  created_at: "2026-11-17T09:12:30Z",
};

// Una Factura C (Monotributo): sin IVA, con el neto igual al total, y de servicios.
export const INVOICE_TYPE_C_ISSUED = {
  ...INVOICE_ISSUED,
  id: INVOICE_TYPE_C_ID,
  type: "C",
  net_amount: 15000,
  vat_amount: null,
  number: 87,
  concept: "services",
  cae: "76543210987655",
  arca_messages: [
    {
      type: "observation",
      code: 10217,
      message: "Mensaje de ejemplo de ARCA: una observación que no impide la emisión.",
    },
  ],
};

export const INVOICE_NEXT_CURSOR =
  "MjAyNi0xMS0xOFQxNDozMDowNVp8aW52XzRSdDhXcTJabTZYazBOcDNIajdMYzFWYg";

export const INVOICE_LIST = {
  object: "list",
  data: [INVOICE_REJECTED, INVOICE_ISSUED],
  has_more: true,
  next_cursor: INVOICE_NEXT_CURSOR,
};

export function invoicePage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...INVOICE_ISSUED, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

// Los eventos traen la factura como estaba en ese momento, con livemode en true: el Facturador no
// está en el sandbox.
export const EVENT_INVOICE_ISSUED = {
  id: "evt_6pR3wK9xN2cV7mT1qZ5bL8jH",
  object: "event",
  type: "invoice.issued",
  api_version: "2026-10-23",
  created_at: "2026-11-18T14:30:09Z",
  livemode: true,
  data: { object: INVOICE_ISSUED },
};

// Merchants (los datos de ejemplo de raya.cash/api/payments/merchants, sintéticos): Panadería
// Ejemplo, una empresa en cuyo nombre cobrás, y Juana Ejemplo, una persona humana con su CUIL. Los
// CUIT y CUIL tienen el verificador cambiado a propósito. El descriptor es el que registró el
// banco: en mayúsculas y sin tildes.
export const MERCHANT_ID = "mch_8fK2nQ4xLz7Rb1Tv9Wc3Yd5H";
export const MERCHANT_OTHER_ID = "mch_5Rt2Wq8Zm1Xk7Np4Hj0Lc6Vb";
export const MERCHANT_TAX_ID = "30715986423";

// Recién creado: 201, active.
export const MERCHANT_ACTIVE = {
  id: MERCHANT_ID,
  object: "merchant",
  name: "Panadería Ejemplo",
  descriptor: "PANADERIA EJEMPLO",
  tax_id: MERCHANT_TAX_ID,
  status: "active",
  deactivated_by: null,
  created_at: "2026-11-27T14:00:00Z",
};

// Con el nombre y el descriptor nuevos: los pagos nuevos salen con este descriptor.
export const MERCHANT_UPDATED = {
  ...MERCHANT_ACTIVE,
  name: "Panadería Ejemplo Centro",
  descriptor: "PANADERIA EJEMPLO CENTRO",
};

// Desactivado por vos: no acepta pagos nuevos y lo podés reactivar.
export const MERCHANT_INACTIVE = {
  ...MERCHANT_ACTIVE,
  status: "inactive",
  deactivated_by: "account",
};

// Desactivado por Raya: no lo podés reactivar ni actualizar.
export const MERCHANT_DEACTIVATED_BY_RAYA = {
  ...MERCHANT_ACTIVE,
  status: "inactive",
  deactivated_by: "raya",
};

// Otro merchant de la cuenta, más nuevo y desactivado por vos: una persona humana, con su CUIL.
export const MERCHANT_OTHER_INACTIVE = {
  id: MERCHANT_OTHER_ID,
  object: "merchant",
  name: "Juana Ejemplo",
  descriptor: "JUANA EJEMPLO",
  tax_id: "27234567892",
  status: "inactive",
  deactivated_by: "account",
  created_at: "2026-11-27T15:30:00Z",
};

export const MERCHANT_NEXT_CURSOR =
  "MjAyNi0xMS0yN1QxNDowMDowMFp8bWNoXzhmSzJuUTR4THo3UmIxVHY5V2MzWWQ1SA";

// Del más nuevo al más viejo.
export const MERCHANT_LIST = {
  object: "list",
  data: [MERCHANT_OTHER_INACTIVE, MERCHANT_ACTIVE],
  has_more: true,
  next_cursor: MERCHANT_NEXT_CURSOR,
};

export function merchantPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...MERCHANT_ACTIVE, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

// Un pago con merchant: su CVU sale a nombre del descriptor del merchant y el pago trae su id.
export const PAYMENT_WITH_MERCHANT = { ...PAYMENT_PENDING, merchant: MERCHANT_ID };

// En un sandbox: un merchant de prueba (su mch_ no existe en tu cuenta real) y un pago con él, que
// muestra el mismo CVU de prueba que los demás.
export const SANDBOX_MERCHANT_ID = "mch_2Pk9Yd4Tw7Bn0Qx3Lm6Hc1Rv";
export const SANDBOX_MERCHANT = {
  ...MERCHANT_ACTIVE,
  id: SANDBOX_MERCHANT_ID,
  created_at: "2026-11-27T16:00:00Z",
};
export const SANDBOX_PAYMENT_WITH_MERCHANT = {
  ...SANDBOX_PAYMENT_PENDING,
  merchant: SANDBOX_MERCHANT_ID,
};

// Links de pago (los ejemplos de raya.cash/api/payment-links, sintéticos; los mismos en los tres
// SDKs). Un producto recién creado, el mismo con su imagen ya en nuestro CDN, y archivado, sin
// descripción y con centavos.
export const PRODUCT_ID = "prod_8kJ2mNq4RsTuVwXyZaBcDeFg";

export const PRODUCT = {
  id: "prod_8kJ2mNq4RsTuVwXyZaBcDeFg",
  object: "product",
  status: "active",
  name: "Remera negra",
  description: "Algodón peinado, talle único.",
  unit_price: 15000,
  currency: "ARS",
  image_url: null,
  created_at: "2026-12-23T15:04:05Z",
  archived_at: null,
};

export const PRODUCT_WITH_IMAGE = {
  ...PRODUCT,
  image_url: "https://cdn.raya.cash/rapidshared/0f1e2d3c4b5a69788796a5b4c3d2e1f0.jpg",
};

export const PRODUCT_ARCHIVED = {
  ...PRODUCT,
  status: "archived",
  description: null,
  unit_price: 15000.5,
  archived_at: "2026-12-24T12:00:00Z",
};

// Un link con ese producto, recién creado y con todo por defecto.
export const PAYMENT_LINK_ID = "plink_3FhJkLmNpQrStUvWxYzAbCdE";
export const PAYMENT_LINK_ITEM_ID = "lit_7GhJkLmNpQrStUvWxYzAbCdE";
export const PAYMENT_LINK_CHECKOUT_URL = "https://checkout.raya.cash/abcdefghjkmn";

export const PAYMENT_LINK = {
  id: "plink_3FhJkLmNpQrStUvWxYzAbCdE",
  object: "payment_link",
  status: "active",
  title: "Remera negra",
  checkout_url: "https://checkout.raya.cash/abcdefghjkmn",
  open_amount: false,
  items: [
    {
      id: "lit_7GhJkLmNpQrStUvWxYzAbCdE",
      product: "prod_8kJ2mNq4RsTuVwXyZaBcDeFg",
      name: "Remera negra",
      description: "Algodón peinado, talle único.",
      unit_price: 15000,
      image_url: null,
    },
  ],
  currency: "ARS",
  promotion: null,
  recurring: false,
  max_quantity: 10,
  max_payments: null,
  collect: { email: false, dni: false, dni_each: false, phone: false, address: false },
  after_payment: { type: "message", message: null, url: null },
  sold_out: false,
  paid_count: 0,
  paid_amount: 0,
  created_at: "2026-12-23T15:04:05Z",
  deactivated_at: null,
};

// Eliminado: la respuesta de DELETE. La checkout_url es la misma.
export const PAYMENT_LINK_INACTIVE = {
  ...PAYMENT_LINK,
  status: "inactive",
  deactivated_at: "2026-12-24T12:00:00Z",
};

// Uno por pedido: un ítem suelto (product en null), una unidad y max_payments en 1.
export const PAYMENT_LINK_ORDER = {
  id: "plink_5KmNpQrStUvWxYzAbCdEfGhJ",
  object: "payment_link",
  status: "active",
  title: "Pedido 1042",
  checkout_url: "https://checkout.raya.cash/pqrstuvwxyz2",
  open_amount: false,
  items: [
    {
      id: "lit_9RsTuVwXyZaBcDeFgHjKmNpQ",
      product: null,
      name: "Pedido 1042",
      description: "3 remeras y envío",
      unit_price: 48500.5,
      image_url: null,
    },
  ],
  currency: "ARS",
  promotion: null,
  recurring: false,
  max_quantity: 1,
  max_payments: 1,
  collect: { email: true, dni: false, dni_each: false, phone: true, address: true },
  after_payment: {
    type: "redirect",
    message: null,
    url: "https://tienda.example.com/pedidos/1042",
  },
  sold_out: false,
  paid_count: 0,
  paid_amount: 0,
  created_at: "2026-12-23T15:10:00Z",
  deactivated_at: null,
};

// Una suscripción con dos productos, un 3x2, un tope y un mensaje propio, que ya tiene pagos.
export const PAYMENT_LINK_SUBSCRIPTION = {
  id: "plink_6NpQrStUvWxYzAbCdEfGhJkL",
  object: "payment_link",
  status: "active",
  title: "Club de vinos y 1 más",
  checkout_url: "https://checkout.raya.cash/3456789abcde",
  open_amount: false,
  items: [
    {
      id: "lit_2BcDeFgHjKmNpQrStUvWxYzA",
      product: "prod_4CdEfGhJkLmNpQrStUvWxYzA",
      name: "Club de vinos",
      description: null,
      unit_price: 30000,
      image_url: "https://cdn.raya.cash/rapidshared/0f1e2d3c4b5a69788796a5b4c3d2e1f0.jpg",
    },
    {
      id: "lit_3DeFgHjKmNpQrStUvWxYzAbC",
      product: "prod_5EfGhJkLmNpQrStUvWxYzAbC",
      name: "Club de cafés",
      description: null,
      unit_price: 18000,
      image_url: null,
    },
  ],
  currency: "ARS",
  promotion: { name: "3x2", buy: 3, pay: 2 },
  recurring: true,
  max_quantity: 6,
  max_payments: 100,
  collect: { email: true, dni: true, dni_each: false, phone: false, address: false },
  after_payment: { type: "message", message: "¡Bienvenido al club!", url: null },
  sold_out: false,
  paid_count: 12,
  paid_amount: 372000,
  created_at: "2026-12-01T12:00:00Z",
  deactivated_at: null,
};

// De monto abierto: sin ítems, quien paga elige el monto.
export const PAYMENT_LINK_OPEN_AMOUNT = {
  id: "plink_7QrStUvWxYzAbCdEfGhJkLmN",
  object: "payment_link",
  status: "active",
  title: "Donación",
  checkout_url: "https://checkout.raya.cash/fghjkmnpqrst",
  open_amount: true,
  items: [],
  currency: "ARS",
  promotion: null,
  recurring: false,
  max_quantity: 1,
  max_payments: null,
  collect: { email: false, dni: false, dni_each: false, phone: false, address: false },
  after_payment: { type: "message", message: null, url: null },
  sold_out: false,
  paid_count: 0,
  paid_amount: 0,
  created_at: "2026-12-23T15:04:05Z",
  deactivated_at: null,
};

// Un pago del link: un Payment como cualquiera, y su metadata dice de qué link y de qué ítem es. La
// description la arma la API, external_reference no tiene y return_url es la página del link.
export const LINK_PAYMENT_METADATA = {
  payment_link: "plink_3FhJkLmNpQrStUvWxYzAbCdE",
  item: "lit_7GhJkLmNpQrStUvWxYzAbCdE",
  quantity: 1,
};
export const LINK_PAYMENT = {
  ...PAYMENT_SUCCEEDED,
  description: "Remera negra × 1",
  external_reference: null,
  return_url: "https://checkout.raya.cash/abcdefghjkmn",
  metadata: LINK_PAYMENT_METADATA,
};

export function productPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...PRODUCT, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

export function paymentLinkPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...PAYMENT_LINK, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

/** Los pagos de un link: una página de `Payment`. */
export function linkPaymentPage(ids: string[], nextCursor: string | null): Record<string, unknown> {
  return {
    object: "list",
    data: ids.map((id) => ({ ...LINK_PAYMENT, id })),
    has_more: nextCursor !== null,
    next_cursor: nextCursor,
  };
}

// Cuentas dedicadas (los datos de ejemplo de raya.cash/api/dedicated-accounts, sintéticos): la
// cuenta de un cliente que acepta solo 45000, con el CVU de demoCvu("api-reference-cuenta-
// dedicada") de raya-web, que no puede existir, y un alias con guion bajo (tampoco), y las
// transferencias de Juan Ejemplo: una recibida y una devuelta por otro monto. Su CUIL tiene el
// verificador cambiado a propósito.
export const DEDICATED_ACCOUNT_CVU = "0000123360268641645335";
// demoCvu("sdk-cuenta-dedicada-cualquier-monto"): otra cuenta, sin amount.
export const DEDICATED_ACCOUNT_OTHER_CVU = "0000123391193620107420";
export const DEDICATED_TRANSFER_RECEIVED_ID = "dat_7Qm2Xv9Kp4Rt8Wz1Lc6Nb3Hd";
export const DEDICATED_TRANSFER_RETURNED_ID = "dat_2Fj8Tn5Yq1Ws7Kd4Mx9Pb6Rg";

// Recién creada: 201, active. No tiene id: la identifica su cvu. Es de un negocio sin vencimiento:
// expires_at en null, como en todas las de acá.
export const DEDICATED_ACCOUNT_ACTIVE = {
  cvu: "0000123360268641645335",
  object: "dedicated_account",
  alias: "cliente_ejemplo_8812",
  holder_name: "COMERCIO EJEMPLO",
  status: "active",
  amount: 45000,
  single_use: false,
  currency: "ARS",
  description: "Cuenta del cliente 8812",
  external_reference: "cliente-8812",
  metadata: { cliente_id: "8812" },
  created_at: "2026-10-24T13:05:12Z",
  expires_at: null,
  closed_at: null,
  closed_by: null,
};

// Cerrada por vos: las transferencias que lleguen las devolvemos (account_closed).
export const DEDICATED_ACCOUNT_CLOSED = {
  ...DEDICATED_ACCOUNT_ACTIVE,
  status: "closed",
  closed_at: "2026-10-24T18:40:00Z",
  closed_by: "account",
};

// Cerrada por Raya.
export const DEDICATED_ACCOUNT_CLOSED_BY_RAYA = { ...DEDICATED_ACCOUNT_CLOSED, closed_by: "raya" };

// Otra cuenta, sin amount (acepta cualquier monto), sin alias (no pudimos registrar uno) y sin
// textos: description y external_reference en null y metadata en {}.
export const DEDICATED_ACCOUNT_ANY_AMOUNT = {
  ...DEDICATED_ACCOUNT_ACTIVE,
  cvu: DEDICATED_ACCOUNT_OTHER_CVU,
  alias: null,
  amount: null,
  description: null,
  external_reference: null,
  metadata: {},
  created_at: "2026-10-24T13:30:00Z",
};

// De un solo uso (single_use en true), ya usada: con la primera transferencia que aceptamos la
// cerramos sola, con closed_by en single_use y closed_at en cuándo la aceptamos. El CVU es el de
// demoCvu("api-reference-cuenta-dedicada-2") de raya-web, que tampoco puede existir.
export const DEDICATED_ACCOUNT_SINGLE_USE_CVU = "0000123340523348525682";
export const DEDICATED_ACCOUNT_SINGLE_USE_USED = {
  cvu: "0000123340523348525682",
  object: "dedicated_account",
  alias: "cliente_ejemplo_9031",
  holder_name: "COMERCIO EJEMPLO",
  status: "closed",
  amount: 45000,
  single_use: true,
  currency: "ARS",
  description: "Pago único del cliente 9031",
  external_reference: "cliente-9031",
  metadata: { cliente_id: "9031" },
  created_at: "2026-10-24T13:10:44Z",
  expires_at: null,
  closed_at: "2026-10-24T16:45:09Z",
  closed_by: "single_use",
};

// La misma, recién creada y todavía sin usar: active, con single_use en true.
export const DEDICATED_ACCOUNT_SINGLE_USE_ACTIVE = {
  ...DEDICATED_ACCOUNT_SINGLE_USE_USED,
  status: "active",
  closed_at: null,
  closed_by: null,
};

// La aceptamos (dedicated_account.transfer_received): se sumó a tu saldo como un cobro.
export const DEDICATED_TRANSFER_RECEIVED = {
  id: "dat_7Qm2Xv9Kp4Rt8Wz1Lc6Nb3Hd",
  object: "dedicated_account.transfer",
  dedicated_account: "0000123360268641645335",
  status: "received",
  amount: 45000,
  currency: "ARS",
  payer: { name: "Juan Ejemplo", tax_id: "20123456785", account: "0000123319112992888845" },
  reference: "K3P8Q1T6W9Z2B5D7F4H0JM",
  external_reference: "cliente-8812",
  metadata: { cliente_id: "8812" },
  return_reason: null,
  created_at: "2026-10-24T14:20:31Z",
  returned_at: null,
};

// Por otro monto que el de la cuenta: la devolvimos (dedicated_account.transfer_returned).
export const DEDICATED_TRANSFER_RETURNED = {
  id: "dat_2Fj8Tn5Yq1Ws7Kd4Mx9Pb6Rg",
  object: "dedicated_account.transfer",
  dedicated_account: "0000123360268641645335",
  status: "returned",
  amount: 40000,
  currency: "ARS",
  payer: { name: "Juan Ejemplo", tax_id: "20123456785", account: "0000123319112992888845" },
  reference: "M6R1V8X3Z5C2E9G4J7L0NP",
  external_reference: "cliente-8812",
  metadata: { cliente_id: "8812" },
  return_reason: "amount_mismatch",
  created_at: "2026-10-24T15:02:47Z",
  returned_at: "2026-10-24T15:04:12Z",
};

// Los eventos traen el objeto como estaba en ese momento, con livemode en true: las cuentas
// dedicadas no están en el sandbox.
export const EVENT_DEDICATED_ACCOUNT_CREATED = {
  id: "evt_4Xv7Qm2Kp9Rt1Wz8Lc3Nb6Hd",
  object: "event",
  type: "dedicated_account.created",
  api_version: "2026-10-23",
  created_at: "2026-10-24T13:05:12Z",
  livemode: true,
  data: { object: DEDICATED_ACCOUNT_ACTIVE },
};

export const EVENT_DEDICATED_TRANSFER_RECEIVED = {
  id: "evt_9Hd2Nb5Lc8Wz1Rt4Kp7Qm3Xv",
  object: "event",
  type: "dedicated_account.transfer_received",
  api_version: "2026-10-23",
  created_at: "2026-10-24T14:20:31Z",
  livemode: true,
  data: { object: DEDICATED_TRANSFER_RECEIVED },
};

// Una de un solo uso que cerramos sola al aceptar su transferencia: este dedicated_account.closed
// llega junto con el dedicated_account.transfer_received de esa transferencia, en cualquier orden.
export const EVENT_DEDICATED_ACCOUNT_CLOSED_SINGLE_USE = {
  id: "evt_5Kd8Ws1Yq4Tn7Fj2Mx6Pb9Rg",
  object: "event",
  type: "dedicated_account.closed",
  api_version: "2026-10-23",
  created_at: "2026-10-24T16:45:09Z",
  livemode: true,
  data: { object: DEDICATED_ACCOUNT_SINGLE_USE_USED },
};

// Conciliación: los 7 ejemplos canónicos de raya.cash/api/reconciliations, sintéticos, tal cual (y
// los mismos en los tres SDKs: la fuente es tests/fixtures_reconciliations.py de rayacash-python).
// Tres que ya registramos (listed, con su objeto en listed: el pago es PAYMENT_SUCCEEDED, la
// transferencia a la cuenta dedicada es DEDICATED_TRANSFER_RECEIVED y el depósito es
// TRANSFER_INBOUND, con los taxes de la API), dos que recibimos y cuyo aviso está por llegar
// (received), una que llegó a un pago ya vencido y se la devolvimos a quien la hizo (returned, con
// returned.status en returned) y un COELSA ID sin una transferencia a tu cuenta (not_found). Las
// claves van en el orden de la API.

// El COELSA ID del request de ejemplo: el de RECONCILIATION_LISTED_PAYMENT.
export const RECONCILIATION_COELSA_ID = "M8R2T5W1Z4C7F0H3K6N9PQ";

export const RECONCILIATION_LISTED_PAYMENT = {
  object: "reconciliation",
  coelsa_id: "M8R2T5W1Z4C7F0H3K6N9PQ",
  status: "listed",
  destination: "payment",
  dedicated_account: null,
  transfer: null,
  listed: {
    id: "c2a7e5d1-9b34-4f0a-8e62-71d5b3c9a0f8",
    object: "payment",
    status: "succeeded",
    amount: 15000,
    amount_received: 15000,
    currency: "ARS",
    description: "Pedido #1042",
    external_reference: "pedido-1042",
    bank_transfer: { cvu: "0000123322813466534007", alias: "raya.cash.ejemplo" },
    checkout_url: "https://raya.cash/payments/c2a7e5d1-9b34-4f0a-8e62-71d5b3c9a0f8",
    return_url: "https://tienda.example.com/pedidos/1042",
    payer: { name: "María Ejemplo", tax_id: "27123456781", account: "0000123300602983525937" },
    merchant: null,
    failure_code: null,
    metadata: { cliente_id: "8812" },
    expires_at: "2026-10-25T14:00:00Z",
    paid_at: "2026-10-24T14:12:09Z",
    refunded_at: null,
    created_at: "2026-10-24T14:00:00Z",
  },
  returned: null,
};

export const RECONCILIATION_LISTED_ACCOUNT = {
  object: "reconciliation",
  coelsa_id: "K4P9W2X7M1Q8V3B6N5D0RT",
  status: "listed",
  destination: "account",
  dedicated_account: null,
  transfer: null,
  listed: {
    id: "3b9e7a14-2c5d-4f86-a1b0-9d8c7e6f5a43",
    object: "transfer",
    direction: "inbound",
    status: "completed",
    amount: 48300,
    fee: 130.41,
    net_amount: 48169.59,
    taxes: [],
    currency: "ARS",
    counterparty: {
      name: "Juan Ejemplo",
      tax_id: "20123456785",
      account: "0000123319112992888845",
      alias: null,
    },
    description: "Alquiler octubre",
    reference: "K4P9W2X7M1Q8V3B6N5D0RT",
    created_at: "2026-10-24T14:05:41Z",
  },
  returned: null,
};

export const RECONCILIATION_LISTED_DEDICATED_ACCOUNT = {
  object: "reconciliation",
  coelsa_id: "K3P8Q1T6W9Z2B5D7F4H0JM",
  status: "listed",
  destination: "dedicated_account",
  dedicated_account: "0000123360268641645335",
  transfer: null,
  listed: {
    id: "dat_7Qm2Xv9Kp4Rt8Wz1Lc6Nb3Hd",
    object: "dedicated_account.transfer",
    dedicated_account: "0000123360268641645335",
    status: "received",
    amount: 45000,
    currency: "ARS",
    payer: { name: "Juan Ejemplo", tax_id: "20123456785", account: "0000123319112992888845" },
    reference: "K3P8Q1T6W9Z2B5D7F4H0JM",
    external_reference: "cliente-8812",
    metadata: { cliente_id: "8812" },
    return_reason: null,
    created_at: "2026-10-24T14:20:31Z",
    returned_at: null,
  },
  returned: null,
};

export const RECONCILIATION_RECEIVED_PAYMENT = {
  object: "reconciliation",
  coelsa_id: "M8R2T5W1Z4C7F0H3K6N9PQ",
  status: "received",
  destination: "payment",
  dedicated_account: null,
  transfer: { amount: 15000, created_at: "2026-10-24T14:10:52Z", payer_name: "María Ejemplo" },
  listed: null,
  returned: null,
};

export const RECONCILIATION_RECEIVED_DEDICATED_ACCOUNT = {
  object: "reconciliation",
  coelsa_id: "H5J2K8L4M1N7P3Q9R6S0TU",
  status: "received",
  destination: "dedicated_account",
  dedicated_account: "0000123360268641645335",
  transfer: { amount: 45000, created_at: "2026-10-24T16:03:27Z", payer_name: "Juan Ejemplo" },
  listed: null,
  returned: null,
};

export const RECONCILIATION_RETURNED_PAYMENT = {
  object: "reconciliation",
  coelsa_id: "Q2W8E4R6T1Y9U3I7O5P0AS",
  status: "returned",
  destination: "payment",
  dedicated_account: null,
  transfer: { amount: 15000, created_at: "2026-10-25T15:32:18Z", payer_name: "María Ejemplo" },
  listed: null,
  returned: { status: "returned", reason: "expired_unpaid", returned_at: "2026-10-25T15:40:03Z" },
};

export const RECONCILIATION_NOT_FOUND = {
  object: "reconciliation",
  coelsa_id: "Z9X8C7V6B5N4M3L2K1J0HG",
  status: "not_found",
  destination: null,
  dedicated_account: null,
  transfer: null,
  listed: null,
  returned: null,
};

// Las 7, por su nombre en la referencia y en su orden.
export const RECONCILIATIONS = {
  listed_payment: RECONCILIATION_LISTED_PAYMENT,
  listed_account: RECONCILIATION_LISTED_ACCOUNT,
  listed_dedicated_account: RECONCILIATION_LISTED_DEDICATED_ACCOUNT,
  received_payment: RECONCILIATION_RECEIVED_PAYMENT,
  received_dedicated_account: RECONCILIATION_RECEIVED_DEDICATED_ACCOUNT,
  returned_payment: RECONCILIATION_RETURNED_PAYMENT,
  not_found: RECONCILIATION_NOT_FOUND,
};
