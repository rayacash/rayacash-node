// Los ejemplos del README, de examples/ y de scripts/ tienen que compilar (y uno, correr).

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  DEDICATED_TRANSFER_RECEIVED,
  MERCHANT_OTHER_INACTIVE,
  MERCHANT_TAX_ID,
} from "./fixtures.ts";
import { isolate } from "./helpers.ts";

isolate();

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const README = readFileSync(path.join(ROOT, "README.md"), "utf8");
const BLOCKS = [...README.matchAll(/```js\n([\s\S]*?)```/g)].map((match) => match[1] ?? "");
const TMP = mkdtempSync(path.join(tmpdir(), "rayacash-readme-"));

after(() => rmSync(TMP, { recursive: true, force: true }));

/** `node --check` sobre un archivo .mjs: solo la sintaxis, sin resolver imports. */
function checkSyntax(file: string): void {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
}

test("el README tiene ejemplos de JavaScript", () => {
  assert.ok(BLOCKS.length >= 10, `solo hay ${BLOCKS.length} bloques`);
});

BLOCKS.forEach((block, index) => {
  test(`el bloque ${index} del README compila`, () => {
    const file = path.join(TMP, `bloque-${index}.mjs`);
    writeFileSync(file, block);
    checkSyntax(file);
  });
});

/** Los imports del principio de un ejemplo (hasta la primera línea de código), con sus blancos. */
function importHeader(block: string): string[] {
  const lines = block.split("\n");
  const first = lines.findIndex((line) => /^import\b/.test(line));
  if (first === -1) return [];
  const header: string[] = [];
  let open = false; // adentro de un import de varias líneas
  for (const line of lines.slice(first)) {
    if (open || /^import\b/.test(line)) {
      header.push(line);
      open = !line.trimEnd().endsWith(";");
    } else if (line.trim() === "") {
      header.push(line);
    } else {
      break;
    }
  }
  while (header.length > 0 && header[header.length - 1]?.trim() === "") header.pop();
  return header;
}

test("los imports de cada ejemplo van juntos, sin líneas en blanco entre ellos", () => {
  // Como en la doc web (/api): un solo bloque de imports, aunque mezcle node: y rayacash.
  BLOCKS.forEach((block, index) => {
    const header = importHeader(block);
    assert.ok(
      header.every((line) => line.trim() !== ""),
      `el bloque ${index} separa sus imports:\n${header.join("\n")}`,
    );
  });
});

test("el ejemplo de tests sin red corre de verdad", async () => {
  const blocks = BLOCKS.filter((block) => block.includes("fetch: fakeFetch"));
  assert.equal(blocks.length, 1);
  const sdk = pathToFileURL(path.join(ROOT, "src", "index.ts")).href;
  const file = path.join(TMP, "offline.mjs");
  writeFileSync(file, (blocks[0] ?? "").replace('from "rayacash"', `from "${sdk}"`));
  await import(pathToFileURL(file).href); // no sale a la red: usa un fetch falso
});

test("el README y los ejemplos usan los nombres de Raya Connect, no los deprecados", () => {
  // Los de la 1.1.0 (client.checkout, Checkout…) solo aparecen en la oración para quien viene de
  // la 1.1.0, al final de «Raya Connect». Las guías para IA salen de este README.
  const legacy =
    /\bcheckout\.orders\b|\bclient\.checkout\b|\bCheckout(?:Status|\w*Params|\w*Service)?\b/;
  BLOCKS.forEach((block, index) => {
    assert.doesNotMatch(block, legacy, `bloque ${index}`);
  });
  for (const name of readdirSync(path.join(ROOT, "examples"))) {
    assert.doesNotMatch(readFileSync(path.join(ROOT, "examples", name), "utf8"), legacy, name);
  }
  const lines = README.split("\n").filter((line) => legacy.test(line));
  assert.equal(lines.length, 1, lines.join("\n"));
  assert.ok(
    lines[0]?.endsWith(
      "Si venís de la 1.1.0: `client.checkout.orders` y `Checkout` siguen andando como alias " +
        "deprecados hasta la 2.0.0; en código nuevo usá los nombres de arriba.",
    ),
  );
  const connect = README.slice(
    README.indexOf("\n## Raya Connect\n"),
    README.indexOf("\n## Errores\n"),
  );
  assert.ok(connect.trimEnd().endsWith(lines[0] ?? "-"), "va al final de «Raya Connect»");
});

// El nombre del competidor, armado para que el grep del paquete siga limpio.
const COMPETITOR = new RegExp(["str", "ipe"].join(""), "i");

// Identity.js con un <script>: el CDN de Raya, v1 (la última 1.x) o una versión fija. El
// origen solo, en la CSP.
const IDENTITY_JS_SCRIPT = '<script src="https://cdn.raya.cash/identity/v1/identity.js"></script>';
const IDENTITY_JS_URL =
  /^https:\/\/js\.raya\.cash(?:\/identity\/v(?:1|\d+\.\d+\.\d+)\/identity\.js)?$/;

test("la sección Identidad: el flujo en orden, la referencia e Identity.js por npm o el CDN", () => {
  assert.ok(README.includes("\n- [Identidad](#identidad)\n"), "falta en el índice");
  const start = README.indexOf("\n## Identidad\n");
  assert.ok(start > 0, "falta la sección");
  const section = README.slice(start, README.indexOf("\n## ", start + 1));
  assert.ok(section.includes("https://raya.cash/api/identity"));
  assert.ok(section.includes("npm install rayacash-identity"));
  assert.ok(section.includes('import { RayaIdentity } from "rayacash-identity";'));
  // Las dos formas de cargar Identity.js, npm primero, y la CSP de cada una.
  const npm = section.indexOf("npm install rayacash-identity");
  assert.ok(section.indexOf(IDENTITY_JS_SCRIPT) > npm, "el <script> del CDN, después de npm");
  assert.ok(section.includes("`frame-src https://raya.cash`"));
  assert.ok(section.includes("`https://cdn.raya.cash` a `script-src`"));
  // Crear → url o Identity.js → webhook → retrieve con person → files → cancel → list.
  const flow = section.slice(section.indexOf("El flujo:"));
  const positions = [
    "identity.verifications.create(",
    "identity.verification.verified",
    "identity.verifications.retrieve(",
    "identity.verifications.files(",
    "identity.verifications.cancel(",
    "identity.verifications.list(",
  ].map((step) => flow.indexOf(step));
  assert.ok(
    positions.every((position) => position >= 0),
    String(positions),
  );
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
    "el flujo está desordenado",
  );
  assert.doesNotMatch(section, /\$\s?\d|\bARS\s?\d/, "sin precios: las tarifas están en tu cuenta");
});

test("el sandbox: condicionado a que la cuenta lo tenga y con lo que hace falta saber", () => {
  // El README termina en las guías para IA: toda mención del sandbox fuera de su sección va con
  // la condición (o manda a la sección, que la lleva).
  const line = (start: string): string =>
    README.split("\n").find((text) => text.startsWith(start)) ?? `(falta «${start}»)`;
  assert.match(line("2. **Tu clave secreta**"), /Si tu cuenta tiene \[sandbox\]\(#sandbox\)/);
  assert.match(
    line("7. **Para verificar identidades"),
    /disponible en el \[sandbox\]\(#sandbox\):/,
  );
  assert.match(
    line("9. **Para emitir facturas electrónicas"),
    /no está disponible en el \[sandbox\]\(#sandbox\)\.$/,
  );
  assert.match(line("**Probar en un sandbox.**"), /Si tu cuenta tiene \[sandbox\]\(#sandbox\)/);
  assert.match(line("El `fetch` falso prueba tu código sin red"), /si tu cuenta lo tiene\.$/);
  const sandbox = README.slice(
    README.indexOf("\n## Sandbox\n"),
    README.indexOf("\n## Tests de tu integración\n"),
  );
  for (const text of [
    "Si en el menú de tu perfil del dashboard aparece «Crear sandbox» o «Sandboxes»",
    "Si no aparece, tu cuenta todavía no lo tiene.",
    // Un evento sale solo hacia los destinos que ya existían cuando ocurrió.
    "antes de simular",
    "después de crearlo",
    // Al pasar a la cuenta real cambian la clave y el secreto del destino.
    "`RAYA_WEBHOOK_SECRET`",
    // Una orden simulada vuelve ligada al cliente de la clave secreta: se consulta y se
    // reembolsa con el del access_token.
    "connected.connect.orders.retrieve",
    '`code === "ACCESS_TOKEN_INVALID"`',
  ]) {
    assert.ok(sandbox.includes(text), text);
  }
});

/** La sección `## <title>` del README, hasta la siguiente de su nivel. */
function readmeSection(title: string): string {
  const start = README.indexOf(`\n## ${title}\n`);
  assert.ok(start > 0, `falta la sección «${title}»`);
  const end = README.indexOf("\n## ", start + 1);
  return README.slice(start, end < 0 ? undefined : end);
}

const PSP_CODES = [
  "PSP_NOT_ACTIVATED",
  "CUSTOMER_NOT_FOUND",
  "CUSTOMER_ALREADY_EXISTS",
  "CUSTOMER_STATUS_CONFLICT",
  "CUSTOMER_INSUFFICIENT_BALANCE",
  "CUSTOMER_DATA_MISMATCH",
  "TAX_ID_NOT_REGISTERED",
];

const PSP_EVENT_TYPES = [
  "psp.customer.activated",
  "psp.customer.updated",
  "psp.customer.failed",
  "psp.customer.rejected",
  "psp.customer.blocked",
  "psp.customer.unblocked",
  "psp.customer.closed",
  "psp.transfer.received",
  "psp.transfer.sent",
  "psp.transfer.failed",
  "psp.document_request.created",
  "psp.document_request.closed",
];

test("la sección Raya PSP: entre Identidad y el Facturador, en el índice y con la referencia", () => {
  assert.ok(
    README.includes(
      "\n- [Identidad](#identidad)\n- [Raya PSP](#raya-psp)\n- [Facturador](#facturador)\n",
    ),
    "falta en el índice, entre Identidad y Facturador",
  );
  const start = README.indexOf("\n## Raya PSP\n");
  assert.ok(README.indexOf("\n## Identidad\n") < start, "va después de «Identidad»");
  assert.ok(start < README.indexOf("\n## Raya Connect\n"), "va antes de «Raya Connect»");
  const section = readmeSection("Raya PSP");
  for (const text of [
    "https://raya.cash/api/psp",
    "cuentas de empresa con Raya PSP activado",
    '`code === "PSP_NOT_ACTIVATED"`',
    "`SANDBOX_NOT_SUPPORTED`",
    // Tu saldo manda: primero el tuyo y después el del cliente.
    '`code === "INSUFFICIENT_BALANCE"`',
    '`code === "CUSTOMER_INSUFFICIENT_BALANCE"`',
    "`identity_verification`",
    "`document_front_url`, `document_back_url` y `selfie_url`",
    "`202`",
    "existen desde la 1.3.0",
    "examples/operar-clientes-psp.mjs",
  ]) {
    assert.ok(section.includes(text), text);
  }
  // Los 12 métodos, en la tabla.
  for (const method of [
    "customers.create(",
    "customers.retrieve(",
    "customers.list(",
    "customers.retrieveBalance(",
    "customers.block(",
    "customers.unblock(",
    "customers.close(",
    "customers.recreate(",
    "transfers.create(",
    "transfers.retrieve(",
    "transfers.list(",
    "balance.retrieve(",
  ]) {
    assert.ok(section.includes(`| \`client.psp.${method}`), method);
  }
  for (const type of PSP_EVENT_TYPES) assert.ok(section.includes(`| \`${type}\` |`), type);
});

test("la sección Raya PSP sigue el flujo en orden", () => {
  // Crear → webhook → retrieve → transferir → lo recibido → bloquear → listar.
  const section = readmeSection("Raya PSP");
  const flow = section.slice(section.indexOf("El flujo:"));
  const positions = [
    "psp.customers.create(",
    "psp.customer.activated",
    "psp.customers.retrieve(",
    "psp.transfers.create(",
    "psp.transfer.received",
    "psp.customers.block(",
    "psp.customers.list(",
  ].map((step) => flow.indexOf(step));
  assert.ok(
    positions.every((position) => position >= 0),
    String(positions),
  );
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
    "el flujo está desordenado",
  );
});

test("la sección Raya PSP: sin precios, porcentajes, términos ni promesas regulatorias", () => {
  const section = readmeSection("Raya PSP");
  assert.doesNotMatch(section, /\$\s?\d|\bARS\s?\d|\d\s?%/, "sin precios ni porcentajes");
  // Sin términos (enmienda A2): la API no tiene terms_accepted_at.
  assert.doesNotMatch(section, /terms_accepted_at|términos/);
  assert.doesNotMatch(section, /autorizad[oa]s?\b|regulad[oa]s? por/i);
  // Todo lo nuevo, en el README, va con su nombre de la 1.3.0.
  assert.doesNotMatch(README, /terms_accepted_at/);
});

test("la sección Raya PSP: las tres formas de crear un cliente, sin gender (enmienda A7)", () => {
  const section = readmeSection("Raya PSP");
  // El paso 1 crea con Raya Identity: solo identity_verification, sin los datos que salen de ahí.
  const flow = section.slice(section.indexOf("El flujo:"));
  const start = flow.indexOf("psp.customers.create(");
  const call = flow.slice(start, flow.indexOf("```", start));
  assert.match(call, /^\s+identity_verification: verification\.id,/m);
  assert.doesNotMatch(call, /tax_id|\bname:|person_type|_url/);
  assert.ok(section.includes("](#qué-mandar-para-crear-un-cliente)"), "el link del paso 1");
  assert.ok(section.includes("\n### Qué mandar para crear un cliente\n"), "la subsección");
  for (const text of [
    "Solo `identity_verification`",
    '`tax_id`, `name`, `person_type: "F"`, `document_front_url`, `document_back_url` y `selfie_url`',
    '`tax_id`, `name` (su razón social) y `person_type: "J"`, sin fotos',
    "`PspCustomerCreateWithVerificationParams`, `PspCustomerCreateWithPhotosParams` y " +
      "`PspCustomerCreateCompanyParams`",
  ]) {
    assert.ok(section.includes(text), text);
  }
  // El sexo lo leemos del frente del DNI, y CUSTOMER_DATA_MISMATCH queda para la razón social de
  // una persona jurídica.
  assert.doesNotMatch(README, /gender/);
  for (const line of README.split("\n").filter((text) => text.includes("CUSTOMER_DATA_MISMATCH"))) {
    assert.doesNotMatch(line, /`tax_id`|el apellido/, line);
  }
});

test("los 7 códigos de Raya PSP están en «Errores» y los 12 eventos en «Webhooks»", () => {
  const errors = readmeSection("Errores");
  for (const code of PSP_CODES) assert.ok(errors.includes(`\`${code}\``), code);
  const webhooks = readmeSection("Webhooks");
  for (const type of PSP_EVENT_TYPES) assert.ok(webhooks.includes(`\`${type}\``), type);
});

const FACTURADOR_CODES = ["FACTURADOR_NOT_READY", "INVOICE_NOT_FOUND"];

const INVOICE_EVENT_TYPES = ["invoice.issued", "invoice.rejected", "invoice.failed"];

// failure_reason.code y su message, con el texto de la API.
const INVOICE_FAILURES: Array<[string, string]> = [
  ["arca_rejected", "ARCA rechazó la factura: arca_messages dice por qué."],
  [
    "facturador_not_ready",
    "Tu Facturador no estaba listo para emitirla. Revisalo en Negocios › Facturador y creá la " +
      "factura de nuevo.",
  ],
  ["not_issued", "No pudimos emitirla y no quedó registrada en ARCA. Creala de nuevo."],
  [
    "numbering_conflict",
    "Otro sistema emitió comprobantes con el mismo punto de venta. Usá un punto de venta solo " +
      "para Raya y creá la factura de nuevo.",
  ],
  [
    "account_unavailable",
    "Tu cuenta no puede emitir facturas en este momento. Escribinos a soporte@raya.cash.",
  ],
];

test("la sección Facturador: entre Raya PSP y Raya Connect, en el índice y con la referencia", () => {
  assert.ok(
    README.includes(
      "\n- [Raya PSP](#raya-psp)\n- [Facturador](#facturador)\n- [Raya Connect](#raya-connect)\n",
    ),
    "falta en el índice, entre Raya PSP y Raya Connect",
  );
  const start = README.indexOf("\n## Facturador\n");
  assert.ok(README.indexOf("\n## Raya PSP\n") < start, "va después de «Raya PSP»");
  assert.ok(start < README.indexOf("\n## Raya Connect\n"), "va antes de «Raya Connect»");
  const section = readmeSection("Facturador");
  for (const text of [
    "https://raya.cash/api/invoices",
    "[Negocios › Facturador](https://raya.cash/dashboard/invoicing)",
    // Solo en tu cuenta real.
    "`SANDBOX_NOT_SUPPORTED`",
    '`code === "FACTURADOR_NOT_READY"`',
    "`error.data.reason`",
    '`code === "INVOICE_NOT_FOUND"`',
    "`202`",
    "existe desde la 1.4.0",
    "examples/emitir-facturas.mjs",
  ]) {
    assert.ok(section.includes(text), text);
  }
  // Los motivos de FACTURADOR_NOT_READY.
  for (const reason of [
    "not_configured",
    "checking",
    "action_required",
    "certificate_expired",
    "disabled",
  ]) {
    assert.ok(section.includes(`\`${reason}\``), reason);
  }
  // Los 3 métodos, los estados y los 3 eventos, en sus tablas.
  for (const method of ["create(", "retrieve(", "list("]) {
    assert.ok(section.includes(`| \`client.invoices.${method}`), method);
  }
  assert.ok(section.includes("| `client.invoices.create(params, { idempotencyKey })` |"));
  for (const status of ["pending", "issued", "rejected", "failed"]) {
    assert.ok(section.includes(`| \`${status}\` |`), status);
  }
  for (const type of INVOICE_EVENT_TYPES) assert.ok(section.includes(`| \`${type}\` |`), type);
  for (const [code, message] of INVOICE_FAILURES) {
    assert.ok(section.includes(`| \`${code}\` | ${message} |`), code);
  }
});

test("la sección Facturador sigue el flujo en orden", () => {
  // Configurar en el dashboard (punto de venta, certificado y clave privada, condición frente al
  // IVA y concepto) → crear (202 pending) → invoice.issued → retrieve → list.
  const section = readmeSection("Facturador");
  const flow = section.slice(section.indexOf("El flujo:"));
  const positions = [
    "Negocios › Facturador",
    "el punto de venta, el certificado y la clave privada de ARCA, tu condición frente al IVA y " +
      "el concepto",
    "invoices.create(",
    "invoice.issued",
    "invoices.retrieve(",
    "invoices.list(",
  ].map((step) => flow.indexOf(step));
  assert.ok(
    positions.every((position) => position >= 0),
    String(positions),
  );
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
    "el flujo está desordenado",
  );
  // Crear vuelve 202 con la factura pending, lleva la idempotencyKey en las opciones y el DNI como
  // texto, con la regla de la API.
  assert.ok(flow.includes('Vuelve `202` con `status: "pending"`'), "crear: 202 pending");
  const start = flow.indexOf("invoices.create(");
  const call = flow.slice(start, flow.indexOf("```", start));
  assert.match(call, /\{ idempotencyKey: key \}/);
  const dnis = [...call.matchAll(/dni: "([^"]*)"/g)].map((match) => match[1] ?? "");
  assert.deepEqual(dnis, ["12345678"]);
  for (const dni of dnis) assert.match(dni, /^[1-9][0-9]{5,7}$/);
});

test("el Facturador en «Errores», «Webhooks», «Idempotencia» y «Sandbox»", () => {
  const errors = readmeSection("Errores");
  for (const code of FACTURADOR_CODES) assert.ok(errors.includes(`\`${code}\``), code);
  const webhooks = readmeSection("Webhooks");
  for (const type of INVOICE_EVENT_TYPES) assert.ok(webhooks.includes(`\`${type}\``), type);
  assert.ok(webhooks.includes("grupo «Facturador»"));
  const idempotency = readmeSection("Idempotencia");
  assert.ok(
    idempotency.includes(
      "**`transfers.create`, `connect.payouts.create`, `psp.transfers.create` e " +
        "`invoices.create` exigen la `idempotencyKey`.**",
    ),
  );
  const sandbox = readmeSection("Sandbox");
  assert.ok(sandbox.includes("el Facturador (`invoices.*`)"));
  // En TypeScript, invoices.create sin idempotencyKey no compila.
  assert.ok(README.includes("`psp.transfers.create` e `invoices.create` sin `idempotencyKey` no"));
});

const RESTRICTED_KEY_CODES = ["API_KEY_IP_NOT_ALLOWED", "API_KEY_DESTINATION_NOT_ALLOWED"];

test("las claves restringidas: sus 2 códigos en «Errores» y en «Seguridad», con data.ip", () => {
  const errors = readmeSection("Errores");
  const security = readmeSection("Seguridad");
  for (const code of RESTRICTED_KEY_CODES) {
    assert.ok(errors.includes(`\`${code}\``), code);
    assert.ok(security.includes(code), code);
  }
  assert.ok(errors.includes("`error.data.ip`"));
  assert.ok(security.includes("`error.data.ip`"));
  // Sin una IP confiable, data viene en null: un handler que lee error.data.ip sin mirarlo revienta.
  const nullData = "`error.data` es `null` si no pudimos determinarla";
  assert.ok(errors.includes(nullData));
  assert.ok(security.includes(nullData));
  // Solo la clave secreta real: las de prueba nunca son restringidas.
  assert.ok(security.includes("Las claves de prueba nunca son restringidas."));
  // Una IP compartida (VPN, WARP sin IP dedicada) no protege: cualquiera sale por ella.
  const sharedIp =
    "No cargues la IP de una VPN ni de un servicio que la comparte con otros usuarios";
  assert.ok(security.includes(sharedIp));
});

test("ACCOUNT_DESTINATION_NOT_ALLOWED en «Errores» y en «Seguridad»: la cuenta, no la clave", () => {
  // La marca de la cuenta (la pone Raya): con cualquier clave, y rotarla no la cambia.
  const row =
    readmeSection("Errores")
      .split("\n")
      .find((line) => line.startsWith("| `PermissionDeniedError` | 403 | ")) ?? "";
  const [, , codes = "", whatToDo = ""] = row.split(" | ");
  const list = codes.split(", ");
  assert.ok(list.includes("`ACCOUNT_DESTINATION_NOT_ALLOWED`"), codes);
  // Justo después del de la clave restringida, como en el catálogo.
  assert.equal(
    list.indexOf("`ACCOUNT_DESTINATION_NOT_ALLOWED`"),
    list.indexOf("`API_KEY_DESTINATION_NOT_ALLOWED`") + 1,
  );
  assert.ok(
    whatToDo.includes(
      "`ACCOUNT_DESTINATION_NOT_ALLOWED`: tu cuenta solo puede transferir a cuentas del mismo titular, con cualquier clave",
    ),
    whatToDo,
  );
  const security = readmeSection("Seguridad");
  assert.ok(security.includes('`code === "ACCOUNT_DESTINATION_NOT_ALLOWED"`'));
  assert.ok(security.includes("rotarla no lo cambia"));
});

test("PAYOUTS_NOT_ACTIVATED en «Antes de empezar», «Raya Connect» y «Errores»", () => {
  const transferencias = "[Transferencias](https://raya.cash/dashboard/connect/payouts)";
  const before = readmeSection("Antes de empezar").split("\n");
  const item = before.find((line) => line.startsWith("6. **Para enviar [payouts](#payouts):**"));
  assert.ok(item, "falta el punto de los payouts");
  assert.ok(item.includes(transferencias), item);
  assert.ok(item.includes("hasta que la aprobemos, crear un payout da `PAYOUTS_NOT_ACTIVATED`"));
  assert.ok(item.includes("`PAYOUT_ORIGIN_UNAVAILABLE`"), item);
  // En Payouts va antes de PAYOUT_ORIGIN_UNAVAILABLE: la API mira primero la activación.
  const connect = readmeSection("Raya Connect");
  const notActivated = connect.indexOf('`code === "PAYOUTS_NOT_ACTIVATED"`');
  assert.ok(notActivated > 0, "falta en «Raya Connect»");
  assert.ok(notActivated < connect.indexOf('`code === "PAYOUT_ORIGIN_UNAVAILABLE"`'));
  const bullet = connect.split("\n").find((line) => line.includes("PAYOUTS_NOT_ACTIVATED")) ?? "";
  for (const text of [transferencias, "no se descuenta nada", "`retrieve` y `list` funcionan"]) {
    assert.ok(bullet.includes(text), text);
  }
  // En «Errores», en la fila del 403: entre los códigos y en «Qué hacer».
  const row =
    readmeSection("Errores")
      .split("\n")
      .find((line) => line.startsWith("| `PermissionDeniedError` | 403 | ")) ?? "";
  const [, , codes = "", whatToDo = ""] = row.split(" | ");
  assert.ok(codes.split(", ").includes("`PAYOUTS_NOT_ACTIVATED`"), codes);
  assert.ok(
    whatToDo.includes(
      "`PAYOUTS_NOT_ACTIVATED`: activá los payouts desde Negocios › Connect › Transferencias",
    ),
    whatToDo,
  );
  // Sin porcentajes ni el banco: la comisión y el origen no son parte de la activación.
  for (const text of [item, bullet]) {
    assert.doesNotMatch(text, /\d\s?%|banco/i, text);
  }
});

test("TRANSFERS_NOT_ENABLED en «Antes de empezar» y en «Errores»: deshabilitadas por defecto", () => {
  // Crear transferencias viene deshabilitado en todas las cuentas y lo habilita Raya, a pedido por
  // soporte@raya.cash (consultar y listar no cambia).
  const item =
    readmeSection("Antes de empezar")
      .split("\n")
      .find((line) => line.includes("`TRANSFERS_NOT_ENABLED`")) ?? "";
  assert.match(item, /^\d+\. \*\*Para enviar transferencias desde tu saldo:\*\*/);
  for (const text of [
    "vienen deshabilitadas",
    "escribinos a soporte@raya.cash para habilitarlas",
    "`transfers.create` da `TRANSFERS_NOT_ENABLED`",
    "Consultar y listar tus transferencias funciona igual.",
  ]) {
    assert.ok(item.includes(text), text);
  }
  // En «Errores», en la fila del 403: justo después de PAYOUTS_NOT_ACTIVATED, como en el catálogo.
  const row =
    readmeSection("Errores")
      .split("\n")
      .find((line) => line.startsWith("| `PermissionDeniedError` | 403 | ")) ?? "";
  const [, , codes = "", whatToDo = ""] = row.split(" | ");
  const list = codes.split(", ");
  assert.ok(list.includes("`TRANSFERS_NOT_ENABLED`"), codes);
  assert.equal(
    list.indexOf("`TRANSFERS_NOT_ENABLED`"),
    list.indexOf("`PAYOUTS_NOT_ACTIVATED`") + 1,
  );
  assert.ok(
    whatToDo.includes(
      "`TRANSFERS_NOT_ENABLED`: escribinos a soporte@raya.cash para habilitar las transferencias por API en tu cuenta",
    ),
    whatToDo,
  );
});

const MERCHANT_CODES = ["MERCHANT_NOT_FOUND", "MERCHANT_STATUS_CONFLICT", "DESCRIPTOR_REJECTED"];
const MERCHANT_EXAMPLE = path.join("examples", "cobrar-a-nombre-de-un-merchant.mjs");

/** Si el dígito verificador de un CUIT o CUIL es el correcto (módulo 11). */
function taxIdIsValid(taxId: string): boolean {
  if (!/^\d{11}$/.test(taxId)) return false;
  const digits = [...taxId].map(Number);
  const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const sum = weights.reduce((total, weight, index) => total + weight * (digits[index] ?? 0), 0);
  const check = (11 - (sum % 11)) % 11;
  return check !== 10 && check === digits[10];
}

test("la sección Merchants: después de Paginación, en el índice y con la referencia", () => {
  // Desde la 1.6.0 la sigue «Cuentas dedicadas» (antes, «Identidad»).
  assert.ok(
    README.includes(
      "\n- [Paginación](#paginación)\n- [Merchants](#merchants)\n- [Cuentas dedicadas](#cuentas-dedicadas)\n",
    ),
    "falta en el índice, entre Paginación y Cuentas dedicadas",
  );
  const start = README.indexOf("\n## Merchants\n");
  assert.ok(README.indexOf("\n## Paginación\n") < start, "va después de «Paginación»");
  assert.ok(start < README.indexOf("\n## Cuentas dedicadas\n"), "va antes de «Cuentas dedicadas»");
  assert.ok(start < README.indexOf("\n## Identidad\n"), "va antes de «Identidad»");
  const section = readmeSection("Merchants");
  for (const text of [
    "https://raya.cash/api/payments/merchants",
    // En piloto, y lo que ve quien paga.
    '`code === "API_NOT_ENABLED"`',
    "El CVU del pago sale a nombre del descriptor",
    "La plata se acredita en tu cuenta",
    "`201`",
    "hasta 45 s",
    "hasta 40 s",
    '`code === "DESCRIPTOR_REJECTED"`',
    '`code === "BANK_UNAVAILABLE"` y `error.retryAfter` en 120',
    "el SDK no reintenta solo",
    "`error.data.limit` en `daily`",
    '`code === "MERCHANT_NOT_FOUND"` y `error.param` en `merchant`',
    '`code === "MERCHANT_STATUS_CONFLICT"`',
    "`payment.merchant ?? null`",
    "existe desde la 1.5.0",
    MERCHANT_EXAMPLE,
  ]) {
    assert.ok(section.includes(text), text);
  }
  // Los 6 métodos y los 2 estados, en sus tablas.
  for (const method of ["create(", "retrieve(", "list(", "update(", "deactivate(", "reactivate("]) {
    assert.ok(section.includes(`| \`client.payments.merchants.${method}`), method);
  }
  for (const status of ["active", "inactive"]) {
    assert.ok(section.includes(`| \`${status}\` |`), status);
  }
  // En el estilo global, update es estático (Merchant.update(id, params)) y de la instancia.
  assert.ok(section.includes("`Merchant.create`, `retrieve`, `list`, `update`, `deactivate` y"));
  assert.ok(section.includes("`merchant.update(params)`, `merchant.deactivate()` y"));
});

test("la sección Merchants sigue el flujo en orden", () => {
  // Crear → cobrar con merchant → retrieve → update → deactivate → reactivate → list.
  const section = readmeSection("Merchants");
  const flow = section.slice(section.indexOf("El flujo:"));
  const positions = [
    "payments.merchants.create(",
    "payments.create(",
    "payments.merchants.retrieve(",
    "payments.merchants.update(",
    "payments.merchants.deactivate(",
    "payments.merchants.reactivate(",
    "payments.merchants.list(",
  ].map((step) => flow.indexOf(step));
  assert.ok(
    positions.every((position) => position >= 0),
    String(positions),
  );
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
    "el flujo está desordenado",
  );
  // El pago lleva el id del merchant (no el objeto), y el alta, su idempotencyKey.
  const payment = flow.indexOf("payments.create(");
  assert.match(flow.slice(payment, flow.indexOf("```", payment)), /merchant: merchant\.id/);
  const create = flow.indexOf("payments.merchants.create(");
  assert.match(flow.slice(create, flow.indexOf("```", create)), /\{ idempotencyKey: /);
});

test("los merchants en «Antes de empezar», «Errores», «Idempotencia», «Webhooks», «Sandbox» y «Seguridad»", () => {
  assert.ok(
    readmeSection("Antes de empezar").includes(
      "10. **Para cobrar en nombre de tus [merchants](#merchants):**",
    ),
  );
  const errors = readmeSection("Errores");
  for (const code of MERCHANT_CODES) assert.ok(errors.includes(`\`${code}\``), code);
  assert.ok(
    readmeSection("Idempotencia").includes(
      "las escrituras de los merchants (`payments.merchants.create`, `update`, `deactivate` y " +
        "`reactivate`)",
    ),
  );
  assert.ok(readmeSection("Webhooks").includes("trae su `id` en `merchant`"));
  assert.ok(readmeSection("Seguridad").includes("`console.log(merchant)`"));
  const sandbox = readmeSection("Sandbox").split("\n");
  const bullet = (start: string): string =>
    sandbox.find((line) => line.startsWith(start)) ?? `(falta «${start}»)`;
  assert.match(
    bullet("- **Merchants.**"),
    /`client\.payments\.merchants` funciona con la clave secreta de prueba/,
  );
  // Funcionan en el sandbox: no están entre lo que responde SANDBOX_NOT_SUPPORTED.
  assert.doesNotMatch(bullet("- **Todavía no está disponible en el sandbox:**"), /merchant/i);
  // Al pasar a producción, los mch_ del sandbox no existen en la cuenta real.
  const goLive = bullet("- **Para pasar a producción,**");
  assert.ok(goLive.includes("Creá de nuevo tus merchants con tu clave real"), goLive);
  assert.ok(goLive.includes('`code === "MERCHANT_NOT_FOUND"`'), goLive);
});

test("los merchants: sin quién emite el CVU, pools ni interruptores, y CUITs de ejemplo inválidos", () => {
  // Los docs públicos (el README es la página de npm) no nombran al titular legal de los CVU, su
  // CUIT, los pools ni los interruptores de la API.
  for (const file of [
    "README.md",
    "CHANGELOG.md",
    MERCHANT_EXAMPLE,
    path.join("src", "merchant.ts"),
    path.join("src", "merchantService.ts"),
  ]) {
    const text = readFileSync(path.join(ROOT, file), "utf8");
    assert.doesNotMatch(text, /PHILIDOR|30718257073|\bpools?\b|interruptor/i, file);
  }
  // Los CUIT y CUIL de ejemplo tienen el verificador cambiado a propósito: nunca uno real.
  const examples = [
    ...readmeSection("Merchants").matchAll(/tax_id: "(\d{11})"/g),
    ...readFileSync(path.join(ROOT, "src", "merchantService.ts"), "utf8").matchAll(
      /\(como "(\d{11})"\)/g,
    ),
  ].map((match) => match[1] ?? "");
  assert.ok(examples.length >= 2, String(examples));
  for (const taxId of [...examples, MERCHANT_TAX_ID, MERCHANT_OTHER_INACTIVE.tax_id]) {
    assert.equal(taxIdIsValid(taxId), false, taxId);
  }
  // El chequeo distingue: estos dos son válidos.
  assert.equal(taxIdIsValid("30715986422"), true);
  assert.equal(taxIdIsValid("27234567891"), true);
});

test("los merchants: el descriptor lo verificamos nosotros, sin nombrar al banco", () => {
  // Quien paga ve el descriptor en su banco o billetera, y el descriptor no puede incluir nombres
  // de bancos o billeteras: fuera de eso, los docs de los merchants no nombran al banco. El
  // CHANGELOG de la 1.5.0 queda como se publicó.
  const read = (file: string): string => readFileSync(path.join(ROOT, file), "utf8");
  const example = read(MERCHANT_EXAMPLE);
  const sandbox = readmeSection("Sandbox").split("\n");
  const docs: [string, string][] = [
    ["README.md › Merchants", readmeSection("Merchants")],
    ["README.md › Sandbox", sandbox.find((line) => line.startsWith("- **Merchants.**")) ?? ""],
    [MERCHANT_EXAMPLE, example],
    ["src/merchant.ts", read(path.join("src", "merchant.ts"))],
    ["src/merchantService.ts", read(path.join("src", "merchantService.ts"))],
  ];
  for (const [where, text] of docs) {
    assert.ok(text.includes("descriptor"), where);
    const rest = text.replace(/su banco o billetera|bancos o billeteras/g, "");
    assert.doesNotMatch(rest, /banco/i, where);
  }
  // DESCRIPTOR_REJECTED, en «Errores» y en el ejemplo: lo que responde la API.
  const rejected = "`DESCRIPTOR_REJECTED`: no aceptamos el descriptor de un merchant";
  assert.ok(readmeSection("Errores").includes(rejected));
  assert.ok(example.includes('console.log("No aceptamos ese descriptor. Probá con otro.");'));
});

// Las cuentas dedicadas (1.6.0): la sección, su ejemplo, su bloque del CHANGELOG y su código.
const DEDICATED_EXAMPLE = path.join("examples", "cuentas-dedicadas.mjs");
const DEDICATED_SOURCES = [
  path.join("src", "dedicatedAccount.ts"),
  path.join("src", "dedicatedAccountService.ts"),
  path.join("src", "dedicatedAccountTransfer.ts"),
];
// Los 4 eventos, con el texto de webhooks/events.py de la API (el mismo de la referencia).
const DEDICATED_EVENTS: Array<[string, string]> = [
  [
    "dedicated_account.created",
    "Creaste una cuenta dedicada: su CVU ya puede recibir transferencias.",
  ],
  [
    "dedicated_account.transfer_received",
    "Llegó una transferencia al CVU de una cuenta dedicada y la aceptamos.",
  ],
  [
    "dedicated_account.transfer_returned",
    "Devolvimos a quien la hizo una transferencia a una cuenta dedicada que no aceptamos: por " +
      "ejemplo, por otro monto que el de la cuenta o porque la cuenta estaba cerrada.",
  ],
  [
    "dedicated_account.closed",
    "Se cerró una cuenta dedicada: las transferencias que lleguen a su CVU se devuelven a quien " +
      "las hizo.",
  ],
];
// API_NOT_ENABLED va solo entre los errores de la sección, con esta oración: ningún aviso aparte de
// habilitación por cuenta, nunca «piloto».
const DEDICATED_NOT_ENABLED =
  "Si tu cuenta todavía no tiene las cuentas dedicadas habilitadas, `create`, `retrieve` y " +
  '`close` dan `PermissionDeniedError` con `code === "API_NOT_ENABLED"`: escribinos a ' +
  "soporte@raya.cash.";

/**
 * El bloque de las cuentas dedicadas en la entrada de la 1.6.0 del CHANGELOG: párrafo y bullets. Se
 * busca desde su título: las entradas de la 1.6.1 y de la 1.6.2, arriba, también empiezan con
 * «Cuentas dedicadas: ».
 */
function changelogDedicatedBlock(): string {
  const changelog = readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
  const heading = changelog.indexOf("\n## 1.6.0\n");
  assert.ok(heading > 0, "falta la entrada de la 1.6.0 en el CHANGELOG");
  const start = changelog.indexOf("\nCuentas dedicadas: ", heading);
  assert.ok(start > 0, "falta el bloque de las cuentas dedicadas en el CHANGELOG");
  const bullets = changelog.indexOf("\n\n- ", start);
  return changelog.slice(start, changelog.indexOf("\n\n", bullets + 1));
}

/** Una entrada del CHANGELOG, entera: de su título al de la versión anterior. */
function changelogEntry(version: string): string {
  const changelog = readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
  const start = changelog.indexOf(`\n## ${version}\n`);
  assert.ok(start > 0, `falta la entrada de la ${version} en el CHANGELOG`);
  return changelog.slice(start, changelog.indexOf("\n## ", start + 1));
}

/** Las versiones del CHANGELOG, de la más nueva a la más vieja. */
function changelogVersions(): string[] {
  const changelog = readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
  return [...changelog.matchAll(/^## (\d+\.\d+\.\d+)$/gm)].map((match) => match[1] ?? "");
}

test("la sección Cuentas dedicadas: después de Merchants, en el índice y con la referencia", () => {
  assert.ok(
    README.includes(
      "\n- [Merchants](#merchants)\n- [Cuentas dedicadas](#cuentas-dedicadas)\n- [Identidad](#identidad)\n",
    ),
    "falta en el índice, entre Merchants e Identidad",
  );
  const start = README.indexOf("\n## Cuentas dedicadas\n");
  assert.ok(README.indexOf("\n## Merchants\n") < start, "va después de «Merchants»");
  assert.ok(start < README.indexOf("\n## Identidad\n"), "va antes de «Identidad»");
  const section = readmeSection("Cuentas dedicadas");
  for (const text of [
    "https://raya.cash/api/dedicated-accounts",
    DEDICATED_NOT_ENABLED,
    "`201`",
    "hasta 45 s",
    '`code === "PARAMETER_INVALID"` y `error.param` en `alias`',
    '`code === "ALIAS_UNAVAILABLE"`',
    '`code === "BANK_UNAVAILABLE"` y `error.retryAfter` en 120',
    "el SDK no reintenta solo",
    "`error.data.limit` en `daily`",
    '`code === "TEMPORARILY_UNAVAILABLE"`',
    '`code === "MERCHANT_NOT_CONFIGURED"`',
    '`code === "DEDICATED_ACCOUNT_NOT_FOUND"`',
    '`code === "DESTINATION_NOT_SUPPORTED"`',
    "`SANDBOX_NOT_SUPPORTED`",
    "`dat_…`",
    "`event.data.object.id`",
    "hasta 30 días",
    "99999999.99",
    "como número perdería los ceros de adelante",
    "existe desde la 1.6.0",
    DEDICATED_EXAMPLE,
    // El tope cuenta también las altas que no se crearon; sin respuesta o con un 500, la cuenta
    // pudo crearse: se reintenta con la misma clave.
    "cada alta que intentás, también las que no se crearon, suma a un tope por día",
    "reintentá con la misma `idempotencyKey`, nunca con otra",
    // Los eventos registran lo que aceptamos y devolvemos (lo demás, por soporte), y solo las
    // transferencias tienen `id`: la cuenta no tiene, así que sus eventos van por `event.id`.
    "los webhooks son el registro de lo que aceptamos y devolvemos",
    "escribinos a soporte@raya.cash con el CVU, la fecha y el monto",
    "Deduplicá cada transferencia por `event.data.object.id` (`dat_…`) y los demás eventos " +
      "por `event.id`",
  ]) {
    assert.ok(section.includes(text), text);
  }
  assert.doesNotMatch(section, /Deduplicá por `event\.data\.object\.id`/);
  assert.doesNotMatch(section, /cada cuenta nueva/);
  // Los 3 métodos, los 2 estados, los 4 eventos (con el texto de la API) y los 4 motivos.
  for (const method of ["create(", "retrieve(", "close("]) {
    assert.ok(section.includes(`| \`client.dedicatedAccounts.${method}`), method);
  }
  for (const status of ["active", "closed"]) {
    assert.ok(section.includes(`| \`${status}\` |`), status);
  }
  for (const [type, description] of DEDICATED_EVENTS) {
    assert.ok(section.includes(`| \`${type}\` | ${description} |`), type);
  }
  for (const reason of [
    "amount_mismatch",
    "account_closed",
    "account_unavailable",
    "amount_not_supported",
  ]) {
    assert.ok(section.includes(`| \`${reason}\` |`), reason);
  }
  // En el estilo global, close es estático (con el cvu) y de la instancia.
  assert.ok(section.includes("`DedicatedAccount.create`, `retrieve` y `close(cvu)`"));
  assert.ok(section.includes("`account.close()`"));
});

test("la sección Cuentas dedicadas: las de un solo uso (single_use), con lo que hacemos con cada transferencia", () => {
  const section = readmeSection("Cuentas dedicadas");
  // El parámetro, en el paso 1 del flujo.
  const flow = section.slice(section.indexOf("El flujo:"));
  assert.ok(flow.includes("con `single_use: true` (acepta una sola transferencia)"));
  // Su bullet va justo después del de amount (la primera que aceptamos depende del monto).
  const bullets = section.split("\n").filter((line) => line.startsWith("- **"));
  const index = bullets.findIndex((line) => line.startsWith("- **De un solo uso:** "));
  assert.ok(index > 0, "falta el bullet «De un solo uso»");
  assert.ok(bullets[index - 1]?.startsWith("- **Con `amount`**"), bullets[index - 1]);
  const bullet = bullets[index] ?? "";
  for (const text of [
    "con `single_use: true`, la cuenta acepta una sola transferencia",
    "Con la primera que aceptamos (si tiene `amount`, la primera por exactamente ese monto) la " +
      "cerramos sola",
    "con `closed_by` en `single_use` y `closed_at` en cuándo la aceptamos",
    "te llegan `dedicated_account.transfer_received` y `dedicated_account.closed`, en cualquier orden",
    "Las que no aceptamos (por otro monto o por más de 99999999.99) no la usan: las devolvemos y " +
      "la cuenta sigue `active`",
    "Si llegan dos a la vez, aceptamos una sola y devolvemos la otra",
    "las que lleguen después de usada las devolvemos (`account_closed`)",
    "ya no se le puede transferir (se rechaza antes de salir)",
    "Podés cerrarla antes de que se use (`closed_by` en `account`)",
    "cerrar una ya usada la devuelve como está",
    "Sin `single_use` (o con `false` o `null`), la cuenta no se cierra sola: sigue aceptando las " +
      "transferencias que cumplen sus reglas (como `amount`) hasta que se cierra",
  ]) {
    assert.ok(bullet.includes(text), text);
  }
  // closed_by suma single_use y es un string abierto; single_use lo valida la API.
  const closed = section.split("\n").find((line) => line.startsWith("| `closed` |")) ?? "";
  assert.ok(
    closed.includes(
      "`account` (vos), `raya` (nosotros) o `single_use` (era de un solo uso y ya aceptamos su " +
        "transferencia); es un string abierto",
    ),
    closed,
  );
  assert.ok(section.includes("que `single_use` sea `true` o `false`"));
});

test("la sección Cuentas dedicadas sigue el flujo en orden", () => {
  // Crear → lo que llega (aceptado o devuelto) → retrieve → close.
  const section = readmeSection("Cuentas dedicadas");
  const flow = section.slice(section.indexOf("El flujo:"));
  const positions = [
    "dedicatedAccounts.create(",
    "dedicated_account.transfer_received",
    "dedicated_account.transfer_returned",
    "dedicatedAccounts.retrieve(",
    "dedicatedAccounts.close(",
  ].map((step) => flow.indexOf(step));
  assert.ok(
    positions.every((position) => position >= 0),
    String(positions),
  );
  assert.deepEqual(
    positions,
    [...positions].sort((a, b) => a - b),
    "el flujo está desordenado",
  );
  // El alta es la del ejemplo de la referencia (amount, description, external_reference y
  // metadata, sin alias), con su idempotencyKey; retrieve y close, con el cvu.
  const create = flow.indexOf("dedicatedAccounts.create(");
  const call = flow.slice(create, flow.indexOf("```", create));
  for (const text of [
    "amount: 45000",
    'description: "Cuenta del cliente 8812"',
    'external_reference: "cliente-8812"',
    'metadata: { cliente_id: "8812" }',
    "{ idempotencyKey: ",
  ]) {
    assert.ok(call.includes(text), text);
  }
  assert.doesNotMatch(call, /alias:/);
  assert.ok(flow.includes("dedicatedAccounts.retrieve(account.cvu)"));
  assert.ok(flow.includes("dedicatedAccounts.close(account.cvu)"));
});

test("las cuentas dedicadas en «Antes de empezar», «Errores», «Idempotencia», «Webhooks», «Sandbox» y «Seguridad»", () => {
  // El punto nuevo va al final de «Antes de empezar» (el 12): los anteriores no cambian de número.
  const item =
    readmeSection("Antes de empezar")
      .split("\n")
      .find((line) => line.includes("[cuentas dedicadas](#cuentas-dedicadas)")) ?? "";
  assert.match(
    item,
    /^12\. \*\*Para darles un CVU fijo a los clientes que te pagan, con \[cuentas dedicadas\]/,
  );
  for (const text of ["(punto 3)", "«Cuentas dedicadas»", "(#sandbox)"]) {
    assert.ok(item.includes(text), text);
  }
  // Sin habilitación por cuenta: API_NOT_ENABLED va solo entre los errores de la sección.
  assert.doesNotMatch(item, /API_NOT_ENABLED|habilit|piloto/i, item);
  // «Errores»: cada código cierra su fila, como en el catálogo.
  const errors = readmeSection("Errores");
  const codes = (start: string): string[] => {
    const row = errors.split("\n").find((line) => line.startsWith(start)) ?? "";
    return (row.split(" | ")[2] ?? "").split(", ");
  };
  const notFound = codes("| `NotFoundError` (subclase de la anterior) | 404 | ");
  assert.deepEqual(notFound.slice(-2), ["`MERCHANT_NOT_FOUND`", "`DEDICATED_ACCOUNT_NOT_FOUND`"]);
  const unprocessable = codes("| `UnprocessableEntityError` | 422 | ");
  assert.deepEqual(unprocessable.slice(-2), ["`DESCRIPTOR_REJECTED`", "`ALIAS_UNAVAILABLE`"]);
  assert.ok(
    errors.includes(
      "`ALIAS_UNAVAILABLE`: el alias que pediste para una [cuenta dedicada](#cuentas-dedicadas) " +
        "no está disponible (`error.data.field` en `alias`): probá con otro.",
    ),
  );
  assert.ok(
    readmeSection("Idempotencia").includes(
      "las de las cuentas dedicadas (`dedicatedAccounts.create` y `close`)",
    ),
  );
  const webhooks = readmeSection("Webhooks");
  for (const [type] of DEDICATED_EVENTS) assert.ok(webhooks.includes(`\`${type}\``), type);
  assert.ok(webhooks.includes("grupo «Cuentas dedicadas»"));
  const notYet =
    readmeSection("Sandbox")
      .split("\n")
      .find((line) => line.startsWith("- **Todavía no está disponible en el sandbox:**")) ?? "";
  assert.ok(notYet.includes("las cuentas dedicadas (`dedicatedAccounts.*`)"), notYet);
  const security = readmeSection("Seguridad");
  assert.ok(
    security.includes(
      "El `payer` de las transferencias a una [cuenta dedicada](#cuentas-dedicadas)",
    ),
  );
  // La nota del payer termina en que son datos personales, sin la oración de `description`,
  // `external_reference` y `metadata`; la sección no tiene una nota de datos personales.
  const payer =
    security
      .split("\n")
      .find((line) =>
        line.startsWith(
          "- El `payer` de las transferencias a una [cuenta dedicada](#cuentas-dedicadas)",
        ),
      ) ?? "";
  assert.ok(
    payer.endsWith(
      "también son datos personales: no los escribas en logs (`console.log(event)` los muestra).",
    ),
    payer,
  );
  assert.doesNotMatch(payer, /sensibles|`description`|`external_reference`|`metadata`/, payer);
  assert.doesNotMatch(
    readmeSection("Cuentas dedicadas"),
    /\*\*Datos personales:\*\*|datos personales sensibles/,
  );
});

test("las cuentas dedicadas: sin un caso de uso puntual, «piloto», habilitación por cuenta, quién emite el CVU ni el banco", () => {
  // La sección del README (la página de npm), su bloque del CHANGELOG (y las entradas de la 1.6.1 y
  // de la 1.6.2), el ejemplo y el código nuevo (sus comentarios llegan a dist/) no nombran ningún
  // caso de uso puntual, nunca dicen «piloto» ni que se habilitan por cuenta (API_NOT_ENABLED va
  // solo entre los errores) y no nombran al titular legal de los CVU, su CUIT, los pools, los
  // interruptores ni a quién procesa las transferencias. Tampoco dicen que el banco hace algo.
  const read = (file: string): string => readFileSync(path.join(ROOT, file), "utf8");
  const docs: [string, string][] = [
    ["README.md › Cuentas dedicadas", readmeSection("Cuentas dedicadas")],
    ["CHANGELOG.md › Cuentas dedicadas", changelogDedicatedBlock()],
    ["CHANGELOG.md › 1.6.1", changelogEntry("1.6.1")],
    ["CHANGELOG.md › 1.6.2", changelogEntry("1.6.2")],
    [DEDICATED_EXAMPLE, read(DEDICATED_EXAMPLE)],
    ...DEDICATED_SOURCES.map((file): [string, string] => [file, read(file)]),
  ];
  for (const [where, text] of docs) {
    assert.ok(text.length > 500, where);
    assert.doesNotMatch(text, /colegio|escuela|familia|alumno|cuota|matr[ií]cula/i, where);
    assert.doesNotMatch(text, /piloto|se habilitan|habilitan por cuenta|cuenta por cuenta/i, where);
    // Ni la nota de datos sensibles de description, external_reference y metadata (salió el
    // 2026-12-05): solo queda la de payer.
    assert.doesNotMatch(text, /datos personales sensibles|no pongas datos personales/i, where);
    assert.doesNotMatch(text, /PHILIDOR|30718257073|coinag|coelsa|\bpools?\b|interruptor/i, where);
    const rest = text.replace(/su banco o billetera|bancos o billeteras/g, "");
    assert.doesNotMatch(rest, /banco/i, where);
  }
  // API_NOT_ENABLED, una sola vez en la sección: entre sus errores (el bullet de «Crear»), con la
  // oración de siempre.
  const section = readmeSection("Cuentas dedicadas");
  const errors =
    section
      .split("\n")
      .find((line) => line.startsWith("- **Crear** necesita tu negocio configurado")) ?? "";
  assert.ok(errors.includes(DEDICATED_NOT_ENABLED), errors);
  assert.equal(section.split("API_NOT_ENABLED").length, 2, "API_NOT_ENABLED, una sola vez");
  // El ejemplo avisa que crea un CVU de verdad.
  assert.ok(read(DEDICATED_EXAMPLE).includes("ATENCIÓN: crea un CVU real"));
  // El CUIT o CUIL de quien paga, en las fixtures, tiene el verificador cambiado a propósito.
  assert.equal(taxIdIsValid(DEDICATED_TRANSFER_RECEIVED.payer.tax_id), false);
});

test("el CHANGELOG: las cuentas dedicadas en la 1.6.0, debajo de lo que ya estaba", () => {
  const changelog = readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
  // En la entrada de la 1.6.0 (ya publicada: no cambia), después de su primer bloque y antes de la
  // 1.5.1. Se busca desde su título: las entradas de la 1.6.1 y de la 1.6.2 también empiezan con
  // «Cuentas dedicadas: ».
  const heading = changelog.indexOf("\n## 1.6.0");
  const start = changelog.indexOf("\nCuentas dedicadas: ", heading);
  assert.ok(heading > 0 && heading < start, "va en la entrada de la 1.6.0");
  assert.ok(start > changelog.indexOf("\n\n", heading + 1) + 1, "debajo del primer bloque");
  assert.ok(start < changelog.indexOf("\n## 1.5.1\n"), "antes de la 1.5.1");
  const block = changelogDedicatedBlock();
  for (const text of [
    "`client.dedicatedAccounts.create(params?, options?)`",
    "`client.dedicatedAccounts.retrieve(cvu)`",
    "`client.dedicatedAccounts.close(cvu)`",
    "`DedicatedAccount.create/retrieve/close(…)`",
    "`account.close()`",
    "`DedicatedAccountTransfer`",
    "`DEDICATED_ACCOUNT_NOT_FOUND`",
    "`ALIAS_UNAVAILABLE`",
    "el catálogo queda en 70 códigos",
    "los webhooks son el registro de lo que aceptamos y devolvemos",
    '`code === "SANDBOX_NOT_SUPPORTED"`',
    "examples/cuentas-dedicadas.mjs",
    ...DEDICATED_EVENTS.map(([type]) => `\`${type}\``),
    // De un solo uso: el parámetro en el orden del body, qué hace, la clave nueva del objeto y
    // closed_by abierto.
    "`alias`, `amount`, `single_use`, `description`, `external_reference` y `metadata`",
    "Con `single_use: true` es de un solo uso: acepta una sola transferencia y con la primera " +
      "que aceptamos la cerramos sola (`closed_by` en `single_use`)",
    "14 claves",
    "`single_use` (un boolean)",
    "`closed_by` (`account`, `raya`, `single_use` o `null`)",
    "`status`, `closed_by` y `return_reason` son strings abiertos",
  ]) {
    assert.ok(block.includes(text), text);
  }
  assert.doesNotMatch(block, /13 claves y sin `id`/);
});

test("el CHANGELOG: la 1.6.1, arriba de la 1.6.0, saca el alias de crear una cuenta dedicada", () => {
  // Ya publicada: queda como se publicó, aunque la 1.6.2 devolvió el alias.
  const entry = changelogEntry("1.6.1");
  const versions = changelogVersions();
  assert.equal(versions[versions.indexOf("1.6.1") + 1], "1.6.0");
  for (const text of [
    "Cuentas dedicadas: el alias ya no se elige.",
    '`InvalidRequestError` con `code === "PARAMETER_UNKNOWN"`',
    "`client.dedicatedAccounts.create(params?, options?)` y `DedicatedAccount.create(…)` ya no " +
      "reciben `alias`",
    "`DedicatedAccountCreateParams` no lo tiene",
    "pasarlo falla con `TypeError` sin mandar nada, como cualquier parámetro desconocido",
    // El body, en el orden de la API de entonces: sin alias adelante.
    "`amount`, `single_use`, `description`, `external_reference` y `metadata`",
    "`account.alias` no cambia",
    "sale `ALIAS_UNAVAILABLE`, y el catálogo queda en 69 códigos",
    "no espera a la 2.0.0",
  ]) {
    assert.ok(entry.includes(text), text);
  }
  assert.doesNotMatch(entry, /`alias`, `amount`/);
});

test("el CHANGELOG: la 1.6.2, arriba de la 1.6.1, devuelve el alias de crear una cuenta dedicada", () => {
  const entry = changelogEntry("1.6.2");
  const versions = changelogVersions();
  assert.equal(versions[versions.indexOf("1.6.2") + 1], "1.6.1");
  for (const text of [
    "Cuentas dedicadas: vuelve el alias elegido.",
    "la API lo vuelve a aceptar, así que esta versión lo devuelve: todo queda como en la 1.6.0.",
    "`client.dedicatedAccounts.create(params?, options?)` y `DedicatedAccount.create(…)` vuelven " +
      "a recibir `alias` (`DedicatedAccountCreateParams.alias?: string | null`)",
    "de 6 a 20 caracteres (letras sin tildes ni ñ, números, punto o guion), que empieza y termina " +
      "con una letra o un número",
    "Sin él (o en `null`), lo generamos nosotros.",
    // El body, en el orden de la API: con el alias adelante, como en la 1.6.0.
    "`alias`, `amount`, `single_use`, `description`, `external_reference` y `metadata`",
    "vuelve `ALIAS_UNAVAILABLE` (`UnprocessableEntityError`, con `error.data.field` en `alias`)",
    "El catálogo vuelve a 70 códigos.",
    "README: «Cuentas dedicadas» y «Errores» como en la 1.6.0.",
    "El código que no pasa `alias` sigue igual que con la 1.6.1.",
  ]) {
    assert.ok(entry.includes(text), text);
  }
});

test("el README y los ejemplos: sin CDNs de terceros, el SDK de servidor viejo ni competidores", () => {
  const files = readdirSync(path.join(ROOT, "examples")).map((name) => path.join("examples", name));
  for (const file of ["README.md", ...files]) {
    const text = readFileSync(path.join(ROOT, file), "utf8");
    // Identity.js va por npm o por el CDN de Raya, solo con sus URLs; nunca por un CDN de
    // terceros ni copiado a los estáticos del sitio.
    for (const [url] of text.matchAll(/https?:\/\/js\.raya\.cash[^\s"'`)<>]*/g)) {
      assert.match(url, IDENTITY_JS_URL, `${file}: URL del CDN inesperada`);
    }
    assert.doesNotMatch(text, /unpkg|jsdelivr|esm\.sh|skypack|cdnjs/i, file);
    assert.doesNotMatch(
      text,
      /archivos estáticos|tus estáticos|node_modules\/rayacash-identity\/dist/i,
      file,
    );
    assert.doesNotMatch(text, /RayaIdentityClient/, file);
    assert.doesNotMatch(text, COMPETITOR, file);
  }
});

test("la sección Monto abierto: después de Montos, en el índice, sin amount y con amount_received", () => {
  assert.ok(
    README.includes(
      "\n- [Montos](#montos)\n- [Monto abierto](#monto-abierto)\n- [Idempotencia](#idempotencia)\n",
    ),
    "falta en el índice, entre Montos e Idempotencia",
  );
  const start = README.indexOf("\n## Monto abierto\n");
  assert.ok(README.indexOf("\n## Montos\n") < start, "va después de «Montos»");
  assert.ok(start < README.indexOf("\n## Idempotencia\n"), "va antes de «Idempotencia»");
  const section = readmeSection("Monto abierto");
  for (const text of [
    "existen desde la 1.6.0",
    "`amount: null`",
    "`amount_received`",
    "`number | null`",
    "https://raya.cash/pago/",
    "Cuenta solo la primera transferencia",
    "Nunca mandes `amount: 0`",
    '`code === "PARAMETER_INVALID"`',
    '`code === "IDEMPOTENCY_KEY_REUSED"`',
    "links de pago de monto abierto",
    '`code === "PARAMETER_MISSING"`',
  ]) {
    assert.ok(section.includes(text), text);
  }
  // El ejemplo crea el pago sin amount y el del webhook decide con amount_received.
  const blocks = [...section.matchAll(/```js\n([\s\S]*?)```/g)].map((match) => match[1] ?? "");
  assert.equal(blocks.length, 2);
  assert.match(blocks[0] ?? "", /client\.payments\.create\(\n\s+\{ description: "Donación"/);
  assert.doesNotMatch(blocks[0] ?? "", /amount:/);
  assert.match(blocks[1] ?? "", /payment\.amount_received/);
  // El sandbox lo repite: simulateTransfer necesita el amount de un pago de monto abierto.
  assert.ok(
    readmeSection("Sandbox").includes(
      "En un pago de [monto abierto](#monto-abierto), `amount` es obligatorio",
    ),
  );
});

test("el código y los scripts no nombran competidores (los comentarios llegan a dist/)", () => {
  for (const folder of ["src", "scripts"]) {
    for (const name of readdirSync(path.join(ROOT, folder))) {
      const text = readFileSync(path.join(ROOT, folder, name), "utf8");
      assert.doesNotMatch(text, COMPETITOR, `${folder}/${name}`);
    }
  }
});

for (const folder of ["examples", "scripts"]) {
  for (const name of readdirSync(path.join(ROOT, folder)).filter((file) => file.endsWith(".mjs"))) {
    test(`${folder}/${name} compila`, () => {
      checkSyntax(path.join(ROOT, folder, name));
    });
  }
}
