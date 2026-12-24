# rayacash

El SDK oficial de Node.js para la [API de Raya Cash](https://raya.cash/api). Te deja cobrar por transferencia con un CVU exclusivo por pago (también en nombre de las empresas que son tus clientes), con links de pago que compartís o con un CVU fijo para cada cliente que te paga, mandar plata a cualquier CBU, CVU o alias, consultar tu saldo, conciliar tus depósitos (y, por su COELSA ID, cualquier transferencia que te hicieron), verificar los webhooks, cobrar a nombre de las cuentas que conecten tu app, con tu comisión, confirmar la identidad de tus clientes con su DNI y una prueba de vida, darles un CVU a su nombre con Raya PSP y emitirles facturas electrónicas de ARCA con el Facturador; todo con reintentos seguros e idempotencia incluidos.

```js
import { RayaClient } from "rayacash";

const client = new RayaClient(); // lee tu clave secreta de RAYA_SECRET_KEY

const payment = await client.payments.create({ amount: 15000, description: "Pedido #1042" });
console.log(payment.bank_transfer.cvu, payment.checkout_url);
```

Versión 1.8.0. Requiere Node.js 22 o más nuevo. Los cambios de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Contenido

- [Antes de empezar](#antes-de-empezar)
- [Instalación](#instalación)
- [Inicio rápido](#inicio-rápido)
- [Estilo global](#estilo-global)
- [ESM, CommonJS y TypeScript](#esm-commonjs-y-typescript)
- [Montos](#montos)
- [Monto abierto](#monto-abierto)
- [Idempotencia](#idempotencia)
- [Reintentos y timeouts](#reintentos-y-timeouts)
- [Paginación](#paginación)
- [Merchants](#merchants)
- [Links de pago](#links-de-pago)
- [Cuentas dedicadas](#cuentas-dedicadas)
- [Conciliación](#conciliación)
- [Identidad](#identidad)
- [Raya PSP](#raya-psp)
- [Facturador](#facturador)
- [Raya Connect](#raya-connect)
- [Errores](#errores)
- [Webhooks](#webhooks)
- [Sandbox](#sandbox)
- [Tests de tu integración](#tests-de-tu-integración)
- [Configuración avanzada](#configuración-avanzada)
- [Seguridad](#seguridad)
- [Versionado y compatibilidad](#versionado-y-compatibilidad)
- [Desarrollo](#desarrollo)

## Antes de empezar

1. **Tu cuenta de Raya con la identidad verificada** (si no, `API_KEY_ACCOUNT_LOCKED`) y la API habilitada (si no, `API_NOT_ENABLED`: escribinos a soporte@raya.cash).
2. **Tu clave secreta** (`raya_sk_live_…`), de [Developers › API Keys](https://raya.cash/dashboard/developers/api-keys). La vas a ver completa una sola vez: guardala en una variable de entorno de tu servidor. Si tu cuenta tiene [sandbox](#sandbox), cada sandbox tiene además su clave secreta de prueba (`raya_sk_test_…`), para probar sin plata real.
3. **Para cobrar:** tu negocio configurado en [Configuración › Negocio](https://raya.cash/dashboard/settings/business), con sus datos y su nombre comercial aprobado: es el titular de tus CVUs de cobro, lo que ve quien te paga. Si falta un dato, crear un pago da `MERCHANT_NOT_CONFIGURED`; si solo falta el nombre comercial, o todavía lo estamos revisando, `BUSINESS_NAME_REQUIRED`.
4. **Para los webhooks:** un destino en [Developers › Webhooks](https://raya.cash/dashboard/developers/webhooks) y su secreto (`whsec_…`).
5. **Para cobrar a nombre de otras cuentas:** una aplicación en [Developers › Apps](https://raya.cash/dashboard/developers/apps), con su `client_id`, su `client_secret` y tus URLs de redirección. Ver [Raya Connect](#raya-connect).
6. **Para enviar [payouts](#payouts):** los payouts activados en tu cuenta (los pedís desde [Transferencias](https://raya.cash/dashboard/connect/payouts), en Negocios › Connect del dashboard: nos contás para qué los vas a usar y revisamos tu solicitud; hasta que la aprobemos, crear un payout da `PAYOUTS_NOT_ACTIVATED`) y el descriptor del comercio configurado en [Configuración › Negocio](https://raya.cash/dashboard/settings/business) (sin eso, da `PAYOUT_ORIGIN_UNAVAILABLE`).
7. **Para verificar identidades con [Identidad](#identidad):** Identidad activada en tu cuenta (la pedís desde [Identidad](https://raya.cash/dashboard/identity), en el dashboard: nos contás para qué la vas a usar y revisamos tu solicitud; hasta que la aprobemos, crear una verificación da `IDENTITY_NOT_ACTIVATED`) y, para el resultado, un destino de webhooks suscripto a los eventos de «Identidad». Identidad todavía no está disponible en el [sandbox](#sandbox): con una clave de prueba (`raya_sk_test_…`) responde 403 `SANDBOX_NOT_SUPPORTED`.
8. **Para darles un CVU a tus clientes con [Raya PSP](#raya-psp):** una cuenta de empresa con Raya PSP activado (lo pedís desde [Raya PSP](https://raya.cash/dashboard/psp/customers), en el dashboard, y revisamos tu solicitud; hasta que lo aprobemos, da `PSP_NOT_ACTIVATED`) y, para enterarte de lo que pasa con tus clientes, un destino de webhooks suscripto a los eventos de «Raya PSP». Raya PSP todavía no está disponible en el [sandbox](#sandbox).
9. **Para emitir facturas electrónicas con el [Facturador](#facturador):** el Facturador configurado en [Negocios › Facturador](https://raya.cash/dashboard/invoicing), con tu punto de venta, tu certificado y tu clave privada de ARCA (hasta que esté listo, crear una factura da `FACTURADOR_NOT_READY`) y, para el resultado, un destino de webhooks suscripto a los eventos de «Facturador». El Facturador no está disponible en el [sandbox](#sandbox).
10. **Para cobrar en nombre de tus [merchants](#merchants):** tu negocio configurado, como para cobrar (punto 3), y los merchants habilitados en tu cuenta: si todavía no los tiene, dan `API_NOT_ENABLED` (escribinos a soporte@raya.cash).
11. **Para enviar transferencias desde tu saldo:** las transferencias por API habilitadas en tu cuenta (vienen deshabilitadas: escribinos a soporte@raya.cash para habilitarlas; hasta entonces, `transfers.create` da `TRANSFERS_NOT_ENABLED`). Consultar y listar tus transferencias funciona igual.
12. **Para darles un CVU fijo a los clientes que te pagan, con [cuentas dedicadas](#cuentas-dedicadas):** tu negocio configurado, como para cobrar (punto 3). Para enterarte de lo que llega a cada CVU, un destino de webhooks suscripto a los eventos de «Cuentas dedicadas». Todavía no están disponibles en el [sandbox](#sandbox).
13. **Para cobrar con [links de pago](#links-de-pago):** tu negocio configurado y su nombre comercial aprobado, como para cobrar (punto 3). Todavía no están disponibles en el [sandbox](#sandbox).

## Instalación

```bash
npm install rayacash
# o
pnpm add rayacash
# o
yarn add rayacash
```

No tiene dependencias: usa el `fetch` y el `crypto` de Node.

## Inicio rápido

```js
import { RayaClient } from "rayacash";

const client = new RayaClient(process.env.RAYA_SECRET_KEY);

// Tu saldo disponible, en pesos.
const balance = await client.balance.retrieve();
console.log(balance.available);

// Cobrar: un pago con un CVU y un alias exclusivos.
let payment = await client.payments.create(
  {
    amount: 15000,
    description: "Pedido #1042",
    external_reference: "pedido-1042",
    return_url: "https://tienda.example.com/pedidos/1042",
    metadata: { cliente_id: "8812" },
  },
  { idempotencyKey: order.paymentIdempotencyKey }, // un UUID v4 guardado con el pedido
);
// Mostrá payment.bank_transfer.cvu y payment.bank_transfer.alias, o mandá a quien paga a:
console.log(payment.checkout_url);

// Consultar un pago (por ejemplo, cuando quien paga vuelve a return_url).
payment = await client.payments.retrieve(payment.id);
if (payment.status === "succeeded") {
  // entregá el pedido
}

// Reembolsar un pago (total, hasta 30 días después de pagado).
payment = await client.payments.refund(payment.id, { idempotencyKey: refund.idempotencyKey });

// Enviar una transferencia a un CBU, CVU o alias. La idempotencyKey es obligatoria.
const transfer = await client.transfers.create(
  { amount: "25000.50", destination: "0000123380736153041182" },
  { idempotencyKey: payout.idempotencyKey }, // guardala ANTES de llamar
);
console.log(transfer.status, transfer.counterparty.name); // "pending" (otro banco) o "completed" (Raya)

// Tus depósitos de un día, página por página.
const page = await client.transfers.list({
  direction: "inbound",
  created_gte: "2026-10-23T00:00:00-03:00",
  created_lt: "2026-10-24T00:00:00-03:00",
  limit: 100,
});
for await (const deposit of page.autoPagingIter()) {
  console.log(deposit.id, deposit.net_amount);
}
```

Cada método devuelve una promesa. Los parámetros van con los nombres de la API (`external_reference`, `created_gte`) y las opciones de la llamada, como la `idempotencyKey`, en el último argumento.

Cada respuesta es un objeto del SDK (`Balance`, `Transfer`, `Payment`, `Merchant`, `Product`, `PaymentLink`, `DedicatedAccount`, `Reconciliation`, `ConnectOrder`, `ConnectPayout`, `User`, `OAuthToken`, `IdentityVerification`, `IdentityVerificationFiles`, `PspCustomer`, `PspCustomerBalance`, `PspTransfer`, `PspBalance`, `Invoice`, `Event` o `ListObject`) cuyos campos son exactamente el JSON de la API: `JSON.stringify(payment)` y `{ ...payment }` dan ese JSON. Los valores vienen tal como los manda la API: montos `number` y fechas en string ISO 8601 (`"2026-10-24T14:00:00Z"`). Si la API suma un campo nuevo, lo ves igual (`payment.campo_nuevo`).

Cada objeto trae `lastResponse`, con el `requestId` (`req_…`) que nos tenés que mandar si escribís a soporte:

```js
console.log(payment.lastResponse.requestId);
```

## Estilo global

También podés configurar una clave para todo el proceso y llamar a las clases:

```js
import { Balance, config, Payment, Transfer } from "rayacash";

config.apiKey = process.env.RAYA_SECRET_KEY; // si no la asignás, se lee de RAYA_SECRET_KEY

const balance = await Balance.retrieve();
let payment = await Payment.create({ amount: 15000, description: "Pedido #1042" });
payment = await Payment.retrieve(payment.id);
const refunded = await payment.refund(); // o Payment.refund(payment.id)
const transfer = await Transfer.create(
  { amount: 25000, destination: "proveedor.ejemplo" },
  { idempotencyKey: payout.idempotencyKey },
);
const page = await Transfer.list({ direction: "inbound" });
```

Los dos estilos usan el mismo núcleo y se comportan igual. `config` se lee en cada request, así que cambiarlo entre llamadas surte efecto enseguida, y está sellado: asignar una opción que no existe (`config.apikey`) falla en vez de no hacer nada. Preferí `RayaClient` si tu proceso usa más de una clave o si querés configurar cada cliente por separado. `payment.refund()` usa el cliente del que vino el pago: si lo trajiste con un `RayaClient`, usa ese cliente; si no, la configuración global. Las apps tienen lo mismo: `OAuth.token(…)`, `User.retrieve(…)`, `ConnectOrder.create/retrieve/refund(…)` y `order.refund()`, con `config.apiKey` igual al access_token de la cuenta conectada. `ConnectPayout.create/retrieve/list(…)` va con tu clave secreta, igual que los merchants (`Merchant.create/retrieve/list/update/deactivate/reactivate(…)`, `merchant.update()`, `merchant.deactivate()` y `merchant.reactivate()`), los productos (`Product.create/retrieve/list/update(…)` y `product.update()`), los links de pago (`PaymentLink.create/retrieve/list/update/delete/listPayments(…)`, `link.update()`, `link.delete()` y `link.listPayments()`), las cuentas dedicadas (`DedicatedAccount.create/retrieve/close(…)` y `account.close()`), la conciliación (`Reconciliation.create(…)`), Identidad (`IdentityVerification.create/retrieve/list/cancel/files(…)` y `verification.cancel()`), Raya PSP (`PspCustomer.create/retrieve/list/retrieveBalance/block/unblock/close/recreate(…)`, `customer.block()` y las otras tres acciones, `PspTransfer.create/retrieve/list(…)` y `PspBalance.retrieve()`) y el Facturador (`Invoice.create/retrieve/list(…)`). En un [sandbox](#sandbox), con su clave secreta de prueba, también `Payment.simulateTransfer(…)`.

## ESM, CommonJS y TypeScript

El paquete trae las dos versiones, ESM y CommonJS, y los tipos:

```js
import { RayaClient } from "rayacash"; // ESM
// const { RayaClient } = require("rayacash"); // CommonJS
```

En TypeScript, cada objeto conoce sus campos (`payment.bank_transfer.cvu` es `string`) y los enums son uniones (`payment.status` es `"pending" | "succeeded" | …`). `transfers.create`, `connect.payouts.create`, `psp.transfers.create` e `invoices.create` sin `idempotencyKey` no compilan. Para distinguir el objeto de un evento, usá `instanceof`:

```js
import { ConnectOrder, Payment, Transfer } from "rayacash";

const object = event.data.object; // Transfer | Payment | DedicatedAccount | DedicatedAccountTransfer | ConnectOrder | IdentityVerification | Invoice | PspCustomer | PspTransfer | PspDocumentRequest | RayaObject
if (object instanceof Payment) {
  console.log(object.external_reference);
} else if (object instanceof Transfer) {
  console.log(object.net_amount);
} else if (object instanceof ConnectOrder) {
  console.log(object.fee); // tu comisión
}
```

## Montos

- La API trabaja en **pesos** (no en centavos), con hasta 2 decimales. `currency` es siempre `"ARS"`.
- **Para mandar** un monto podés pasar un `number`, un `string` decimal, un `bigint` o un decimal exacto, como el `Decimal` de decimal.js o de Prisma (y los de big.js o bignumber.js): `15000`, `15000.5`, `"15000.50"`, `15000n` o `new Decimal("15000.50")`. Viaja como número JSON (nunca como string).
- **El SDK nunca redondea.** Si mandás más de 2 decimales (por ejemplo, un `number` con ruido como `0.1 + 0.2`), la API responde `PARAMETER_INVALID` y no se hace nada. Si tus montos salen de cuentas o de tu base de datos, pasalos como string o como `Decimal`.
- **Los montos que recibís** (`amount`, `fee`, `net_amount`, `available`…) llegan como `number` (salvo el `amount` de un pago de [monto abierto](#monto-abierto), que es `null` hasta que llega la transferencia). Para sumar o comparar con exactitud, pasalos a centavos enteros:

```js
let cents = 0;
for (const transfer of page) cents += Math.round(transfer.net_amount * 100);
console.log((cents / 100).toFixed(2)); // exacto: "48169.59"
```

## Monto abierto

Si no sabés de antemano cuánto te van a pagar (una donación, una seña, una cuota que elige quien paga), creá el pago **sin `amount`**: quien paga transfiere el monto que quiera desde su banco o billetera, y ese es el monto del pago. Mandar `amount: null` es lo mismo. Los pagos sin `amount` existen desde la 1.6.0.

```js
import { RayaClient } from "rayacash";

const client = new RayaClient(process.env.RAYA_SECRET_KEY);

const payment = await client.payments.create(
  { description: "Donación", external_reference: "donacion-731" },
  { idempotencyKey: donation.paymentIdempotencyKey }, // un UUID v4 guardado con la donación
);
console.log(payment.amount); // null: el monto lo decide quien paga
console.log(payment.checkout_url); // https://raya.cash/pago/…: el CVU y el alias, sin un monto
```

La primera transferencia que llega deja el pago `succeeded`, **sea del monto que sea**, y lo que llegó es el monto del pago. Por eso, antes de entregar, decidí con `amount_received` y no solo con el `status`:

```js
if (event.type === "payment.succeeded") {
  const payment = event.data.object;
  // Lo que transfirieron: en un pago de monto abierto, payment.amount es lo mismo.
  registerDonation(payment.external_reference, payment.amount_received);
}
```

- **`payment.amount` es `null`** mientras no llega la transferencia (`pending` o `expired`); cuando llega, es lo recibido, igual a `amount_received`. En TypeScript, `Payment.amount` es `number | null`: en un pago con monto, siempre es un número.
- **Cuenta solo la primera transferencia.** Un pago de monto abierto nunca falla por el monto (`failure_code` nunca es `amount_mismatch`), y si quien paga transfiere otra vez al mismo CVU, esa transferencia se la devolvemos sola.
- **Si esperás un mínimo** (por ejemplo, una seña), comparalo con `amount_received` antes de entregar: una transferencia de $ 1 también deja el pago `succeeded`.
- **Nunca mandes `amount: 0`** para pedir un monto abierto: da `InvalidRequestError` con `code === "PARAMETER_INVALID"`. Sin `amount` y con `amount: null` es el mismo request, también para la idempotencia: reusar la `idempotencyKey` de un pago con monto para uno sin monto (o al revés) da `IdempotencyError` con `code === "IDEMPOTENCY_KEY_REUSED"`.
- **Los links de pago de monto abierto** (los que creás en el dashboard o con `open_amount: true`, ver [Links de pago](#links-de-pago)) también crean pagos así: aunque tu integración nunca cree uno sin `amount`, te pueden llegar `payment.*` con `amount` en `null`.
- En el [sandbox](#sandbox), `testHelpers.payments.simulateTransfer` necesita el `amount` de un pago de monto abierto: sin él da `InvalidRequestError` con `code === "PARAMETER_MISSING"` (y `error.param` en `amount`).

## Idempotencia

Con una `Idempotency-Key` podés reintentar un POST sin miedo a que se haga dos veces: si ya lo procesamos, te devolvemos el mismo resultado.

- **`transfers.create`, `connect.payouts.create`, `psp.transfers.create` e `invoices.create` exigen la `idempotencyKey`.** Generá un UUID v4 (`crypto.randomUUID()`) para cada transferencia, payout o factura, **guardalo con la operación en tu base antes de llamar** y reusalo en cada reintento. Así, si tu proceso se corta después de mandar la request, el reintento no transfiere ni factura dos veces.
- En `payments.create`, `payments.refund`, las escrituras de los merchants (`payments.merchants.create`, `update`, `deactivate` y `reactivate`), las de los productos y los links de pago (`products.create` y `update`, `paymentLinks.create` y `update`), las de las cuentas dedicadas (`dedicatedAccounts.create` y `close`), `connect.orders.create`, `connect.orders.refund`, `identity.verifications.create`, `identity.verifications.cancel`, `psp.customers.create` y las acciones de un cliente (`psp.customers.block`, `unblock`, `close` y `recreate`) es opcional pero recomendada. Si no la pasás, el SDK genera una que protege solo los reintentos de esa llamada. `oauth.token`, `testHelpers.payments.simulateTransfer` (del [sandbox](#sandbox)) y `reconciliations.create` son los únicos POST que no la llevan: el `code` se canjea una sola vez, un pago se simula una sola vez y una [conciliación](#conciliación) es solo una consulta. Los GET y el DELETE (`paymentLinks.delete`) tampoco la llevan: repetirlos no cambia nada.
- El SDK reintenta siempre con la misma clave. La que usó queda en `obj.lastResponse.idempotencyKey` y en `error.idempotencyKey`, para que puedas reintentar más tarde.
- Guardamos cada clave 24 horas, para toda tu cuenta. Usar la misma clave con otros parámetros da `IdempotencyError` con `code === "IDEMPOTENCY_KEY_REUSED"`.
- Si una transferencia o un payout terminó `failed`, o una factura terminó `rejected` o `failed`, para intentarlo de nuevo usá una clave **nueva**: con la misma te devolvemos la respuesta original.

```js
import { randomUUID } from "node:crypto";
import { APIConnectionError } from "rayacash";

const key = randomUUID();
await payout.saveIdempotencyKey(key); // primero guardala

try {
  const transfer = await client.transfers.create(
    { amount: 25000, destination: "proveedor.ejemplo" },
    { idempotencyKey: key },
  );
} catch (error) {
  if (error instanceof APIConnectionError) {
    // no sabemos si salió: reintentá más tarde con la MISMA key (nunca se hace dos veces)
  }
}
```

## Reintentos y timeouts

El SDK reintenta solo lo que es seguro reintentar, siempre con la misma `Idempotency-Key` (los GET y `paymentLinks.delete` no llevan una, pero se reintentan igual):

| Respuesta | ¿Reintenta? | Espera |
|---|---|---|
| Sin respuesta (corte de conexión, timeout) | Sí | Exponencial con jitter (0,5 s, 1 s, 2 s… hasta 8 s) |
| `409 IDEMPOTENCY_KEY_IN_USE` | Sí | Lo que pide `Retry-After` |
| `429 RATE_LIMITED` | Sí | `Retry-After` |
| `408` y los `5xx` (`500`, `502`, `503`, `504`…) | Sí | `Retry-After` o exponencial |
| `503 API_UNAVAILABLE` (mantenimiento) | No | — |
| Cualquier otro `4xx` | No: no se hizo nada | — |

- Por defecto, **2 reintentos** (3 intentos en total). Cambialo con `new RayaClient({ maxNetworkRetries: … })` o por llamada con `{ maxNetworkRetries: 0 }` en las opciones.
- Si el servidor pide esperar más de 60 s (`Retry-After`), el SDK no se queda esperando: lanza el error con `error.retryAfter` (en segundos) para que lo reprogrames.
- **Timeout:** 65 s por intento (10 s para conectar), en **milisegundos**: `65_000`. Crear un pago puede tardar hasta 40 s si damos de alta un CVU nuevo, y crear un merchant o cambiar su descriptor, o crear una cuenta dedicada, hasta 45 s; el servidor corta a los 60 s, así que no lo bajes de 60 000. Cambialo con `new RayaClient({ timeout: … })` o por llamada con `{ timeout: 90_000 }`.

```js
const client = new RayaClient({ maxNetworkRetries: 4, timeout: 90_000 });
const balance = await client.balance.retrieve({ timeout: 10_000, maxNetworkRetries: 0 });
```

## Paginación

`transfers.list()` devuelve una página (`ListObject`), de la más nueva a la más vieja. `for…of` recorre esa página; `autoPagingIter()` recorre todas, pidiendo las siguientes con los mismos filtros y opciones:

```js
const page = await client.transfers.list({
  direction: "inbound", // o "outbound"
  status: "completed", // pending, completed, failed o reversed
  created_gte: new Date("2026-10-01T00:00:00-03:00"), // un Date o un string ISO 8601 con zona
  created_lt: new Date("2026-11-01T00:00:00-03:00"), // rango semiabierto: los meses no se pisan
  limit: 100, // de 1 a 100 (por defecto, 20)
});
for await (const transfer of page.autoPagingIter()) {
  console.log(transfer.id, transfer.amount);
}

// A mano: page.data, page.has_more, page.next_cursor y await page.nextPage().
```

Las demás listas andan igual, cada una con sus filtros: `payments.merchants.list`, `products.list`, `paymentLinks.list` y `paymentLinks.listPayments` (los pagos de un link), `connect.payouts.list`, `identity.verifications.list`, `psp.customers.list`, `psp.transfers.list` e `invoices.list`.

Los cobros de tus pagos no aparecen en Transferencias: se siguen en cada `Payment` y con los webhooks `payment.*`. Los [payouts](#payouts) sí aparecen, con el mismo `id`: no los cuentes dos veces.

## Merchants

Con **merchants** cobrás en nombre de las empresas (o las personas) que son tus clientes: das de alta cada una con su nombre, su CUIT o CUIL y un **descriptor**, y al crear un pago le pasás su `id` en `merchant`. El CVU del pago sale a nombre del descriptor: es lo que ve quien paga en su banco o billetera y en la página de pago. La plata se acredita en tu cuenta, como cualquier pago, y el pago trae el merchant en `payment.merchant`. El CUIT del CVU no es el del merchant ni el tuyo. No es [Raya Connect](#raya-connect), donde cobrás para otra cuenta de Raya, que recibe la plata, ni [Raya PSP](#raya-psp), donde cada cliente tiene un CVU fijo a su nombre y su propio saldo: con merchants, lo único que cambia es el nombre que ve quien paga. Funciona también en el [sandbox](#sandbox). La guía completa está en la [referencia de la API › Merchants](https://raya.cash/api/payments/merchants).

Si tu cuenta todavía no tiene los merchants habilitados, `client.payments.merchants` y el parámetro `merchant` de `payments.create` dan `PermissionDeniedError` con `code === "API_NOT_ENABLED"`: escribinos a soporte@raya.cash.

El flujo:

1. **Creá el merchant** con su nombre (es para vos), su descriptor (lo que ve quien paga) y su CUIT o CUIL. Antes de crearlo verificamos el descriptor, así que puede tardar hasta 45 s (el timeout por defecto, 65 s, alcanza). Vuelve `201` con `status: "active"` y el descriptor como lo guardamos: en mayúsculas y sin tildes.

   ```js
   import { RayaClient } from "rayacash";

   const client = new RayaClient(process.env.RAYA_SECRET_KEY);

   const merchant = await client.payments.merchants.create(
     { name: "Panadería Ejemplo", descriptor: "Panadería Ejemplo", tax_id: "30715986423" },
     { idempotencyKey: empresa.altaIdempotencyKey }, // un UUID v4 guardado con el alta
   );
   console.log(merchant.id, merchant.descriptor); // "mch_…" "PANADERIA EJEMPLO"
   ```

2. **Cobrá en su nombre:** creá el pago con `merchant`. Su CVU sale a nombre del descriptor y el pago lo trae en `payment.merchant`.

   ```js
   const payment = await client.payments.create(
     { amount: 15000, description: "Pedido #1042", merchant: merchant.id },
     { idempotencyKey: order.paymentIdempotencyKey },
   );
   console.log(payment.bank_transfer.cvu, payment.merchant); // el CVU y "mch_…"
   ```

3. **Leé el merchant** cuando lo necesites:

   ```js
   const current = await client.payments.merchants.retrieve(merchant.id);
   console.log(current.status, current.deactivated_by); // "active" null
   ```

4. **Cambiá su nombre o su descriptor.** Un descriptor nuevo lo verificamos, como al crear: los pagos nuevos salen con él y los que ya creaste conservan su CVU.

   ```js
   const updated = await client.payments.merchants.update(merchant.id, {
     descriptor: "Panadería Ejemplo Centro",
   });
   console.log(updated.descriptor); // "PANADERIA EJEMPLO CENTRO"
   ```

5. **Desactivalo** para que no acepte pagos nuevos (los que ya creaste siguen andando) y **reactivalo** cuando quieras:

   ```js
   await client.payments.merchants.deactivate(merchant.id); // "inactive", deactivated_by "account"
   await client.payments.merchants.reactivate(merchant.id); // de nuevo "active"
   ```

6. **Listá** tus merchants, del más nuevo al más viejo:

   ```js
   const page = await client.payments.merchants.list({ status: "active", limit: 100 });
   for await (const item of page.autoPagingIter()) {
     console.log(item.id, item.descriptor);
   }
   ```

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.payments.merchants.create(params, options?)` | `POST /v1/payments/merchants` | `Merchant` |
| `client.payments.merchants.retrieve(merchantId, options?)` | `GET /v1/payments/merchants/:id` | `Merchant` |
| `client.payments.merchants.list(params?, options?)` | `GET /v1/payments/merchants` | `ListObject<Merchant>` |
| `client.payments.merchants.update(merchantId, params, options?)` | `POST /v1/payments/merchants/:id` | `Merchant` |
| `client.payments.merchants.deactivate(merchantId, options?)` | `POST /v1/payments/merchants/:id/deactivate` | `Merchant` |
| `client.payments.merchants.reactivate(merchantId, options?)` | `POST /v1/payments/merchants/:id/reactivate` | `Merchant` |

En el estilo global son `Merchant.create`, `retrieve`, `list`, `update`, `deactivate` y `reactivate`; en la instancia, `merchant.update(params)`, `merchant.deactivate()` y `merchant.reactivate()`, con el cliente del que vino.

| Estado | Qué quiere decir |
|---|---|
| `active` | Acepta pagos nuevos. `deactivated_by` es `null`. |
| `inactive` | No acepta pagos nuevos. `deactivated_by` dice quién lo desactivó: `account` (vos: lo podés reactivar) o `raya` (nosotros: no lo podés reactivar ni actualizar). |

- **El descriptor** tiene de 3 a 40 caracteres (letras, números, espacios y `. & -`), al menos una letra y ningún número de 6 cifras o más, y no puede incluir nombres reservados (como los de bancos o billeteras). Lo guardamos en mayúsculas y sin tildes: las letras con tilde o diéresis y la ñ quedan sin la marca (`"Peñón Ejemplo"` queda `"PENON EJEMPLO"`), y cualquier otro carácter fuera de la lista (como `,`, `’` o `°`) da error. Si no cumple, `create` y `update` dan `InvalidRequestError` con `code === "PARAMETER_INVALID"` y `error.param` en `descriptor`; si no lo aceptamos, `UnprocessableEntityError` con `code === "DESCRIPTOR_REJECTED"`: probá con otro. En los dos casos no se crea ni cambia nada.
- **`name`** es para vos (de 2 a 120 caracteres, en una línea) y **`tax_id`**, el CUIT o CUIL del merchant: 11 dígitos, sin guiones, como texto. No puede ser el de tu cuenta. Antes de mandar, el SDK solo chequea que `name`, `descriptor` y `tax_id` sean strings (si no, `TypeError`); lo demás lo valida la API, con el campo en `error.param`.
- **Si no pudimos verificar el descriptor,** el alta o el cambio da `APIError` con `code === "BANK_UNAVAILABLE"` y `error.retryAfter` en 120: no se creó ni cambió nada y el SDK no reintenta solo. Probá de nuevo en un rato.
- **Tope diario:** cada alta y cada descriptor nuevo que verificamos cuentan para un tope por día. Al llegar, `RateLimitError` con `error.data.limit` en `daily` y `error.retryAfter`. Como con cualquier 429, si `error.retryAfter` es de 60 s o menos el SDK espera y reintenta solo, con la misma `idempotencyKey`; si pasa de 60 s, lanza el `RateLimitError` enseguida, para que reprogrames el alta.
- **`merchant` en `payments.create`** es el `id`, como texto: el SDK rechaza el `Merchant` entero con un `TypeError`. Uno que no existe o no es tuyo da `NotFoundError` con `code === "MERCHANT_NOT_FOUND"` y `error.param` en `merchant`; uno `inactive`, `ConflictError` con `code === "MERCHANT_STATUS_CONFLICT"`. Si en ese momento no podemos darle al pago un CVU a nombre del merchant, sale con uno a nombre de tu nombre comercial: el pago se cobra igual y trae el `merchant` que mandaste.
- **`payment.merchant`** es el `id` del merchant o `null`, también en los webhooks `payment.*` (los merchants no tienen eventos propios). Un pago de antes de que existiera el campo no lo trae: leelo con `payment.merchant ?? null`.
- **Tiempos:** crear un merchant o cambiar su descriptor puede tardar hasta 45 s, y un pago con `merchant`, hasta 40 s si damos de alta un CVU a su nombre. El timeout por defecto (65 s) alcanza: no lo bajes de 60 000. La `idempotencyKey` es opcional pero recomendada en las cuatro escrituras (ver [Idempotencia](#idempotencia)).
- Un id que no existe o no es de tu cuenta da `NotFoundError` con `code === "MERCHANT_NOT_FOUND"`. Actualizar uno `inactive` da `ConflictError` con `code === "MERCHANT_STATUS_CONFLICT"`, con `error.data.status` y `error.data.deactivated_by`, y reactivarlo da lo mismo si lo desactivamos nosotros o si su descriptor ya no se puede usar. Desactivar uno `inactive` o reactivar uno `active` lo devuelve igual.
- **El CUIT o CUIL y el nombre de un merchant pueden ser datos personales** (los de una persona humana): no los escribas en logs (`console.log(merchant)` los muestra). Por eso la lista no filtra por `tax_id`: iría en la URL.

`client.payments.merchants` (con la clase `Merchant`) existe desde la 1.5.0. Hay un ejemplo completo en [`examples/cobrar-a-nombre-de-un-merchant.mjs`](examples/cobrar-a-nombre-de-un-merchant.mjs) y la guía entera en la [referencia de la API › Merchants](https://raya.cash/api/payments/merchants).

## Links de pago

Un **link de pago** es una página nuestra que compartís por WhatsApp, por email o en un botón de tu sitio: quien la abre elige qué lleva y cuántas unidades, completa los datos que le pidas y paga por transferencia, a un CVU exclusivo. No tenés que armar una página ni crear un pago por cada cliente: el mismo link lo pueden usar varias personas y no vence. Cada pago es un `Payment` común con el link en su `metadata`: te avisamos con los webhooks `payment.*` de siempre y lo reembolsás como a cualquier otro. Son los mismos links de [Negocios › Links de pago](https://raya.cash/dashboard/checkout), en el dashboard: los que creás con la API aparecen ahí, y los que creaste ahí los consultás, cambiás y eliminás con la API. Van con tu clave secreta y todavía no están disponibles en el [sandbox](#sandbox): con una clave de prueba (`raya_sk_test_…`) responden 403 `SANDBOX_NOT_SUPPORTED`. La guía completa está en la [referencia de la API › Links de pago](https://raya.cash/api/payment-links).

El flujo:

1. **Creá un producto** con su nombre y su precio. Se hace una sola vez: el mismo sirve para todos los links que quieras. Si es para un solo link, salteá este paso y mandá un ítem suelto, como en el paso 3.

   ```js
   import { RayaClient } from "rayacash";

   const client = new RayaClient(process.env.RAYA_SECRET_KEY);

   const product = await client.products.create(
     {
       name: "Remera negra",
       unit_price: 15000,
       description: "Algodón peinado, talle único.", // opcional
       image_url: "https://tienda.example.com/remera-negra.jpg", // opcional: un JPG o un PNG
     },
     { idempotencyKey: article.productIdempotencyKey }, // un UUID v4 guardado con lo que vendés
   );
   console.log(product.id, product.status); // "prod_…" "active"
   ```

2. **Creá el link** con el `id` del producto y **compartí su `checkout_url`**: es la misma para todos los que te paguen.

   ```js
   const link = await client.paymentLinks.create(
     { items: [{ product: product.id }] },
     { idempotencyKey: article.linkIdempotencyKey },
   );
   console.log(link.checkout_url); // https://checkout.raya.cash/…
   ```

3. **Un link por pedido:** si tu sistema arma un link para cada pedido, mandá un ítem suelto con el total, `max_quantity: 1` (una unidad) y `max_payments: 1` (se agota con el primer pago), y guardá el `id` del link con el pedido.

   ```js
   const orderLink = await client.paymentLinks.create(
     {
       items: [{ name: "Pedido 1042", unit_price: "48500.50", description: "3 remeras y envío" }],
       max_quantity: 1,
       max_payments: 1,
       collect: { email: true, phone: true, address: true }, // qué datos le pedimos a quien paga
       after_payment: { type: "redirect", url: "https://tienda.example.com/pedidos/1042" },
     },
     { idempotencyKey: order.linkIdempotencyKey }, // un UUID v4 guardado con el pedido
   );
   await order.savePaymentLink(orderLink.id); // con este id lo encontrás cuando llega su pago
   ```

   - **Te pueden pagar dos veces el mismo link,** también con `max_payments: 1`: por ejemplo, si alguien transfiere, cancela en la página y vuelve a pagar. Entregá cada pedido una sola vez: si llega otro `payment.succeeded` del mismo link con otro `id` de pago, reembolsá ese pago. Y `sold_out` no quiere decir pagado (también está en `true` mientras alguien está pagando): esperá `payment.succeeded` o mirá `paid_count`.
   - **La página del link es pública:** cualquiera que tenga la URL ve el nombre, la descripción y el precio, y los buscadores la pueden mostrar. No pongas datos personales de tu cliente.

4. **Enterate de cada pago** con el webhook `payment.succeeded` (ver [Webhooks](#webhooks)): el `id` del link viene en `metadata.payment_link`.

   ```js
   // En tu endpoint de webhooks, después de verificar la firma (ver Webhooks).
   if (event.type === "payment.succeeded") {
     const payment = event.data.object;
     const { payment_link: linkId, item, quantity } = payment.metadata;
     // linkId: qué link pagaron (sin él, el pago no es de un link). item y quantity: qué llevó.
     // Si el pedido ya tiene otro pago, no lo entregues: reembolsá este.
     if (linkId) await fulfillLinkPayment(linkId, payment.id, item, Number(quantity));
   }
   ```

5. **Eliminalo** cuando ya no lo uses: su página deja de aceptar pagos en el momento. No se borra nada: sus pagos quedan, los que estaban en curso se acreditan igual y lo **volvés a activar** cuando quieras, con la misma `checkout_url`.

   ```js
   const inactive = await client.paymentLinks.delete(link.id);
   console.log(inactive.status, inactive.deactivated_at); // "inactive" y cuándo lo eliminaste

   const active = await client.paymentLinks.update(link.id, { status: "active" });
   console.log(active.status, active.checkout_url); // "active" y la página de siempre
   ```

6. **Listá sus pagos,** del más nuevo al más viejo:

   ```js
   const payments = await client.paymentLinks.listPayments(link.id, { status: "succeeded" });
   for await (const payment of payments.autoPagingIter()) {
     console.log(payment.id, payment.amount_received, payment.metadata.quantity);
   }
   ```

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.products.create(params, options?)` | `POST /v1/products` | `Product` |
| `client.products.retrieve(productId, options?)` | `GET /v1/products/:id` | `Product` |
| `client.products.list(params?, options?)` | `GET /v1/products` | `ListObject<Product>` |
| `client.products.update(productId, params, options?)` | `POST /v1/products/:id` | `Product` |
| `client.paymentLinks.create(params, options?)` | `POST /v1/payment_links` | `PaymentLink` |
| `client.paymentLinks.retrieve(paymentLinkId, options?)` | `GET /v1/payment_links/:id` | `PaymentLink` |
| `client.paymentLinks.list(params?, options?)` | `GET /v1/payment_links` | `ListObject<PaymentLink>` |
| `client.paymentLinks.update(paymentLinkId, params, options?)` | `POST /v1/payment_links/:id` | `PaymentLink` |
| `client.paymentLinks.delete(paymentLinkId, options?)` | `DELETE /v1/payment_links/:id` | `PaymentLink` |
| `client.paymentLinks.listPayments(paymentLinkId, params?, options?)` | `GET /v1/payment_links/:id/payments` | `ListObject<Payment>` |

En el estilo global son `Product.create`, `retrieve`, `list` y `update`, y `PaymentLink.create`, `retrieve`, `list`, `update`, `delete` y `listPayments`; en la instancia, `product.update(params)`, `link.update(params)`, `link.delete()` y `link.listPayments(params?)`, con el cliente del que vino.

| Objeto | Estado | Qué quiere decir |
|---|---|---|
| `Product` | `active` | Lo podés poner en links nuevos. |
| `Product` | `archived` | Archivado: no va en links nuevos. Los que ya lo tienen siguen cobrando. |
| `PaymentLink` | `active` | Se puede pagar, salvo que esté `sold_out` o que tu negocio se quede sin nombre comercial aprobado. |
| `PaymentLink` | `inactive` | Eliminado: su página no acepta pagos nuevos. Lo podés volver a activar. |

- **Producto o ítem suelto:** en `items` va lo que se puede pagar, de 1 a 20. Cada uno es un producto tuyo (`{ product: "prod_…" }`), que reusás en los links que quieras y puede tener imagen, o un ítem suelto (`{ name, unit_price, description }`), que queda solo en ese link. Con varios, el link es un catálogo: en cada pago se elige uno, con su cantidad. Para cobrar varias cosas juntas, mandá un ítem suelto con el total. `unit_price` acepta lo mismo que el `amount` de `payments.create` (ver [Montos](#montos)).
- **Un producto cambia en todos sus links,** también en los que ya compartiste: el nombre, la descripción, el precio y la imagen. Lo que ya se pagó no cambia. Los productos no se borran: se archivan, con `client.products.update(product.id, { status: "archived" })`, y vuelven con `active`.
- **La imagen** (`image_url`: la URL `https://` pública de un JPG o un PNG de hasta 5 MB, que la responda sin redirecciones) la copiamos a nuestro CDN después de responder. Hasta que termina, `product.image_url` es `null` (o la anterior): consultá el producto un rato después. Si no la pudimos usar no te avisamos: el producto queda sin imagen (o con la anterior). Nunca es la URL que mandaste.
- **`title`** es cómo se llama el link en tu dashboard. Sin él, el nombre del ítem (con varios, «Remera negra y 2 más»). No pongas nada interno: puede verse en la vista previa al compartirlo.
- **`max_quantity`** es cuántas unidades se pueden llevar en un pago: de 1 a 10 (por defecto, 10).
- **`update` cambia solo lo que mandás.** Con `""` borrás la `description` o la `image_url` de un producto y le sacás el tope de pagos a un link (`max_payments: ""`); en `null` no cambian, porque no viajan. De `collect` cambian solo las claves que mandás, y `after_payment` se reemplaza entero. `items`, `promotion`, `recurring` y `open_amount` no se cambian: creá otro link.
- **`collect`** pide datos a quien paga: `email`, `dni` (y, con `dni_each`, el de cada persona), `phone` y `address`. Los ves en Negocios › Links de pago, en el dashboard: no llegan por la API ni por los webhooks.
- **`after_payment`** es lo que ve quien paga cuando se acredita el pago: un mensaje tuyo (`{ type: "message", message }`) o un botón para volver a tu sitio (`{ type: "redirect", url }`). Que alguien vuelva a tu sitio no confirma que pagó: entregá con `payment.succeeded`.
- **`max_payments`** es cuántas veces se puede pagar el link (sin él, no tiene tope). Cuando llega, `sold_out` es `true`: cuentan los pagos cobrados, también los que reembolsaste, y los que están en curso (si uno no se paga a tiempo, libera su lugar). En una suscripción, las cuotas no cuentan. Un link `sold_out` sigue `active`: si creás uno por pedido, eliminalo cuando el pedido se pague o se cancele.
- **Monto abierto:** con `open_amount: true`, un `title` y sin `items`, quien paga elige cuánto transferir. Ver [Monto abierto](#monto-abierto).
- **Promociones:** con `promotion: { buy: 3, pay: 2 }`, un 3x2, quien lleva 3 unidades del mismo ítem paga 2.
- **Suscripciones:** con `recurring: true`, a cada persona que paga le mandamos todos los meses un email para pagar la cuota (no es un débito automático). Cada cuota es otro `Payment`, con el mismo `metadata.payment_link`. Las suscripciones se ven y se dan de baja en el dashboard: siguen aunque elimines el link.
- **Los pagos de un link** son los `Payment` de siempre: los consultás con `payments.retrieve` y los reembolsás con `payment.refund()`. Su `metadata` la armamos nosotros: `payment_link`, `item` (el `id` del ítem que eligió, `lit_…`; no viene en uno de monto abierto) y `quantity`, que llega como número (en TypeScript, leelo con `Number(payment.metadata.quantity)`); su `external_reference` es `null`. Sin `status`, `listPayments` trae también los que esperan la transferencia (`pending`) y los que no se pagaron a tiempo o canceló quien iba a pagar (`expired`; si lo canceló y su transferencia llega igual antes de `expires_at`, pasa a `succeeded`). Los totales están en el link: `paid_count` y `paid_amount`, sin los reembolsados.
- **Para crear un link o volver a activarlo,** tu negocio necesita sus datos y su nombre comercial aprobado en [Configuración › Negocio](https://raya.cash/dashboard/settings/business). Si falta un dato, da `PermissionDeniedError` con `code === "MERCHANT_NOT_CONFIGURED"` (cuál, en `error.data.missing`); si solo falta el nombre comercial, o todavía lo estamos revisando, con `code === "BUSINESS_NAME_REQUIRED"`. No se creó nada: completalo y reintentá con la misma `idempotencyKey`. Los productos solo piden que tu cuenta tenga un negocio.
- **Errores:** un id que no existe o no es de tu cuenta da `NotFoundError` con `code === "PRODUCT_NOT_FOUND"` o `code === "PAYMENT_LINK_NOT_FOUND"`. Al crear un link, `error.param` dice en qué ítem está el producto que no encontramos (`items[0].product`), y uno archivado da `ConflictError` con `code === "PRODUCT_ARCHIVED"` y el ítem en `error.data.field`: volvé a activarlo o usá otro.
- **Topes:** hay un máximo de links activos, de productos (los archivados también cuentan) y de imágenes por día. Al llegar (también si volvés a activar un link o le cambiás la imagen a un producto), `UnprocessableEntityError` con `code === "LIMIT_EXCEEDED"`: `error.data.limit` dice cuál (`payment_links`, `products` o `product_images`) y `error.data.max`, cuánto es.
- **Antes de mandar,** el SDK solo chequea lo que nunca puede andar: un monto que no es un número (también en `items[0].unit_price`), un `id` que no es un string (en `product` va el `id`, no el `Product` entero) y un parámetro que la API no conoce. Los largos, los rangos y qué va con qué los valida la API: `InvalidRequestError`, con el campo en `error.param`.
- **La `idempotencyKey`** es opcional pero recomendada en `create` y `update` (ver [Idempotencia](#idempotencia)). `delete` no la acepta: eliminar un link `inactive` lo devuelve igual, así que el SDK lo reintenta sin riesgo.

`client.products` y `client.paymentLinks` (con las clases `Product` y `PaymentLink`) existen desde la 1.8.0. Hay un ejemplo completo en [`examples/links-de-pago.mjs`](examples/links-de-pago.mjs) y la guía entera en la [referencia de la API › Links de pago](https://raya.cash/api/payment-links).

## Cuentas dedicadas

Con una **cuenta dedicada** le das a cada cliente que te paga un CVU fijo: un CVU solo para esa cuenta, con su alias. Toda transferencia que llega a ese CVU (o a su alias) mientras la cuenta está `active` la aceptamos: se suma a tu saldo como un cobro, con el plazo de liquidación de tu cuenta, y te avisamos con el webhook `dedicated_account.transfer_received`. Si la creás con `amount`, acepta solo ese monto: una transferencia por otro monto la devolvemos a quien la hizo. No es un pago de `payments.create`, que tiene un CVU exclusivo hasta que se paga o vence: una cuenta dedicada recibe todas las transferencias que le hagan, hasta que la cerrás (o, si la creás de un solo uso, solo la primera que aceptamos). Tampoco es [Raya PSP](#raya-psp), donde cada cliente tiene un CVU a su nombre y su propio saldo: lo que llega a una cuenta dedicada se suma a tu saldo. Las cuentas dedicadas van con tu clave secreta y todavía no están disponibles en el [sandbox](#sandbox) (con una clave de prueba, `raya_sk_test_…`, responden 403 `SANDBOX_NOT_SUPPORTED`). La guía completa está en la [referencia de la API › Cuentas dedicadas](https://raya.cash/api/dedicated-accounts).

El flujo:

1. **Creá la cuenta** con lo que quieras que vuelva en ella (`description`, `external_reference` y `metadata`; los dos últimos, también en los eventos de sus transferencias) y, si querés, con `amount` (el único monto que acepta), con `single_use: true` (acepta una sola transferencia) o con el `alias` que prefieras. Todo es opcional. Vuelve `201` con `status: "active"`, el CVU en `cvu` y su alias. Puede tardar hasta 45 s (el timeout por defecto, 65 s, alcanza).

   ```js
   import { RayaClient } from "rayacash";

   const client = new RayaClient(process.env.RAYA_SECRET_KEY);

   const account = await client.dedicatedAccounts.create(
     {
       amount: 45000, // opcional: sin amount, la cuenta acepta cualquier monto
       description: "Cuenta del cliente 8812",
       external_reference: "cliente-8812", // tu id del cliente, nunca datos personales
       metadata: { cliente_id: "8812" },
     },
     { idempotencyKey: customer.accountIdempotencyKey }, // un UUID v4 guardado con tu cliente
   );
   console.log(account.cvu, account.alias); // dáselos a tu cliente: son solo suyos
   ```

2. **Esperá las transferencias.** Cada una que aceptamos te llega como `dedicated_account.transfer_received`, con la `DedicatedAccountTransfer` en `event.data.object`; cada una que devolvemos, como `dedicated_account.transfer_returned`, con el motivo en `return_reason`. Guardalas por su `id` (`dat_…`): el mismo evento puede llegar más de una vez.

   ```js
   if (event.type === "dedicated_account.transfer_received") {
     const transfer = event.data.object;
     // external_reference y metadata son los de la cuenta: con ellos sabés de qué cliente es.
     registerPayment(transfer.id, transfer.external_reference, transfer.amount);
   } else if (event.type === "dedicated_account.transfer_returned") {
     console.log(event.data.object.return_reason); // por ejemplo, "amount_mismatch": otro monto
   }
   ```

3. **Leé la cuenta** por su CVU cuando la necesites:

   ```js
   const current = await client.dedicatedAccounts.retrieve(account.cvu);
   console.log(current.status, current.amount); // "active" 45000
   ```

4. **Cerrala** cuando ya no la necesites. Es definitivo: las transferencias que lleguen después las devolvemos a quien las hizo. El CVU y su alias no se reusan, tampoco después de cerrarla, salvo que tu negocio tenga vencimiento: después de `expires_at` pueden pasar a otra cuenta tuya. Con vencimiento, una cuenta la identifican su `cvu` y su `created_at`; si ya venció, no la cierres por su CVU: cerrarías la que hoy lo tiene.

   ```js
   const closed = await client.dedicatedAccounts.close(account.cvu);
   console.log(closed.status, closed.closed_by); // "closed" "account"
   ```

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.dedicatedAccounts.create(params?, options?)` | `POST /v1/dedicated_accounts` | `DedicatedAccount` |
| `client.dedicatedAccounts.retrieve(cvu, options?)` | `GET /v1/dedicated_accounts/:cvu` | `DedicatedAccount` |
| `client.dedicatedAccounts.close(cvu, options?)` | `POST /v1/dedicated_accounts/:cvu/close` | `DedicatedAccount` |

En el estilo global son `DedicatedAccount.create`, `retrieve` y `close(cvu)`; en la instancia, `account.close()`, con el cliente del que vino.

| Estado | Qué quiere decir |
|---|---|
| `active` | Acepta transferencias (si tiene `amount`, solo por ese monto; si es de un solo uso, una sola). `closed_at` y `closed_by` son `null`. |
| `closed` | Cerrada: las transferencias que lleguen las devolvemos a quien las hizo. `closed_by` dice quién la cerró: `account` (vos), `raya` (nosotros), `single_use` (era de un solo uso y ya aceptamos su transferencia) o `expired` (venció: seguía `active` a su `expires_at` y la cerramos); es un string abierto: pueden sumarse valores. |

| Evento | Cuándo | `event.data.object` |
|---|---|---|
| `dedicated_account.created` | Creaste una cuenta dedicada: su CVU ya puede recibir transferencias. | `DedicatedAccount` (`active`) |
| `dedicated_account.transfer_received` | Llegó una transferencia al CVU de una cuenta dedicada y la aceptamos. | `DedicatedAccountTransfer` (`received`) |
| `dedicated_account.transfer_returned` | Devolvimos a quien la hizo una transferencia a una cuenta dedicada que no aceptamos: por ejemplo, por otro monto que el de la cuenta o porque la cuenta estaba cerrada. | `DedicatedAccountTransfer` (`returned`) |
| `dedicated_account.closed` | Se cerró una cuenta dedicada: las transferencias que lleguen a su CVU se devuelven a quien las hizo. | `DedicatedAccount` (`closed`) |

Por qué devolvimos una transferencia (`return_reason`, un string abierto: pueden sumarse valores):

| `return_reason` | Qué pasó |
|---|---|
| `amount_mismatch` | La cuenta tiene `amount` y llegó otro monto (más o menos). |
| `account_closed` | La cuenta estaba cerrada. |
| `account_unavailable` | Tu cuenta de Raya no podía recibir en ese momento. |
| `amount_not_supported` | Más de 99999999.99, o un importe que no pudimos leer (entonces `amount` es `null`). |

- **Con `amount`**, aceptamos solo transferencias por exactamente ese monto: una por otro monto (más o menos) la devolvemos a la cuenta de origen, normalmente en unos minutos, y te avisamos con `dedicated_account.transfer_returned`. A veces la revisamos antes de devolverla y puede demorar; si no se puede devolver, la resolvemos por soporte. **Sin `amount`** (o con `amount: null`), la cuenta acepta cualquier monto hasta 99999999.99 por transferencia; más que eso la devolvemos (`amount_not_supported`). `amount` acepta lo mismo que en `payments.create` (ver [Montos](#montos)).
- **De un solo uso:** con `single_use: true`, la cuenta acepta una sola transferencia. Con la primera que aceptamos (si tiene `amount`, la primera por exactamente ese monto) la cerramos sola, en ese mismo momento: queda `closed`, con `closed_by` en `single_use` y `closed_at` en cuándo la aceptamos, y te llegan `dedicated_account.transfer_received` y `dedicated_account.closed`, en cualquier orden. Las que no aceptamos (por otro monto o por más de 99999999.99) no la usan: las devolvemos y la cuenta sigue `active`. Si llegan dos a la vez, aceptamos una sola y devolvemos la otra; las que lleguen después de usada las devolvemos (`account_closed`), y desde la app o la web de Raya ya no se le puede transferir (se rechaza antes de salir). Podés cerrarla antes de que se use (`closed_by` en `account`), y cerrar una ya usada la devuelve como está. Sin `single_use` (o con `false` o `null`), la cuenta no se cierra sola: sigue aceptando las transferencias que cumplen sus reglas (como `amount`) hasta que se cierra.
- **El alias.** Si no pedís uno, lo generamos; si no pudimos registrarlo, `alias` es `null` y mostrás solo el CVU. Uno pedido tiene de 6 a 20 caracteres (letras sin tildes ni ñ, números, punto o guion) y empieza y termina con una letra o un número; lo guardamos en minúsculas. Si no cumple, `InvalidRequestError` con `code === "PARAMETER_INVALID"` y `error.param` en `alias`; si no está disponible, `UnprocessableEntityError` con `code === "ALIAS_UNAVAILABLE"`: probá con otro, también si te lo respondemos al reintentar. No se reusa, tampoco después de cerrar la cuenta, salvo que tu negocio tenga vencimiento: después de `expires_at` puede pasar, con su CVU, a otra cuenta tuya.
- **`holder_name`** es el titular que ve quien transfiere: tu nombre comercial cuando creaste la cuenta. No cambia después.
- **Si no pudimos darte el CVU,** `create` da `APIError` con `code === "BANK_UNAVAILABLE"` y `error.retryAfter` en 120: no se creó nada y el SDK no reintenta solo. Probá de nuevo en un rato, con la misma `idempotencyKey`.
- **Si no te llegó la respuesta** (`APIConnectionError`) o `create` dio `APIError` con `code === "INTERNAL_ERROR"`, la cuenta puede haberse creado: reintentá con la misma `idempotencyKey`, nunca con otra, y si se creó te la devolvemos (mientras tanto, puede dar `IdempotencyError` con `code === "IDEMPOTENCY_KEY_IN_USE"`: esperá y seguí con la misma).
- **Tope diario:** cada alta que intentás, también las que no se crearon, suma a un tope por día. Al llegar, `create` da `RateLimitError` con `error.data.limit` en `daily` y `error.retryAfter`. Creá de a una: varias a la vez pueden dar `APIError` con `code === "TEMPORARILY_UNAVAILABLE"` y `error.retryAfter` (si es de 60 s o menos, el SDK espera y reintenta solo, con la misma `idempotencyKey`).
- **Crear** necesita tu negocio configurado y con su nombre comercial aprobado: si no, `PermissionDeniedError` con `code === "MERCHANT_NOT_CONFIGURED"` o, si solo falta el nombre comercial, `code === "BUSINESS_NAME_REQUIRED"`. Si tu cuenta todavía no tiene las cuentas dedicadas habilitadas, `create`, `retrieve` y `close` dan `PermissionDeniedError` con `code === "API_NOT_ENABLED"`: escribinos a soporte@raya.cash. Un CVU que no es de una cuenta dedicada tuya da `NotFoundError` con `code === "DEDICATED_ACCOUNT_NOT_FOUND"`. Cerrar una cuenta ya cerrada la devuelve igual. También podemos cerrarla nosotros (`closed_by` en `raya`): te avisamos con `dedicated_account.closed`.
- **El CVU va como texto:** `retrieve` y `close` reciben el string de 22 dígitos (como número perdería los ceros de adelante). Antes de mandar, el SDK solo chequea eso, que `metadata` sea un objeto y que `amount` sea un monto; el formato del alias y del CVU, que `single_use` sea `true` o `false`, los largos y el rango del monto los valida la API.
- **No hay listado:** los webhooks son el registro de lo que aceptamos y devolvemos. Deduplicá cada transferencia por `event.data.object.id` (`dat_…`) y los demás eventos por `event.id`; si tu endpoint estuvo caído, reenviá los eventos desde Developers › Webhooks (hasta 30 días). Si alguien te dice que transfirió a una cuenta dedicada y no tenés su evento, escribinos a soporte@raya.cash con el CVU, la fecha y el monto. Los eventos los elegís en el grupo «Cuentas dedicadas» de Developers › Webhooks.
- **No son pagos ni transferencias:** lo que llega a una cuenta dedicada no aparece en `transfers.list` ni en los pagos, no emite `transfer.*` ni `payment.*` y no se puede reembolsar por la API.
- **Desde Raya** (la app o la web, con el saldo de una cuenta de Raya) también se puede pagar a una cuenta dedicada; si tiene `amount`, una transferencia por otro monto no se puede hacer (se rechaza antes de salir). Por la API no: `transfers.create`, los payouts de Raya Connect y las transferencias de Raya PSP a un CVU o alias de una cuenta dedicada dan `UnprocessableEntityError` con `code === "DESTINATION_NOT_SUPPORTED"`.

`client.dedicatedAccounts` (con las clases `DedicatedAccount` y `DedicatedAccountTransfer`) existe desde la 1.6.0. Hay un ejemplo completo en [`examples/cuentas-dedicadas.mjs`](examples/cuentas-dedicadas.mjs) y la guía entera en la [referencia de la API › Cuentas dedicadas](https://raya.cash/api/dedicated-accounts).

## Conciliación

Si alguien te dice que te transfirió y no te llegó el webhook, consultá esa transferencia por su **COELSA ID** con `client.reconciliations.create`: te decimos si ya la registramos, si la recibimos y el aviso está por llegar, si llegó y ningún pago la tomó (normalmente se la devolvemos a quien la hizo) o si no hay una transferencia a tu cuenta con ese COELSA ID. **Es solo una consulta: no acredita ni devuelve nada.** Va con tu clave secreta y todavía no está disponible en el [sandbox](#sandbox): con una clave de prueba (`raya_sk_test_…`) responde 403 `SANDBOX_NOT_SUPPORTED`. Como solo consulta, probala con la clave secreta de tu cuenta (`raya_sk_live_…`). La guía completa está en la [referencia de la API › Conciliación](https://raya.cash/api/reconciliations).

Sirve para las transferencias a tu CVU, al CVU de un pago tuyo (de la API, de un link de pago, de Raya.js o de Raya Connect a tu nombre) y a tus [cuentas dedicadas](#cuentas-dedicadas). No sirve para las transferencias a los CVUs de tus clientes de Raya PSP ni para los pagos que tu app de Raya Connect cobra para tus cuentas conectadas: esas responden `not_found`. La excepción es una transferencia a un cliente de Raya PSP que ya registramos: responde `listed`, con `destination` en `account` y `listed` en `null`.

El COELSA ID está en el comprobante de la transferencia; en algunos bancos figura como «Código de identificación». Tiene 22 letras y números (los espacios y las minúsculas no importan) y es el mismo identificador que el `reference` de una `Transfer` o de una `DedicatedAccountTransfer`.

```js
import { Payment, RayaClient } from "rayacash";

const client = new RayaClient(process.env.RAYA_SECRET_KEY);

const reconciliation = await client.reconciliations.create({
  coelsa_id: "M8R2T5W1Z4C7F0H3K6N9PQ", // el del comprobante que te mandaron
});
if (reconciliation.status === "listed" && reconciliation.listed instanceof Payment) {
  // Ya la registramos: entregá solo si el pago está "succeeded" ("failed" o "refunded" no suman).
  console.log(reconciliation.listed.id, reconciliation.listed.status);
} else if (reconciliation.status === "received") {
  // La recibimos y el aviso está por llegar: esperá el webhook antes de entregar.
  console.log(reconciliation.transfer?.amount, reconciliation.transfer?.created_at);
} else if (reconciliation.status === "not_found") {
  console.log("No hay una transferencia a tu cuenta con ese COELSA ID.");
}
```

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.reconciliations.create(params, options?)` | `POST /v1/reconciliations` | `Reconciliation` |

En el estilo global es `Reconciliation.create(params)`. Siempre vuelve `200` con una `Reconciliation`, también cuando no la encontramos: lo que pasó está en `status`.

| `status` | Qué quiere decir | Qué hacer |
|---|---|---|
| `listed` | Ya la registramos: está en tus movimientos, en el objeto de `listed`. Es el `Payment` (como el de `payments.retrieve`), la `Transfer` de un depósito (como la de `transfers.retrieve`) o la `DedicatedAccountTransfer` (como la de los webhooks de las cuentas dedicadas), cada uno en su clase. Puede ser `null` aunque esté registrada: lo que no tiene un objeto en esta API (por ejemplo, un pago de la integración anterior, o una transferencia a una cuenta dedicada que no aceptamos y todavía estamos devolviendo). | Mirá el `status` de ese objeto: entregá solo con un pago `succeeded`, una transferencia `completed` o una transferencia de cuenta dedicada `received` (un pago `failed` o `refunded`, o una transferencia `returned`, no suman a tu saldo). Si `listed` es `null`, no la des por cobrada: mirala en Transacciones, en el dashboard. |
| `received` | La recibimos, pero todavía no nos llegó el aviso de la red. En `transfer` están el monto, la fecha y quién la hizo. | Esperá el webhook (abajo): nunca entregues con `received`. |
| `returned` | Llegó, pero ningún pago la tomó y no suma a tu saldo. Normalmente se la devolvemos automáticamente a quien la hizo: `returned` dice en qué está. | No entregues nada. Con `returning` o `returned`, si quien te pagó todavía te debe, pedile que vuelva a pagar; con `review` o `closed`, escribinos a soporte@raya.cash con el comprobante. |
| `not_credited` | Es para tu cuenta, pero no figura como acreditada: por eso no llegó. | Si a quien la hizo le figura como hecha, que lo consulte con su banco o billetera. |
| `support` | Es para tu cuenta, pero no la podemos resolver automáticamente. | Escribinos a soporte@raya.cash con el comprobante y la revisamos. |
| `not_found` | No hay una transferencia a tu cuenta con ese COELSA ID. | Revisá que esté bien escrito. Si la hicieron hace unos minutos, probá de nuevo en un rato. |

- **Después de `received`,** el webhook depende de `destination`: `transfer.received` si llegó a tu CVU (`account`); `payment.succeeded` (o `payment.failed`, si transfirieron de menos) si llegó al CVU de un pago (`payment`); y `dedicated_account.transfer_received` (o `dedicated_account.transfer_returned`, si no la aceptamos) si llegó a una cuenta dedicada (`dedicated_account`). Si el pago ya no la toma (por ejemplo, porque venció), no hay evento: la consulta pasa a decir `returned`. Cuando llega el aviso, la consulta deja de dar `received`.
- **Una `received` de hace más de 24 h** (por `transfer.created_at`) llega como `support`: si el aviso se demoró tanto, escribinos a soporte@raya.cash con el comprobante.
- **`not_found` es siempre la misma respuesta:** no distinguimos una transferencia que no existe de una que no es para tu cuenta (tampoco las que hiciste vos).
- **`destination`** es `account`: tu CVU: un depósito en tu cuenta (o, ya registrada, una transferencia al CVU de un cliente tuyo de Raya PSP); `payment`: el CVU de un pago tuyo: de la API, de un link de pago, de Raya.js o de Raya Connect a tu nombre; o `dedicated_account`: una cuenta dedicada, con su CVU en `dedicated_account`. Es `null` solo en `not_found`. `status`, `destination` y los dos de `returned` son strings abiertos: pueden sumarse valores.
- **`transfer`** (en `received`, `returned`, `not_credited` y `support`) trae `amount` (en pesos, un `number`), `created_at` y `payer_name` (el titular de la cuenta de origen); cada uno es `null` si no lo pudimos leer.
- **`returned`** (solo en `returned`) dice en qué está la devolución. Su `status` es `returning`: se la estamos devolviendo; `returned`: se la devolvimos (`returned_at` dice cuándo); `review`: la estamos revisando antes de devolverla; o `closed`: no la devolvemos automáticamente: si tenés dudas, escribinos a soporte@raya.cash. Su `reason` dice por qué no la tomó el pago de ese CVU (`no_payment`, `expired_unpaid`, `canceled`, `paid`, `failed` o `refunded`) y es `null` si no lo sabemos o si no llegó al CVU de un pago.
- **Antes de mandar,** el SDK solo chequea que `coelsa_id` sea un string (si no, `TypeError`). El formato lo valida la API: uno que no tiene 22 letras y números (o el de una transferencia simulada en un sandbox, o uno que parece un CBU, un CVU o un número de operación) da `InvalidRequestError` con `code === "PARAMETER_INVALID"` y `error.param` en `coelsa_id`.
- **Si no pudimos consultarla,** da `APIError` con `code === "BANK_UNAVAILABLE"` o `code === "TEMPORARILY_UNAVAILABLE"`: probá de nuevo en un rato. Las consultas tienen un tope por minuto y por hora: al llegar, `RateLimitError` con `error.retryAfter`.
- **No lleva `Idempotency-Key`** ni acepta `idempotencyKey`: consultar de nuevo no cambia nada.

`client.reconciliations` (con la clase `Reconciliation`) existe desde la 1.7.0. Hay un ejemplo completo en [`examples/conciliar-una-transferencia.mjs`](examples/conciliar-una-transferencia.mjs) y la guía entera en la [referencia de la API › Conciliación](https://raya.cash/api/reconciliations).

## Identidad

Con **Identidad** verificás la identidad de tus clientes: la persona le saca una foto a su DNI, hace una prueba de vida y validamos sus datos y su cara contra el Registro Nacional de las Personas (RENAPER). Creás la verificación desde tu servidor, con tu clave secreta, y la persona la completa en nuestra página, desde su teléfono o su computadora: vos no manejás fotos ni datos biométricos. El resultado te llega por webhook. La guía completa está en la [referencia de la API › Identidad](https://raya.cash/api/identity).

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.identity.verifications.create(params, options?)` | `POST /v1/identity/verifications` | `IdentityVerification` |
| `client.identity.verifications.retrieve(verificationId, options?)` | `GET /v1/identity/verifications/:id` | `IdentityVerification` |
| `client.identity.verifications.list(params?, options?)` | `GET /v1/identity/verifications` | `ListObject<IdentityVerification>` |
| `client.identity.verifications.cancel(verificationId, options?)` | `POST /v1/identity/verifications/:id/cancel` | `IdentityVerification` |
| `client.identity.verifications.files(verificationId, options?)` | `GET /v1/identity/verifications/:id/files` | `IdentityVerificationFiles` |

En el estilo global son `IdentityVerification.create`, `retrieve`, `list`, `cancel` y `files`, más `verification.cancel()` en la instancia, que usa el cliente del que vino.

Hay dos tipos:

- **`document`** es la completa: DNI (frente y dorso), prueba de vida y validación de los datos y de la cara contra el registro.
- **`biometric`** es solo una prueba de vida, comparada con la de una `document` anterior de la misma persona: en `reference` va el `id` de una verificación `document` de tu cuenta ya `verified`, con `checks.registry.face_match` en `hit`. Sirve para volver a confirmar a alguien antes de una operación sensible: no pide el documento y se resuelve en el momento.

El flujo:

1. **Creá la verificación** y mandale a la persona su `url`, o abrila adentro de tu sitio con [Identity.js](#en-el-navegador-identityjs).

   ```js
   import { RayaClient } from "rayacash";

   const client = new RayaClient(process.env.RAYA_SECRET_KEY);

   const verification = await client.identity.verifications.create(
     {
       type: "document",
       external_reference: "cliente-8812", // tu id del cliente, nunca datos personales
       return_url: "https://tienda.example.com/cuenta",
       expires_in: 86400, // un día (por defecto, 7)
       metadata: { plan: "pro" },
     },
     { idempotencyKey: customer.verificationKey }, // un UUID v4 guardado con tu cliente
   );
   console.log(verification.url); // mandale este link a la persona
   ```

2. **Esperá el webhook.** Cuando la verificación llega a un estado final, te avisamos con `identity.verification.verified`, `identity.verification.declined`, `identity.verification.expired` o `identity.verification.canceled` (ver [Webhooks](#webhooks)). En los eventos, `person` viene siempre en `null`.

3. **Leé el resultado** desde tu servidor. Los datos de la persona (`person`) vienen solo acá y solo si está `verified`:

   ```js
   const result = await client.identity.verifications.retrieve(verification.id);
   if (result.status === "verified") {
     await savePerson(customer.id, result.person); // nombre, DNI, CUIL, nacimiento y domicilio
   } else if (result.status === "declined") {
     console.log(result.decline_reason?.code); // decidí con code, no con message
   }
   ```

4. **Las imágenes**, si te hacen falta: el frente y el dorso del DNI y la selfie, cada una con una URL firmada que vence a los 5 minutos. Bajalas enseguida, con tu propio `fetch`, y no guardes las URLs. Las que esa verificación no tiene (`front` y `back` en una `biometric`) vienen en `null`.

   ```js
   const files = await client.identity.verifications.files(verification.id);
   if (files.selfie) {
     const image = await fetch(files.selfie.url);
     await saveImage(verification.id, await image.arrayBuffer());
   }
   ```

5. **Cancelá** la que ya no hace falta, mientras la persona no la terminó (`pending` o `in_progress`): su link deja de andar y no se cobra. Y **listá** las tuyas, de la más nueva a la más vieja (las de la API y las del dashboard):

   ```js
   await client.identity.verifications.cancel(verification.id);

   const page = await client.identity.verifications.list({
     status: "verified", // pending, in_progress, processing, verified, declined, expired o canceled
     type: "document", // o "biometric"
     external_reference: "cliente-8812", // coincidencia exacta
     created_gte: new Date("2026-11-01T00:00:00-03:00"),
     limit: 100,
   });
   for await (const item of page.autoPagingIter()) {
     console.log(item.id, item.status);
   }
   ```

| Estado | Qué quiere decir |
|---|---|
| `pending` | Nadie empezó todavía. |
| `in_progress` | La persona tocó «Empezar» y la está haciendo. |
| `processing` | Terminó la captura y estamos validando contra el registro (dura segundos). |
| `verified` | Aprobada: es la única que da por buena la identidad. |
| `declined` | Rechazada: mirá `decline_reason.code`. |
| `expired` | Pasó `expires_at` sin que la persona la terminara. |
| `canceled` | La cancelaste antes de que la persona la terminara. |

| Evento | Cuándo |
|---|---|
| `identity.verification.verified` | La persona completó la verificación y validamos su identidad. |
| `identity.verification.declined` | No pudimos validar la identidad de la persona. |
| `identity.verification.expired` | El link venció antes de que la persona completara la verificación. |
| `identity.verification.canceled` | Cancelaste la verificación antes de que la persona la completara. |

- `checks` trae cada control (`document`, `liveness`, `face_match` y `registry`) con su `status`: `passed`, `failed`, `pending`, `unavailable` o `not_applicable`. Los motivos de `decline_reason.code` son `face_mismatch`, `registry_not_found`, `registry_data_mismatch`, `registry_unavailable` y `attempts_exhausted`.
- Se cobra solo cada verificación que termina `verified`: `amount` es lo que se cobra, fijo desde que pasa a `verified` (`null` en cualquier otro estado). Las tarifas de tu cuenta están en Identidad › Tarifas.
- `expires_in` va en segundos, entre 3600 (1 hora) y 2592000 (30 días). Por defecto, 7 días.
- La `idempotencyKey` es opcional en `create` y en `cancel` (ver [Idempotencia](#idempotencia)): si no la pasás, el SDK genera una por llamada.
- Cancelar una que ya está `canceled` la devuelve igual. Si la persona ya terminó la captura, da `ConflictError` con `code === "VERIFICATION_NOT_CANCELABLE"` y el estado en `error.data.status`.
- Un id que no existe o no es de tu cuenta da `NotFoundError` con `code === "VERIFICATION_NOT_FOUND"`. Si tu cuenta todavía no tiene Identidad activada (no la pediste, la estamos revisando o no la aprobamos), `create` da `PermissionDeniedError` con `code === "IDENTITY_NOT_ACTIVATED"`.
- Cada cuenta tiene un tope de verificaciones abiertas y otro de creaciones por día. Al llegar, `create` da `RateLimitError` con `retryAfter` en 3600 y `error.data.limit` en `open` o `daily`: el SDK no se queda esperando.
- **`person` y las imágenes son datos personales** de quien se verifica: usalos solo para lo que esa persona aceptó, guardá lo mínimo y no los escribas en logs (`console.log(verification)` los muestra). Tampoco pongas datos personales en `external_reference` ni en `return_url`: viajan en URLs.

### En el navegador: Identity.js

Para que la persona haga la verificación sin salir de tu sitio, tu página la abre con **Identity.js**. No usa ninguna clave: solo el `id` de una verificación que creó tu servidor. Este SDK y tu clave secreta van solo en tu servidor. Identity.js se carga de dos formas, con el mismo código: el paquete `rayacash-identity` de npm, si tu sitio usa un bundler, o un `<script>` desde el CDN de Raya.

```bash
npm install rayacash-identity
```

En tu servidor, creá la verificación y devolvele el `id` a tu página:

```js
app.post("/verificaciones", async (request, response) => {
  const verification = await client.identity.verifications.create({
    type: "document",
    external_reference: String(request.user.id), // va como texto
  });
  response.json({ id: verification.id });
});
```

En tu página, abrila cuando la persona toca tu botón (`<button id="verificar" type="button">Verificar mi identidad</button>`):

```js
import { RayaIdentity } from "rayacash-identity";

const identity = RayaIdentity();
document.querySelector("#verificar").addEventListener("click", async () => {
  const response = await fetch("/verificaciones", { method: "POST" });
  const { id } = await response.json();
  const result = await identity.open(id);
  if (result.status === "completed") {
    // mostrale que ya terminó: el resultado que cuenta te llega por webhook
  }
});
```

- Lo que ves en el navegador es solo para la pantalla: antes de dar por verificada a la persona, esperá el webhook `identity.verification.verified` o consultá `client.identity.verifications.retrieve(id)` en tu servidor. Un `result.status` en `closed` no quiere decir que no se verificó: pudo haber seguido en otra pestaña.
- Sin bundler, con un `<script>` desde el CDN de Raya: `<script src="https://cdn.raya.cash/identity/v1/identity.js"></script>` deja `RayaIdentity` en `window`. Después va el mismo código, sin el `import`, en un `<script>` tuyo y después del botón. `v1` es siempre la última 1.x; para fijar una versión, `https://cdn.raya.cash/identity/v1.0.0/identity.js` con el `integrity` que publica el CHANGELOG de `rayacash-identity` y `crossorigin="anonymous"`. Nunca lo cargues desde un CDN de terceros.
- Si tu sitio manda una Content-Security-Policy, sumá `frame-src https://raya.cash` (y, si mandás `Permissions-Policy`, `camera=(self "https://raya.cash")`). Con el `<script>`, sumá también `https://cdn.raya.cash` a `script-src`, y el código de tu página va en un archivo tuyo (lo cubre `'self'`) o con tu nonce: un `<script>` inline sin nonce no corre. Con npm, `script-src` no cambia. Tu página tiene que estar en `https://`.
- Sin Identity.js también funciona: mandá a la persona a `verification.url` y usá `return_url` para que vuelva.

`client.identity`, `IdentityVerification` e `IdentityVerificationFiles` existen desde la 1.2.0. Hay un ejemplo completo en [`examples/verificar-una-identidad.mjs`](examples/verificar-una-identidad.mjs).

## Raya PSP

Con **Raya PSP** creás cuentas con CVU y alias a nombre de los clientes de tu empresa: cada cliente (`PspCustomer`) recibe transferencias de cualquier banco o billetera en su CVU, y vos ves su saldo y transferís en su nombre, desde tu servidor y con tu clave secreta. Es solo para cuentas de empresa con Raya PSP activado: lo pedís desde [Raya PSP](https://raya.cash/dashboard/psp/customers), en el dashboard de tu cuenta de empresa (nos contás para qué lo vas a usar y revisamos tu solicitud). Hasta que lo aprobemos, crear clientes, cambiar su estado y transferir en su nombre dan `PermissionDeniedError` con `code === "PSP_NOT_ACTIVATED"`; si no lo aprobamos, escribinos a soporte@raya.cash. Raya PSP todavía no está disponible en el [sandbox](#sandbox): con una clave de prueba (`raya_sk_test_…`) responde 403 `SANDBOX_NOT_SUPPORTED`.

El flujo:

1. **Creá el cliente.** Si se verificó con [Identidad](#identidad), alcanza con el `id` de su verificación: su CUIL, su nombre y apellido y su sexo los tomamos de ahí. En general vuelve `201` con `status: "active"`: ya tiene CVU y alias. Sin Identidad mandás sus datos y las fotos de su DNI, y para una persona jurídica, su CUIT y su razón social (ver [abajo](#qué-mandar-para-crear-un-cliente)).

   ```js
   import { RayaClient } from "rayacash";

   const client = new RayaClient(process.env.RAYA_SECRET_KEY);

   const customer = await client.psp.customers.create(
     {
       identity_verification: verification.id, // su verificación de Identidad, ya verified
       external_reference: "cliente-8812", // tu id del cliente, nunca datos personales
       metadata: { plan: "pro" },
     },
     { idempotencyKey: user.pspCustomerKey }, // un UUID v4 guardado con tu cliente
   );
   console.log(customer.status, customer.cvu?.account, customer.cvu?.alias);
   ```

2. **Esperá el webhook** si no volvió `active`. Con `202` (`status` en `verifying` o `pending`) seguimos en segundo plano y te avisamos con `psp.customer.activated`, `psp.customer.failed` o `psp.customer.rejected` (ver [Webhooks](#webhooks)).

3. **Leé el cliente** cuando lo necesites: su estado, su CVU y su saldo.

   ```js
   const current = await client.psp.customers.retrieve(customer.id);
   if (current.status === "active") {
     console.log(current.cvu?.account, current.balance);
   } else if (current.status === "rejected" || current.status === "failed") {
     console.log(current.decline_reason?.code); // decidí con code, no con message
   }
   ```

4. **Transferí en su nombre** a un CBU, CVU o alias. La `idempotencyKey` es obligatoria: guardala con la transferencia antes de llamar y reusala en cada reintento.

   ```js
   import { randomUUID } from "node:crypto";

   const key = randomUUID();
   await operacion.saveIdempotencyKey(key); // primero guardala

   const transfer = await client.psp.transfers.create(
     { customer: customer.id, amount: "18350.50", destination: "0000123380736153041182" },
     { idempotencyKey: key },
   );
   console.log(transfer.status, transfer.counterparty.name); // "pending" (otro banco) o "completed" (Raya)
   ```

5. **Lo que recibe** tu cliente en su CVU te llega como `psp.transfer.received`, con la `PspTransfer` en `event.data.object`. Y cuando una que enviaste en su nombre se acredita o falla, como `psp.transfer.sent` o `psp.transfer.failed`.

6. **Bloquealo** si hace falta: sigue recibiendo transferencias, pero no podés transferir en su nombre. Y **listá** tus clientes y sus transferencias, de los más nuevos a los más viejos:

   ```js
   await client.psp.customers.block(customer.id); // también unblock, close (da de baja el CVU) y recreate

   const page = await client.psp.customers.list({
     status: "active", // verifying, pending, active, blocked, closed, failed o rejected
     created_gte: new Date("2026-11-01T00:00:00-03:00"),
     limit: 100,
   });
   for await (const item of page.autoPagingIter()) {
     console.log(item.id, item.status, item.balance);
   }

   const movements = await client.psp.transfers.list({ customer: customer.id, direction: "inbound" });
   for await (const movement of movements.autoPagingIter()) {
     console.log(movement.id, movement.amount, movement.counterparty.name);
   }
   ```

**Tu saldo es el que manda.** La plata de tus clientes está en tu cuenta: lo que reciben se acredita en tu saldo y cada cliente lleva además el suyo (`balance`), que sube con lo que recibe y baja con lo que transferís en su nombre. Para transferir en nombre de un cliente tienen que alcanzar los dos: primero tu saldo disponible (si no, `UnprocessableEntityError` con `code === "INSUFFICIENT_BALANCE"`) y después el del cliente (`code === "CUSTOMER_INSUFFICIENT_BALANCE"`). El saldo de un cliente nunca queda negativo y no podés usar el de un cliente para transferir en nombre de otro. `client.psp.customers.retrieveBalance(customer.id)` te dice cuánto podés transferir ahora en su nombre (`transferable`), y `client.psp.balance.retrieve()`, tu saldo disponible (`available`) y la suma de los saldos de tus clientes (`customers_balance`). `transferable` no tiene en cuenta el límite mensual del cliente: una transferencia a una cuenta fuera de Raya que lo supera responde `UnprocessableEntityError` con `code === "LIMIT_EXCEEDED"`, sin descontar nada (si subís su límite desde el panel, podés reintentar con la misma `idempotencyKey`).

Cada acreditación en el CVU de un cliente y cada transferencia en su nombre tienen una comisión que se descuenta de tu saldo: es el `fee` de la `PspTransfer`. El saldo del cliente se mueve por el monto entero (`amount`) y entre dos clientes de tu cuenta no hay comisión. Los movimientos de tus clientes no aparecen en `client.transfers.list()` ni emiten `transfer.*`.

### Qué mandar para crear un cliente

`client.psp.customers.create` recibe una de tres formas, según cómo validaste la identidad de tu cliente. Las tres aceptan además `external_reference` y `metadata`.

| Tu cliente | Qué mandás | Qué hacemos |
|---|---|---|
| Una persona humana que se verificó con [Identidad](#identidad) | Solo `identity_verification` | Tomamos de la verificación su CUIL (`tax_id`), su nombre y apellido (`name`), su sexo y su nacionalidad, con `person_type: "F"`, y creamos su CVU: en general, `201` con `status: "active"`. |
| Una persona humana sin Identidad (hiciste tu propio KYC o usaste otro proveedor) | `tax_id`, `name`, `person_type: "F"`, `document_front_url`, `document_back_url` y `selfie_url` | Leemos su DNI, lo validamos contra el Registro Nacional de las Personas (RENAPER) y comparamos la cara: `202` con `status: "verifying"`. |
| Una persona jurídica | `tax_id`, `name` (su razón social) y `person_type: "J"`, sin fotos | La validamos contra el Registro Nacional de Sociedades y la revisamos: `202` con `status: "verifying"`. |

- **Con [Identidad](#identidad):** verificala antes con `client.identity.verifications.create({ type: "document" })` y mandá solo su `id` en `identity_verification`: una verificación `document` de tu cuenta en estado `verified`, que no hayas usado para otro cliente (si ya la usaste, `ConflictError` con `code === "CUSTOMER_ALREADY_EXISTS"` y ese cliente en `error.data.customer`). No mandes `tax_id`, `name`, `person_type` ni fotos: los tomamos de la verificación, y si vienen, da `InvalidRequestError` con `code === "PARAMETER_INVALID"` y el campo en `error.param`. Una verificación sin un CUIL válido (por ejemplo, con sexo X y sin CUIL en el RENAPER) o de la persona titular de tu cuenta también da `PARAMETER_INVALID`, con `error.param` en `identity_verification`; en el primer caso, creá el cliente con sus datos y las fotos.
- **Con las fotos:** mandá `tax_id` (su CUIL), `name` (su nombre y apellido), `person_type: "F"` y las URLs `https://` públicas del frente y del dorso del DNI y de una selfie (`document_front_url`, `document_back_url` y `selfie_url`): imágenes derechas, JPEG o PNG de hasta 5 MB. Las bajamos, leemos el DNI (el sexo sale del frente), lo validamos contra el RENAPER y comparamos la cara. Te avisamos con `psp.customer.activated` o `psp.customer.rejected`, con el motivo en `decline_reason.code` (por ejemplo, `document_mismatch` si el DNI no es el de `tax_id` y `name_mismatch` si el nombre no coincide).
- **Una persona jurídica** no lleva fotos: validamos su CUIT y su razón social contra el Registro Nacional de Sociedades. Si no figura, da `UnprocessableEntityError` con `code === "TAX_ID_NOT_REGISTERED"`, y si la razón social no coincide, `code === "CUSTOMER_DATA_MISMATCH"` con `error.data.field` en `name`.

En TypeScript, `PspCustomerCreateParams` es la unión de las tres formas (`PspCustomerCreateWithVerificationParams`, `PspCustomerCreateWithPhotosParams` y `PspCustomerCreateCompanyParams`): una mezcla, como `identity_verification` con `tax_id`, no compila. Antes de mandar, el SDK solo chequea que `identity_verification` sea un string si viene y, sin ella, que `tax_id` y `name` lo sean (si no, `TypeError`); lo demás lo responde la API. El status HTTP (`201` o `202`) está en `customer.lastResponse.httpStatus`, pero decidí con `customer.status`.

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.psp.customers.create(params, options?)` | `POST /v1/psp/customers` | `PspCustomer` |
| `client.psp.customers.retrieve(customerId, options?)` | `GET /v1/psp/customers/:id` | `PspCustomer` |
| `client.psp.customers.list(params?, options?)` | `GET /v1/psp/customers` | `ListObject<PspCustomer>` |
| `client.psp.customers.retrieveBalance(customerId, options?)` | `GET /v1/psp/customers/:id/balance` | `PspCustomerBalance` |
| `client.psp.customers.block(customerId, options?)` | `POST /v1/psp/customers/:id/block` | `PspCustomer` |
| `client.psp.customers.unblock(customerId, options?)` | `POST /v1/psp/customers/:id/unblock` | `PspCustomer` |
| `client.psp.customers.close(customerId, options?)` | `POST /v1/psp/customers/:id/close` | `PspCustomer` |
| `client.psp.customers.recreate(customerId, options?)` | `POST /v1/psp/customers/:id/recreate` | `PspCustomer` |
| `client.psp.transfers.create(params, { idempotencyKey })` | `POST /v1/psp/transfers` | `PspTransfer` |
| `client.psp.transfers.retrieve(transferId, options?)` | `GET /v1/psp/transfers/:id` | `PspTransfer` |
| `client.psp.transfers.list(params?, options?)` | `GET /v1/psp/transfers` | `ListObject<PspTransfer>` |
| `client.psp.balance.retrieve(options?)` | `GET /v1/psp/balance` | `PspBalance` |

En el estilo global son `PspCustomer.create`, `retrieve`, `list`, `retrieveBalance`, `block`, `unblock`, `close` y `recreate`, `PspTransfer.create`, `retrieve` y `list`, y `PspBalance.retrieve`, más `customer.block()`, `customer.unblock()`, `customer.close()` y `customer.recreate()` en la instancia, que usan el cliente del que vino.

| Estado | Qué quiere decir |
|---|---|
| `verifying` | Validamos su identidad o lo estamos revisando. |
| `pending` | Estamos creando su CVU o asignándole el alias (`cvu.alias` puede venir en `null`). |
| `active` | Su CVU y su alias están activos: recibe transferencias y podés transferir en su nombre. |
| `blocked` | Bloqueado: sigue recibiendo, pero no podés transferir en su nombre. `blocked_by` es `account` si lo bloqueaste vos y `raya` si lo bloqueamos nosotros. |
| `closed` | Su CVU está dado de baja: conserva su saldo y su historial, y lo podés recrear. |
| `failed` | No pudimos crear su CVU: lo podés recrear. |
| `rejected` | No pudimos validarlo o aprobarlo (mirá `decline_reason.code`). Es final: con el mismo CUIL o CUIT podés crear un cliente nuevo. |

| Evento | Cuándo |
|---|---|
| `psp.customer.activated` | El cliente ya tiene su CVU activo y puede recibir transferencias. |
| `psp.customer.updated` | Le asignamos el alias al CVU del cliente después de activarlo. |
| `psp.customer.failed` | No pudimos crear el CVU del cliente. Podés volver a intentarlo con recrear. |
| `psp.customer.rejected` | No pudimos validar o aprobar al cliente. |
| `psp.customer.blocked` | El cliente quedó bloqueado o cambió quién lo bloqueó: sigue recibiendo transferencias, pero no puede enviar. |
| `psp.customer.unblocked` | Se levantaron los bloqueos del cliente. |
| `psp.customer.closed` | Se dio de baja el CVU del cliente: su saldo y su historial se conservan. |
| `psp.transfer.received` | Entró una transferencia al CVU de un cliente. |
| `psp.transfer.sent` | Se completó una transferencia que enviaste en nombre de un cliente. |
| `psp.transfer.failed` | Una transferencia que enviaste en nombre de un cliente no se pudo completar o el banco la revirtió. |
| `psp.document_request.created` | Raya te pidió documentación sobre un cliente: subila desde Negocios › Raya PSP. |
| `psp.document_request.closed` | Raya cerró un pedido de documentación sobre un cliente. |

- **Las acciones** van sin body. `block` se puede desde `pending`, `active`, `closed` o `failed`, aunque tu cuenta todavía no tenga Raya PSP aprobado; un bloqueo de Raya solo lo levantamos nosotros (`unblock` da `ConflictError` con `code === "CUSTOMER_STATUS_CONFLICT"` y `error.data.blocked_by` en `raya`, sin el motivo). `close` da de baja el CVU de un cliente `active` (o bloqueado por vos, y el bloqueo se levanta): su saldo sigue en tu cuenta. `recreate` le da un CVU nuevo a un cliente `closed` o `failed` sin bloqueos, con el mismo `id`, saldo e historial: vuelve `200` (`active` o `failed`) o `202` (`pending`).
- Repetir una acción que ya está hecha (bloquear uno bloqueado por vos, dar de baja uno `closed`) devuelve el cliente igual. En un estado que no la permite, `ConflictError` con `code === "CUSTOMER_STATUS_CONFLICT"`, el estado en `error.data.status` y quién lo bloqueó en `error.data.blocked_by`. Transferir en nombre de un cliente que no está `active` da el mismo error.
- La `idempotencyKey` es opcional en `customers.create` y en las cuatro acciones (si no la pasás, el SDK genera una por llamada) y obligatoria en `transfers.create` (ver [Idempotencia](#idempotencia)).
- Un cliente con un CUIL o CUIT que ya tenés, o con una verificación de Identidad que ya usaste para otro, da `ConflictError` con `code === "CUSTOMER_ALREADY_EXISTS"` y el `id` de ese cliente en `error.data.customer`. Un id que no existe o no es de tu cuenta da `NotFoundError` con `code === "CUSTOMER_NOT_FOUND"` (en `transfers.create`, con `error.param` en `customer`) o `TRANSFER_NOT_FOUND`.
- Los `psp.*` los elegís en Developers › Webhooks, en el grupo «Raya PSP», que aparece cuando tu cuenta tiene Raya PSP aprobado. Un cliente bloqueado sigue recibiendo, y `psp.transfer.received` puede llegar antes que `psp.customer.activated`.
- **Pedidos de documentación.** A veces nuestro equipo de cumplimiento necesita documentación sobre un cliente: te avisamos con `psp.document_request.created` (con un `PspDocumentRequest` en `event.data.object`) y un email, y la subís desde [Raya PSP](https://raya.cash/dashboard/psp/customers), en el detalle del cliente. Cuando cerramos el pedido, te avisamos con `psp.document_request.closed`.
- **El CUIL, el nombre y las fotos del DNI son datos personales** de tus clientes (también el `tax_id` y el `name` que te devolvemos): mandalos solo con su consentimiento y no los escribas en logs. Si mandás fotos, que sus URLs venzan pronto. Tampoco pongas datos personales en `external_reference` (y la lista de clientes no filtra por `tax_id`: iría en la URL).

`client.psp`, `PspCustomer`, `PspCustomerBalance`, `PspTransfer`, `PspBalance` y `PspDocumentRequest` existen desde la 1.3.0. Hay un ejemplo completo en [`examples/operar-clientes-psp.mjs`](examples/operar-clientes-psp.mjs) y la guía entera, con los saldos y las comisiones, en la [referencia de la API › Raya PSP](https://raya.cash/api/psp).

## Facturador

Con el **Facturador** emitís facturas electrónicas de ARCA desde tu sistema: mandás el DNI de tu cliente y el total, y nosotros le pedimos a ARCA la autorización (el CAE) con tu punto de venta y tu certificado. Cada factura sale a nombre de un consumidor final identificado con su DNI: una Factura B si sos Responsable Inscripto (con el IVA incluido en el total) o una Factura C si sos Monotributista. La creás desde tu servidor, con tu clave secreta, y la emitimos en segundo plano: el resultado te llega por webhook. El Facturador funciona solo en tu cuenta real: no está disponible en el [sandbox](#sandbox) (con una clave de prueba, `raya_sk_test_…`, responde 403 `SANDBOX_NOT_SUPPORTED`). La guía completa está en la [referencia de la API › Facturador](https://raya.cash/api/invoices).

El flujo:

1. **Configurá el Facturador** en [Negocios › Facturador](https://raya.cash/dashboard/invoicing), en el dashboard (si no aparece en el menú, tu cuenta todavía no lo tiene): el punto de venta, el certificado y la clave privada de ARCA, tu condición frente al IVA y el concepto (productos, servicios o los dos). El certificado tiene que ser del CUIT o CUIL de tu cuenta, y conviene un punto de venta que uses solo para Raya. Chequeamos la conexión con ARCA en unos segundos; hasta que quede listo, crear una factura da `PermissionDeniedError` con `code === "FACTURADOR_NOT_READY"` y el motivo en `error.data.reason`.

2. **Creá la factura** con el DNI de tu cliente (como texto) y el total. La `idempotencyKey` es obligatoria: guardala con la factura antes de llamar y reusala en cada reintento. Vuelve `202` con `status: "pending"`: la estamos emitiendo.

   ```js
   import { randomUUID } from "node:crypto";
   import { RayaClient } from "rayacash";

   const client = new RayaClient(process.env.RAYA_SECRET_KEY);

   const key = randomUUID();
   await venta.saveIdempotencyKey(key); // primero guardala

   const invoice = await client.invoices.create(
     { dni: "12345678", amount: 15000, metadata: { pedido_id: "1042" } },
     { idempotencyKey: key },
   );
   console.log(invoice.id, invoice.status); // "inv_…" "pending"
   ```

3. **Esperá el webhook.** Cuando ARCA la autoriza, te avisamos con `invoice.issued`; si la rechaza, con `invoice.rejected`, y si no pudimos emitirla, con `invoice.failed` (ver [Webhooks](#webhooks)).

4. **Leé la factura** cuando la necesites: su número, su CAE y hasta cuándo vale.

   ```js
   const current = await client.invoices.retrieve(invoice.id);
   if (current.status === "issued") {
     console.log(current.point_of_sale, current.number, current.cae, current.cae_expires_on);
   } else if (current.status === "rejected" || current.status === "failed") {
     console.log(current.failure_reason?.code, current.arca_messages); // decidí con code, no con message
   }
   ```

5. **Listá** tus facturas, de la más nueva a la más vieja:

   ```js
   const page = await client.invoices.list({
     status: "issued", // pending, issued, rejected o failed
     created_gte: new Date("2026-11-01T00:00:00-03:00"),
     limit: 100,
   });
   for await (const item of page.autoPagingIter()) {
     console.log(item.id, item.number, item.amount, item.cae);
   }
   ```

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.invoices.create(params, { idempotencyKey })` | `POST /v1/invoices` | `Invoice` |
| `client.invoices.retrieve(invoiceId, options?)` | `GET /v1/invoices/:id` | `Invoice` |
| `client.invoices.list(params?, options?)` | `GET /v1/invoices` | `ListObject<Invoice>` |

En el estilo global son `Invoice.create`, `retrieve` y `list`.

| Estado | Qué quiere decir |
|---|---|
| `pending` | La estamos emitiendo: todavía no tiene `cae`. |
| `issued` | ARCA la autorizó: tiene `number`, `cae`, `cae_expires_on` e `issued_on`. Es la única que está emitida. |
| `rejected` | ARCA la rechazó y no se emitió: `arca_messages` dice por qué. |
| `failed` | No pudimos emitirla y no quedó registrada en ARCA: mirá `failure_reason.code`. |

| Evento | Cuándo |
|---|---|
| `invoice.issued` | ARCA autorizó una factura que creaste y le asignó su CAE. |
| `invoice.rejected` | ARCA rechazó una factura que creaste: no se emitió. |
| `invoice.failed` | No pudimos emitir una factura que creaste: no quedó registrada en ARCA. |

En `rejected` y `failed`, `failure_reason.code` dice qué pasó y `failure_reason.message`, qué hacer:

| `failure_reason.code` | `failure_reason.message` |
|---|---|
| `arca_rejected` | ARCA rechazó la factura: arca_messages dice por qué. |
| `facturador_not_ready` | Tu Facturador no estaba listo para emitirla. Revisalo en Negocios › Facturador y creá la factura de nuevo. |
| `not_issued` | No pudimos emitirla y no quedó registrada en ARCA. Creala de nuevo. |
| `numbering_conflict` | Otro sistema emitió comprobantes con el mismo punto de venta. Usá un punto de venta solo para Raya y creá la factura de nuevo. |
| `account_unavailable` | Tu cuenta no puede emitir facturas en este momento. Escribinos a soporte@raya.cash. |

- **`amount` es el total**, en pesos y con hasta 2 decimales (acepta lo mismo que en [Montos](#montos)). En una Factura B incluye el IVA y lo desglosamos: `net_amount` es el neto (el total dividido 1,21, redondeado al centavo) y `vat_amount`, el IVA del 21 %, lo que falta para el total. En una Factura C no hay IVA: `net_amount` es el total y `vat_amount` es `null`.
- **En una Factura B, `amount` es de al menos `0.03`** (una Factura C acepta desde `0.01`): con `0.01` o `0.02` el IVA da cero y `create` da `InvalidRequestError` con `code === "PARAMETER_INVALID"`, `error.param` en `amount` y el mensaje «amount tiene que ser de al menos 0.03 en una Factura B: con menos, el IVA del 21 % da cero y ARCA la rechaza.»
- **`dni` va como texto**, de 6 a 8 dígitos (`"12345678"`). Antes de mandar, el SDK solo chequea que sea un string (si no, `TypeError`); un DNI inválido da `InvalidRequestError` con `code === "PARAMETER_INVALID"` y `error.param` en `dni`.
- El tipo (`type`: `B` o `C`), el punto de venta (`point_of_sale`) y el concepto (`concept`: `products`, `services` o `products_and_services`) salen de la configuración de tu Facturador cuando creás la factura: no van en `create`.
- `arca_messages` trae los errores y las observaciones de ARCA tal como los mandó (`type` en `error` u `observation`, `code` y `message`). Una factura `issued` también puede traer observaciones.
- La `idempotencyKey` es obligatoria (ver [Idempotencia](#idempotencia)): con la misma clave nunca se factura dos veces. Para volver a intentar una factura que terminó `rejected` o `failed`, creá una nueva con una clave nueva.
- `FACTURADOR_NOT_READY` trae el motivo en `error.data.reason`: `not_configured` (todavía no lo configuraste), `checking` (estamos chequeando la conexión con ARCA), `action_required` (hay algo para revisar en Negocios › Facturador), `certificate_expired` (venció tu certificado) o `disabled` (está desactivado). Un id que no existe o no es de tu cuenta da `NotFoundError` con `code === "INVOICE_NOT_FOUND"`.
- Cada cuenta tiene un tope de facturas `pending`. Al llegar, `create` da `RateLimitError` con `retryAfter` en 300: el SDK no se queda esperando.
- Los `invoice.*` los elegís en Developers › Webhooks, en el grupo «Facturador», que aparece cuando tu cuenta tiene el Facturador.
- **El DNI es un dato personal** de tus clientes: no lo escribas en logs (`console.log(invoice)` lo muestra) ni lo pongas en `metadata`. Por eso la lista no filtra por DNI: iría en la URL.

`client.invoices` (con la clase `Invoice`) existe desde la 1.4.0. Hay un ejemplo completo en [`examples/emitir-facturas.mjs`](examples/emitir-facturas.mjs) y la guía entera en la [referencia de la API › Facturador](https://raya.cash/api/invoices).

## Raya Connect

Con **Raya Connect** cobrás con una **app** a nombre de otras cuentas de Raya (las **cuentas conectadas**) y te quedás con una comisión fija por cobro. Es el modelo de las plataformas y los marketplaces: creás la app en [Developers › Apps](https://raya.cash/dashboard/developers/apps), cada comercio la conecta una vez y desde ahí creás **pagos** a su nombre. Al acreditarse, lo cobrado menos tu comisión se liquida al comercio y la comisión, a tu cuenta, cada uno con su plazo de liquidación (que se puede adelantar). Para enviarles dinero a tus vendedores desde tu saldo, con tu clave secreta y sin pasar por una app, están los [payouts](#payouts).

El flujo tiene cuatro pasos:

1. **El link de autorización.** Ponelo en tu web, por ejemplo en un botón «Conectar con Raya». Cuando el comercio lo toca, ve tu app y los permisos, y autoriza: lo redirigimos a tu `redirect_uri` (una de las registradas en la app, idéntica) con un `code` que dura 10 minutos y se canjea una sola vez.

   ```text
   https://raya.cash/authorization?client_id=7650337728110670&response_type=code&redirect_uri=https%3A%2F%2Ftienda.example.com%2Fraya%2Fcallback
   ```

   `state` es opcional, pero recomendado: evita que alguien le haga conectar a tu usuario una cuenta que no es la suya (CSRF). No es un valor fijo ni se escribe a mano, y no sirve para pasar datos (como el id del comercio en tu sistema): viaja en la URL y cualquiera lo puede cambiar. Tu botón apunta a una ruta de tu servidor que, en cada clic, genera uno aleatorio nuevo, lo guarda en la sesión y redirige al link con `&state=<ese valor>`. Te lo devolvemos tal cual en la `redirect_uri` y ahí comprobás que sea el mismo (paso 2). Con Express:

   ```js
   import crypto from "node:crypto";

   // Tu botón «Conectar con Raya» apunta acá.
   app.get("/raya/conectar", (request, response) => {
     const state = crypto.randomBytes(32).toString("hex"); // aleatorio y nuevo en cada clic
     request.session.rayaState = state;
     const query = new URLSearchParams({
       client_id: process.env.RAYA_CLIENT_ID,
       response_type: "code",
       redirect_uri: "https://tienda.example.com/raya/callback",
       state,
     });
     response.redirect(`https://raya.cash/authorization?${query}`);
   });
   ```

2. **Canjeá el `code` por el access_token.** Antes, si mandaste `state`, sacalo de la sesión (se usa una sola vez) y comparalo con el que volvió: si no había uno o no coincide, no canjees el `code`. `oauth.token` no lleva clave (la app se identifica con `client_id` y `client_secret`) ni `Idempotency-Key` (el `code` se canjea una sola vez). Guardá `access_token` y `user_id` juntos en tu servidor, con la cuenta de tu plataforma (la de tu login, nunca la del `state`): el token no vence y deja de valer si la cuenta desconecta tu app o la vuelve a autorizar (ahí recibís uno nuevo).

   ```js
   import { RayaClient } from "rayacash";

   const raya = new RayaClient(); // el canje no necesita clave

   // Tu redirect_uri: GET /raya/callback?code=…&state=…
   app.get("/raya/callback", async (request, response) => {
     // El state se usa una sola vez: sacalo de la sesión y comparalo con el que volvió.
     const expected = request.session.rayaState;
     delete request.session.rayaState;
     if (!expected || request.query.state !== expected) {
       return response.status(400).send("state inválido"); // no salió de tu botón
     }
     if (request.query.error === "access_denied") {
       return response.redirect("/conectar?cancelado=1"); // la cuenta no autorizó
     }
     const token = await raya.oauth.token({
       client_id: process.env.RAYA_CLIENT_ID,
       client_secret: process.env.RAYA_CLIENT_SECRET,
       code: request.query.code,
       redirect_uri: "https://tienda.example.com/raya/callback", // la misma del link
     });
     await saveConnection(request.session.sellerId, token.user_id, token.access_token);
     response.redirect("/conectar?ok=1");
   });
   ```

3. **Leé la cuenta conectada.** Con un cliente armado con su access_token: nombre, documento, CUIL o CUIT, los datos de identidad que verificó Raya y su negocio (`merchant`: lo que ve quien paga).

   ```js
   // connection: el access_token y el user_id que guardaste en el paso 2.
   const connected = new RayaClient(connection.access_token);

   const user = await connected.users.retrieve(connection.user_id); // o "me"
   console.log(user.full_name, user.identification?.number, user.merchant?.name);
   ```

4. **Cobrá a su nombre.** Un pago de Connect es como un `Payment`, con ítems y tu comisión (`fee`: un monto en pesos, no un porcentaje). Mandá a quien paga a `checkout_url`: nuestra página con el nombre y la imagen del comercio conectado, que se actualiza sola cuando llega la transferencia y, con `auto_return`, lo devuelve a tu `back_urls.success`.

   ```js
   const order = await connected.connect.orders.create(
     {
       items: [{ title: "Pedido 1042", quantity: 1, unit_price: 45000 }],
       fee: 500, // tu comisión: se retiene del pago y se liquida a tu cuenta
       external_reference: "pedido-1042",
       back_urls: {
         success: "https://tienda.example.com/pedidos/1042",
         failure: "https://tienda.example.com/pedidos/1042/error",
       },
       auto_return: "approved",
       notification_url: "we_3fN8kQ2vX7mB1pR5tZ9cW4yD", // tu destino de Developers › Webhooks
       metadata: { pedido_id: "1042" },
     },
     { idempotencyKey: pedido.idempotencyKey }, // un UUID v4 guardado con el pedido
   );
   console.log(order.checkout_url, order.net_amount, order.fee); // 44500 para el comercio, 500 para vos

   // Después: consultarlo o reembolsarlo (total, hasta 30 días después de pagado).
   const paid = await connected.connect.orders.retrieve(order.id);
   if (paid.status === "succeeded") {
     // entregá el pedido
   }
   const refunded = await paid.refund({ idempotencyKey: refund.idempotencyKey }); // o connected.connect.orders.refund(id)
   ```

- Los eventos de los pagos que crea tu app (`connect.order.created`, `connect.order.succeeded`, `connect.order.failed` y `connect.order.refunded`) llegan a tus webhooks con el `ConnectOrder` en `event.data.object`; el comercio conectado recibe los `payment.*` del mismo cobro con su propia clave. Con `notification_url` elegís el destino, por id (`we_…`) o por URL; sin él, van a tus destinos suscriptos a `connect.order.*`.
- `expires_in` (de 300 a 864000 segundos) acorta o alarga el plazo de pago; por defecto es el del comercio conectado (60 minutos). Cada pago `pending` ocupa un CVU del comercio: no lo alargues más de lo necesario.
- Si la cuenta desconecta tu app (Configuración › Apps externas), el access_token deja de valer: `AuthenticationError` con `code === "ACCESS_TOKEN_REVOKED"`. Pedile que vuelva a autorizar y guardá el token nuevo. Los pagos `pending` siguen hasta vencer.
- La cuenta conectada no necesita haber configurado su negocio en Raya: si no lo hizo (`user.merchant` es `null`), el primer pago le crea el comercio con sus datos legales. Lo que sí necesita es su nombre comercial aprobado, el titular del CVU que ve quien paga: sin él, crear un pago a su nombre da `PermissionDeniedError` con `code === "CONNECTED_ACCOUNT_NAME_REQUIRED"`; pedile que lo configure en su cuenta de Raya, en Configuración › Negocio. `CONNECTED_ACCOUNT_NOT_CONFIGURED` queda para el caso raro de una cuenta sin CUIT/CUIL válido (lo resuelve soporte); si no puede operar, `CONNECTED_ACCOUNT_LOCKED` (con `error.data.reason`). Un code vencido, ya usado o con otra `redirect_uri` da `InvalidRequestError` con `code === "OAUTH_GRANT_INVALID"`.
- El access_token vale en todos los lugares donde va la clave: `new RayaClient(accessToken)`, `config.apiKey`, `RAYA_SECRET_KEY` o la opción `apiKey` de una llamada. Con él solo podés usar `users` y `connect.orders`; el resto de la API, incluidos los payouts, va con tu clave secreta.

**Probar en un sandbox.** Si tu cuenta tiene [sandbox](#sandbox), ahí recorrés el flujo entero sin una segunda cuenta de Raya y sin plata real: creás la app y usuarios de prueba, los conectás con tu link de autorización, `oauth.token` te da un access_token de prueba (`raya_at_test_…`) y con él cobrás a su nombre; después simulás la transferencia y te llegan los webhooks.

Hay un ejemplo completo en [`examples/cobrar-para-una-cuenta-conectada.mjs`](examples/cobrar-para-una-cuenta-conectada.mjs) y la guía entera, con la pantalla de autorización y la liquidación, en la [referencia de la API › Connect](https://raya.cash/api/connect).

### Payouts

Cobrás a nombre de tu negocio con `client.payments.create` y después les enviás el dinero a tus vendedores desde tu saldo, por CBU, CVU o alias. Los payouts no pasan por una app: salen de la cuenta de tu negocio y se autentican con **tu clave secreta**, no con el access_token de una cuenta conectada.

```js
import { randomUUID } from "node:crypto";
import { RayaClient } from "rayacash";

const client = new RayaClient(); // tu clave secreta, de RAYA_SECRET_KEY

const key = randomUUID();
await liquidacion.saveIdempotencyKey(key); // primero guardala

const payout = await client.connect.payouts.create(
  { amount: 60000, destination: "0000123305838495183140" }, // un CBU, un CVU o un alias
  { idempotencyKey: key },
);
console.log(payout.status, payout.counterparty.name); // "pending" y el titular del destino
console.log(payout.amount, payout.processing_fee, payout.net_amount); // 60000, 870.25 y 59129.75

// Después: consultar uno o recorrer todos (status, created_gte, created_lt, limit y cursor).
const current = await client.connect.payouts.retrieve(payout.id);
const page = await client.connect.payouts.list({ status: "completed", limit: 100 });
for await (const sent of page.autoPagingIter()) {
  console.log(sent.id, sent.net_amount, sent.counterparty.name);
}
```

- `amount` es lo que sale de tu saldo y la comisión se descuenta de ahí: la cuenta de destino recibe `net_amount`, que es `amount` menos `processing_fee`.
- Solo mandás `amount` y `destination`: buscamos al titular y te lo devolvemos en `counterparty`. No hay paso de confirmación, así que revisá el destino antes de llamar.
- Descontamos `amount` de tu saldo apenas lo creás. Si el destino es una cuenta de Raya, vuelve `completed`; si no, queda `pending` hasta que se procesa (en general, en uno o dos minutos) y te avisamos con `transfer.sent` o `transfer.failed`, con el mismo `id`, el mismo `amount` y el `processing_fee` en `fee`. Si falla o se revierte (`failed` o `reversed`), te devolvemos `amount` entero a tu saldo, incluida la comisión.
- La `idempotencyKey` es obligatoria (ver [Idempotencia](#idempotencia)): guardala antes de llamar y reusala en cada reintento, y nunca se envía dos veces.
- Sale solo de tu saldo disponible (si no alcanza, `UnprocessableEntityError` con `code === "INSUFFICIENT_BALANCE"`). Los cobros de tus pagos se suman cuando se liquidan: un pago `succeeded` no significa que ya puedas enviar ese dinero.
- Si tu cuenta todavía no tiene los payouts activados (no los pediste, estamos revisando tu solicitud o no la aprobamos), `connect.payouts.create` da `PermissionDeniedError` con `code === "PAYOUTS_NOT_ACTIVATED"` y no se descuenta nada: pedilos desde [Transferencias](https://raya.cash/dashboard/connect/payouts), en el dashboard. `retrieve` y `list` funcionan igual. Si no la aprobamos, escribinos a soporte@raya.cash.
- Si tu negocio todavía no tiene una cuenta propia desde la que enviar, `connect.payouts.create` da `PermissionDeniedError` con `code === "PAYOUT_ORIGIN_UNAVAILABLE"`: primero configurá el descriptor del comercio en [Configuración › Negocio](https://raya.cash/dashboard/settings/business). Un id que no existe o que no es de un payout tuyo da `NotFoundError` con `code === "PAYOUT_NOT_FOUND"`.
- Los payouts todavía no están disponibles en el sandbox: con una clave de prueba (`raya_sk_test_…`) responden 403 `SANDBOX_NOT_SUPPORTED`.

`client.oauth` y `client.users` existen desde la 1.1.0, y `client.connect`, `ConnectOrder` y `ConnectPayout`, desde la 1.2.0. Si venís de la 1.1.0: `client.checkout.orders` y `Checkout` siguen andando como alias deprecados hasta la 2.0.0; en código nuevo usá los nombres de arriba.

## Errores

Todos los errores extienden `RayaError` (que extiende `Error`). **Decidí con `error.code`** (estable), nunca con `error.message` (texto en castellano para personas, puede cambiar). Si llega un código que el SDK no conoce, la clase sale del código HTTP.

| Clase | HTTP | Códigos | Qué hacer |
|---|---|---|---|
| `InvalidRequestError` | 400, 405, 413 y los demás `4xx` | `PARAMETER_MISSING`, `PARAMETER_INVALID`, `PARAMETER_UNKNOWN`, `INVALID_JSON`, `OAUTH_GRANT_INVALID`, `OAUTH_GRANT_TYPE_UNSUPPORTED`… | Corregí la request: `error.param` dice qué parámetro falló. |
| `NotFoundError` (subclase de la anterior) | 404 | `PAYMENT_NOT_FOUND`, `TRANSFER_NOT_FOUND`, `ORDER_NOT_FOUND`, `USER_NOT_FOUND`, `NOT_FOUND`, `PAYOUT_NOT_FOUND`, `VERIFICATION_NOT_FOUND`, `CUSTOMER_NOT_FOUND`, `INVOICE_NOT_FOUND`, `MERCHANT_NOT_FOUND`, `DEDICATED_ACCOUNT_NOT_FOUND`, `PRODUCT_NOT_FOUND`, `PAYMENT_LINK_NOT_FOUND` | No existe o no es de tu cuenta (ni de la cuenta conectada). `MERCHANT_NOT_FOUND` en `payments.create` trae `error.param` en `merchant`. `DEDICATED_ACCOUNT_NOT_FOUND`: ese CVU no es de una [cuenta dedicada](#cuentas-dedicadas) tuya. `PRODUCT_NOT_FOUND` al crear un [link de pago](#links-de-pago) trae en `error.param` el ítem del producto que no encontramos (`items[0].product`). |
| `AuthenticationError` | 401 | `API_KEY_MISSING`, `API_KEY_INVALID`, `API_KEY_EXPIRED`, `ACCESS_TOKEN_MISSING`, `ACCESS_TOKEN_INVALID`, `ACCESS_TOKEN_REVOKED`, `OAUTH_CLIENT_INVALID`… | Revisá la clave secreta o el access_token. `ACCESS_TOKEN_REVOKED`: la cuenta desconectó tu app. |
| `PermissionDeniedError` | 403 | `API_KEY_ACCOUNT_LOCKED`, `API_NOT_ENABLED`, `MERCHANT_NOT_CONFIGURED`, `TRANSFERS_BLOCKED`, `CONNECTED_ACCOUNT_LOCKED`, `CONNECTED_ACCOUNT_NOT_CONFIGURED`, `APP_DISABLED`, `PAYOUT_ORIGIN_UNAVAILABLE`, `SANDBOX_NOT_SUPPORTED`, `SANDBOX_ONLY`, `IDENTITY_NOT_ACTIVATED`, `PSP_NOT_ACTIVATED`, `FACTURADOR_NOT_READY`, `API_KEY_IP_NOT_ALLOWED`, `API_KEY_DESTINATION_NOT_ALLOWED`, `ACCOUNT_DESTINATION_NOT_ALLOWED`, `PAYOUTS_NOT_ACTIVATED`, `TRANSFERS_NOT_ENABLED`, `BUSINESS_NAME_REQUIRED`, `CONNECTED_ACCOUNT_NAME_REQUIRED` | La cuenta (o la cuenta conectada) no puede hacer esto todavía. `API_NOT_ENABLED`: la API todavía no está habilitada para tu cuenta, o todavía no tiene los [merchants](#merchants) o las [cuentas dedicadas](#cuentas-dedicadas) habilitados: escribinos a soporte@raya.cash. `SANDBOX_NOT_SUPPORTED`: ese endpoint todavía no está disponible en el sandbox (usaste una credencial de prueba). `SANDBOX_ONLY`: `testHelpers` solo funciona en un sandbox, con su clave secreta de prueba. `IDENTITY_NOT_ACTIVATED`: activá Identidad desde el dashboard antes de crear verificaciones. Si no la aprobamos, escribinos a soporte@raya.cash. `PSP_NOT_ACTIVATED`: tu cuenta todavía no tiene Raya PSP aprobado. `FACTURADOR_NOT_READY`: tu Facturador todavía no está listo para emitir (el motivo, en `error.data.reason`): revisalo en Negocios › Facturador. `API_KEY_IP_NOT_ALLOWED`: tu clave es [restringida](#seguridad) por IP y la request salió de una IP que no está permitida (la que vimos, en `error.data.ip`; `error.data` es `null` si no pudimos determinarla): sumala rotando la clave en Developers › API Keys. `API_KEY_DESTINATION_NOT_ALLOWED`: tu clave solo puede transferir a cuentas del mismo titular (no se descontó nada). `ACCOUNT_DESTINATION_NOT_ALLOWED`: tu cuenta solo puede transferir a cuentas del mismo titular, con cualquier clave (rotarla no lo cambia; no se descontó nada). Si necesitás cambiarlo, escribinos a soporte@raya.cash. `PAYOUTS_NOT_ACTIVATED`: activá los payouts desde Negocios › Connect › Transferencias antes de crearlos (no se descontó nada); si no aprobamos tu solicitud, escribinos a soporte@raya.cash. `TRANSFERS_NOT_ENABLED`: escribinos a soporte@raya.cash para habilitar las transferencias por API en tu cuenta, que vienen deshabilitadas (no se descontó nada). `MERCHANT_NOT_CONFIGURED`: a tu negocio le faltan datos en [Configuración › Negocio](https://raya.cash/dashboard/settings/business) (cuáles, en `error.data.missing`), y `BUSINESS_NAME_REQUIRED`: le falta solo el nombre comercial aprobado, que es el titular de tus CVUs de cobro, lo que ve quien te paga; pedilo ahí (mientras lo revisamos, seguimos respondiendo este código). `CONNECTED_ACCOUNT_NAME_REQUIRED`: a la que le falta el nombre comercial aprobado es a la cuenta conectada: pedile que lo configure en su cuenta de Raya, en Configuración › Negocio. En los tres no se creó nada: cuando esté, reintentá con la misma `idempotencyKey`. |
| `IdempotencyError` | 409 | `IDEMPOTENCY_KEY_REUSED`, `IDEMPOTENCY_KEY_IN_USE` | Una clave por operación; si está en uso, reintentá más tarde con la misma. |
| `ConflictError` | 409 | `PAYMENT_NOT_REFUNDABLE`, `PAYMENT_NOT_PENDING`, `VERIFICATION_NOT_CANCELABLE`, `CUSTOMER_ALREADY_EXISTS`, `CUSTOMER_STATUS_CONFLICT`, `MERCHANT_STATUS_CONFLICT`, `PRODUCT_ARCHIVED` | Mirá `error.data.status` (y, en un reembolso, `error.data.reason`). `PAYMENT_NOT_PENDING`: ese pago de prueba ya no está pendiente, así que no se puede simular. `CUSTOMER_ALREADY_EXISTS`: ya tenés ese cliente, o ya usaste esa verificación de Identidad para otro (`error.data.customer`). `CUSTOMER_STATUS_CONFLICT`: el estado del cliente no lo permite (y `error.data.blocked_by`, quién lo bloqueó). `MERCHANT_STATUS_CONFLICT`: el merchant está `inactive` (y `error.data.deactivated_by`, quién lo desactivó). `PRODUCT_ARCHIVED`: pusiste un producto archivado en un [link de pago](#links-de-pago) nuevo (en qué ítem, en `error.data.field`): volvé a activarlo o usá otro. |
| `UnprocessableEntityError` | 422 | `INSUFFICIENT_BALANCE`, `LIMIT_EXCEEDED`, `DESTINATION_NOT_FOUND`, `DESTINATION_INACTIVE`, `DESTINATION_NOT_SUPPORTED`, `REFUND_FAILED`, `CUSTOMER_INSUFFICIENT_BALANCE`, `CUSTOMER_DATA_MISMATCH`, `TAX_ID_NOT_REGISTERED`, `DESCRIPTOR_REJECTED`, `ALIAS_UNAVAILABLE` | No se arregla reintentando: mostráselo a la persona. `LIMIT_EXCEEDED` en los productos y los [links de pago](#links-de-pago): llegaste al máximo (de qué, en `error.data.limit`: `payment_links`, `products` o `product_images`; cuánto es, en `error.data.max`). `CUSTOMER_DATA_MISMATCH`: la razón social de una persona jurídica (`error.data.field` en `name`) no coincide con la del Registro Nacional de Sociedades. `DESCRIPTOR_REJECTED`: no aceptamos el descriptor de un merchant (`error.data.field` en `descriptor`): probá con otro. `ALIAS_UNAVAILABLE`: el alias que pediste para una [cuenta dedicada](#cuentas-dedicadas) no está disponible (`error.data.field` en `alias`): probá con otro. `DESTINATION_NOT_SUPPORTED` también es el de una transferencia, un payout o una transferencia de Raya PSP al CVU o al alias de una cuenta dedicada. |
| `RateLimitError` | 429 | `RATE_LIMITED` | Esperá `error.retryAfter` segundos. Si es el tope de verificaciones de Identidad, `error.data.limit` es `open` o `daily`; si es el tope diario de altas de merchants o de cuentas dedicadas, `daily`. |
| `APIError` | 5xx y 408 | `INTERNAL_ERROR`, `BANK_UNAVAILABLE`, `CVU_UNAVAILABLE`, `API_UNAVAILABLE`, `TEMPORARILY_UNAVAILABLE` | Reintentá más tarde, en los POST con la misma `idempotencyKey`. |
| `APIConnectionError` | — | `NETWORK_ERROR`, `TIMEOUT` | No llegó respuesta: reintentá con la misma `idempotencyKey`. |

Cada error trae `code`, `message`, `data`, `httpStatus`, `requestId`, `idempotencyKey`, `retryAfter`, `headers` y el body crudo (`httpBody`, `jsonBody`). Los errores de programación (un parámetro con el tipo equivocado, una opción que no existe) son `TypeError` o `RangeError` y saltan antes de mandar nada.

```js
import { APIError, RayaError, UnprocessableEntityError } from "rayacash";

try {
  const transfer = await client.transfers.create(
    { amount: 25000, destination: "proveedor.ejemplo" },
    { idempotencyKey: key },
  );
} catch (error) {
  if (error instanceof UnprocessableEntityError) {
    console.log(error.code === "INSUFFICIENT_BALANCE" ? "No te alcanza el saldo." : error.message);
  } else if (error instanceof APIError && error.code === "BANK_UNAVAILABLE") {
    // no se descontó nada: reintentá más tarde con la misma key
  } else if (error instanceof RayaError) {
    console.log(`Falló (${error.code}). Request: ${error.requestId}`);
  } else {
    throw error;
  }
}
```

Un reembolso que la red todavía no confirmó sale como `APIError` con `code === "BANK_UNAVAILABLE"`: el pago sigue `succeeded` y la devolución nunca se manda dos veces. Esperá el webhook `payment.refunded` o reintentá más tarde con la misma clave.

## Webhooks

Te avisamos en tu servidor apenas pasa algo: `payment.succeeded` cuando llega la transferencia de un pago, `transfer.received` cuando te depositan, `connect.order.succeeded` cuando se acredita un pago de tu app, `identity.verification.verified` cuando verificamos a una persona, `psp.transfer.received` cuando le transfieren a un cliente de Raya PSP, `invoice.issued` cuando ARCA autoriza una factura, `dedicated_account.transfer_received` cuando aceptamos una transferencia a una cuenta dedicada, etc. **Antes de procesar un evento, verificá la firma**:

```js
import express from "express";
import { SignatureVerificationError, Webhook } from "rayacash";

const app = express();

app.post("/webhooks/raya", express.raw({ type: "application/json" }), (req, res) => {
  let event;
  try {
    event = Webhook.constructEvent(
      req.body, // el body crudo (un Buffer), sin parsear
      req.get("Raya-Signature"),
      process.env.RAYA_WEBHOOK_SECRET, // whsec_…
    );
  } catch (error) {
    if (error instanceof SignatureVerificationError) return res.status(400).send("Firma inválida");
    throw error;
  }

  if (alreadyProcessed(event.id)) return res.sendStatus(200); // el mismo evento puede llegar más de una vez

  if (event.type === "payment.succeeded") {
    fulfillOrder(event.data.object.external_reference);
  } else if (event.type === "transfer.received") {
    recordDeposit(event.data.object);
  }
  return res.sendStatus(200);
});
```

- **Usá el body crudo, tal como llegó.** Si tu framework ya parseó el JSON, volver a serializarlo cambia el body y la firma no coincide. En Express, `express.raw({ type: "application/json" })` en esa ruta (no `express.json()`); en Next.js (App Router), `await request.text()`; en Fastify, un parser de `application/json` con `parseAs: "buffer"`. Hay ejemplos completos en [`examples/`](examples).
- Respondé `2xx` en menos de 15 segundos. Si tenés que hacer algo lento, guardá el evento, respondé y procesalo después.
- El mismo evento puede llegar más de una vez y desordenado: guardá los `event.id` que procesaste y, si necesitás el estado actual, consultá el objeto con la API.
- `event.data.object` es el `Transfer`, el `Payment`, el `ConnectOrder` o la `IdentityVerification` tal como estaba cuando ocurrió el evento. Los `connect.order.*` le llegan al dueño de la app; el comercio conectado recibe los `payment.*` del mismo cobro. Los `identity.verification.*` traen la verificación siempre con `person` en `null`: pedí los datos con `client.identity.verifications.retrieve(id)`.
- El `Payment` de un cobro en nombre de uno de tus [merchants](#merchants) trae su `id` en `merchant` (si no, `null`): los merchants no tienen eventos propios.
- El `Payment` de un [link de pago](#links-de-pago) trae en `metadata` qué link pagaron (`payment_link`), qué ítem (`item`) y cuántas unidades (`quantity`): los links no tienen eventos propios.
- El `Payment` de un pago de [monto abierto](#monto-abierto) trae `amount` en `null` hasta que llega la transferencia (por ejemplo, en `payment.created`): en `payment.succeeded`, decidí con `amount_received`.
- Los de las [cuentas dedicadas](#cuentas-dedicadas) traen la `DedicatedAccount` (`dedicated_account.created` y `dedicated_account.closed`) o la `DedicatedAccountTransfer` (`dedicated_account.transfer_received` y `dedicated_account.transfer_returned`). Como no hay un endpoint para listar las transferencias, guardalas por su `id` (`dat_…`), que es la clave para deduplicarlas. Los elegís en el grupo «Cuentas dedicadas» de Developers › Webhooks.
- Los de [Raya PSP](#raya-psp) traen el `PspCustomer`, la `PspTransfer` o el `PspDocumentRequest`: `psp.customer.activated`, `psp.customer.updated`, `psp.customer.failed`, `psp.customer.rejected`, `psp.customer.blocked`, `psp.customer.unblocked`, `psp.customer.closed`, `psp.transfer.received`, `psp.transfer.sent`, `psp.transfer.failed`, `psp.document_request.created` y `psp.document_request.closed`. Los elegís en el grupo «Raya PSP» de Developers › Webhooks, que aparece cuando tu cuenta tiene Raya PSP aprobado.
- Los del [Facturador](#facturador) traen la `Invoice` como quedó: `invoice.issued`, `invoice.rejected` e `invoice.failed`. Los elegís en el grupo «Facturador» de Developers › Webhooks, que aparece cuando tu cuenta tiene el Facturador.
- «Enviar evento de prueba» (en Developers › Webhooks) manda un `webhook.test`: respondé `2xx` e ignoralo.
- `event.livemode` es `true` en tu cuenta real y `false` en un [sandbox](#sandbox). Un evento emitido antes de que existiera el campo no lo trae si se reenvía (es `undefined`): tratalo como `true`.
- La firma tolera 5 minutos de diferencia con tu reloj (`tolerance = 300`, en segundos). Mientras rotás el secreto llegan dos firmas: alcanza con que coincida una.
- Con `client.constructEvent(…)` el evento queda ligado a ese cliente: `event.data.object.refund()` (o `.cancel()`, en una verificación, `.block()`, en un cliente de Raya PSP, o `.close()`, en una cuenta dedicada) usa su clave.

## Sandbox

Si en el menú de tu perfil del dashboard aparece «Crear sandbox» o «Sandboxes», tu cuenta ya puede usar el sandbox: una cuenta aparte de la real, con sus propias claves, webhooks y apps, donde probás tu integración de punta a punta sin mover plata. Si no aparece, tu cuenta todavía no lo tiene.

Cada sandbox nace con dos claves de prueba, que ves en Developers › API Keys adentro del sandbox: la secreta (`raya_sk_test_…`) y la pública (`raya_pk_test_…`, para Raya.js, que todavía no está disponible en el sandbox). El SDK y la URL de la API son los mismos que en tu cuenta real: la clave decide en cuál operás. El cliente acepta la clave secreta de prueba y el access_token de un usuario de prueba (`raya_at_test_…`) en los mismos lugares que `raya_sk_live_…` y `raya_at_live_…`: `new RayaClient(…)`, `config.apiKey`, `RAYA_SECRET_KEY` o la opción `apiKey` de una llamada.

```js
import { RayaClient } from "rayacash";

const client = new RayaClient(process.env.RAYA_SECRET_KEY); // la clave secreta de prueba

// Un pago de prueba: el mismo método y el mismo objeto que en tu cuenta real.
const payment = await client.payments.create({ amount: 15000, description: "Pedido #1042" });
console.log(payment.bank_transfer.cvu); // 00000002…: un CVU de prueba, que no existe
console.log(payment.checkout_url); // https://raya.cash/sandbox/pay/…, con «Simular transferencia»

// Simulá la transferencia de quien paga: sin amount, por el monto exacto.
const paid = await client.testHelpers.payments.simulateTransfer(payment.id);
console.log(paid.status); // "succeeded": tus destinos del sandbox reciben payment.succeeded

// Con un monto menor, el pago queda failed.
const other = await client.payments.create({ amount: 2500 });
const failed = await client.testHelpers.payments.simulateTransfer(other.id, { amount: 1000 });
console.log(failed.status, failed.failure_code); // "failed" "amount_mismatch"

// El saldo de prueba ya suma lo recibido.
const balance = await client.balance.retrieve();
console.log(balance.available);
```

| Método | Endpoint | Devuelve |
|---|---|---|
| `client.testHelpers.payments.simulateTransfer(paymentId, params?, options?)` | `POST /v1/test/payments/:id/simulate_transfer` | `Payment`, o `ConnectOrder` con el `id` de una orden de Raya Connect |

En el estilo global es `Payment.simulateTransfer(paymentId, params?)`, con `config.apiKey` en la clave secreta de prueba. En TypeScript devuelve `Payment | ConnectOrder`: si necesitás uno de los dos, usá `instanceof`.

- **Nunca transfieras plata a un pago de prueba.** Su `bank_transfer.cvu` empieza con `00000002` y su alias es `sandbox.no.transferir`: no son de una cuenta real, y todos los pagos que creás con la clave de prueba muestran los mismos (las órdenes de Raya Connect, el CVU de su usuario de prueba). `checkout_url` es la misma página de pago que en tu cuenta real, en `https://raya.cash/sandbox/pay/<id>`, con un botón «Simular transferencia» (por el monto exacto; en un pago de monto abierto, te pide el monto) que puede tocar cualquiera que tenga el link. Un pago de prueba vence a los 60 minutos.
- **`simulateTransfer` hace lo que en tu cuenta real hace la transferencia de quien paga.** Sin `amount`, simula el monto exacto y el pago queda `succeeded`. Con un `amount` menor queda `failed`, con `failure_code` en `amount_mismatch` (en tu cuenta real, un pago de menos se devuelve solo; acá no); igual o mayor, `succeeded`, con lo simulado en `amount_received`. `amount` acepta lo mismo que en `payments.create` (ver [Montos](#montos)). En un pago de [monto abierto](#monto-abierto), `amount` es obligatorio (sin él, `InvalidRequestError` con `code === "PARAMETER_MISSING"`) y cualquier monto lo deja `succeeded`, con `amount` y `amount_received` en lo simulado.
- Va solo con la clave secreta de prueba: con tu clave real da `PermissionDeniedError` con `code === "SANDBOX_ONLY"`. Un pago que ya no está `pending` (ya simulado, reembolsado o vencido) da `ConflictError` con `code === "PAYMENT_NOT_PENDING"` y el estado en `error.data.status`; uno que no es del sandbox, `NotFoundError` con `code === "PAYMENT_NOT_FOUND"`.
- No lleva `Idempotency-Key` ni acepta `idempotencyKey`: un pago se simula una sola vez. Si un corte de red deja sin respuesta un intento que sí llegó, el SDK reintenta y el reintento da `PAYMENT_NOT_PENDING`: consultá el pago con `payments.retrieve` (una orden de Raya Connect, con `connected.connect.orders.retrieve` y el access_token de prueba).
- **Saldo y reembolsos.** `balance.retrieve()` devuelve el saldo de prueba, que sube al simular, por lo recibido y sin plazo de liquidación. `payments.refund` devuelve un pago de prueba al instante, hasta 30 días después de pagado, y lo descuenta del saldo de prueba.
- **Webhooks.** Los destinos que creás adentro del sandbox (hasta 3) reciben sus `payment.*` y `connect.order.*` con `event.livemode` en `false` (en tu cuenta real, `true`), con hasta 3 intentos automáticos por entrega. La firma y el resto son iguales: tu endpoint se prueba con eventos de verdad. Creá el destino antes de simular: cada destino recibe solo los eventos que ocurren después de crearlo, así que los de un pago que simulaste antes no le llegan ni se pueden reenviar. Para probar en tu máquina sin publicar una URL, usá rayacash-cli (necesita Node.js 22 o más nuevo): copiá a `RAYA_WEBHOOK_SECRET` el secreto de tu máquina que muestra `npx rayacash-cli listen --print-secret` y abrí la escucha con `npx rayacash-cli listen --forward-to localhost:3000/webhooks/raya` (toma la clave secreta de prueba de la variable `RAYA_SECRET_KEY` de esa terminal, no de tu `.env`, o de `npx rayacash-cli login`): le reenvía a tu servidor los eventos del sandbox que ocurren con la escucha abierta, firmados con ese secreto.
- **Raya Connect con usuarios de prueba.** Adentro del sandbox creás tu app en Developers › Apps (su `client_secret` es `raya_cs_test_…`) y hasta 20 usuarios de prueba en «Usuarios de prueba», cada uno con su email, su contraseña y su comercio de prueba. Tu link de autorización les pide ese email y esa contraseña; `oauth.token`, con el `client_secret` de prueba, devuelve un access_token de prueba (`raya_at_test_…`), y con él `users.retrieve` y `connect.orders.*` andan igual que en tu cuenta real. Para simular una orden, pasale su `id` a `testHelpers.payments.simulateTransfer` con la clave secreta de prueba del sandbox (no con el access_token): devuelve el `ConnectOrder`, ligado al cliente de esa clave. Para consultarlo o reembolsarlo, usá el cliente del access_token (`connected.connect.orders.retrieve` o `connected.connect.orders.refund`): su `refund()` iría con la clave secreta y daría `AuthenticationError` con `code === "ACCESS_TOKEN_INVALID"`. Al acreditarse, el usuario de prueba recibe lo cobrado menos `fee` y tu saldo de prueba, `fee`.
- **Merchants.** `client.payments.merchants` funciona con la clave secreta de prueba, con las mismas reglas y un tope de altas por día. Crear un merchant o cambiar su descriptor es al instante, porque en el sandbox no lo verificamos: nunca da `DESCRIPTOR_REJECTED` ni `BANK_UNAVAILABLE`. Un pago con `merchant` muestra el mismo CVU de prueba que los demás, y nosotros nunca desactivamos un merchant de prueba.
- **Todavía no está disponible en el sandbox:** las transferencias (`transfers.*`), los payouts (`connect.payouts.*`), los productos y los links de pago (`products.*` y `paymentLinks.*`), las cuentas dedicadas (`dedicatedAccounts.*`), la conciliación (`reconciliations.*`), Identidad (`identity.verifications.*`), Raya PSP (`psp.*`) y el Facturador (`invoices.*`) responden `PermissionDeniedError` con `code === "SANDBOX_NOT_SUPPORTED"`, y Raya.js todavía no acepta la clave pública de prueba.
- **Para pasar a producción,** usá tu clave secreta real (`raya_sk_live_…`) y sacá `testHelpers` de tu código: con la clave real da `SANDBOX_ONLY`. Nada del sandbox pasa a tu cuenta real: configurá tu negocio, creá tu clave secreta y volvé a crear tus destinos de webhook y tus apps (en `RAYA_WEBHOOK_SECRET`, el secreto del destino de tu cuenta real). Creá de nuevo tus merchants con tu clave real: los `mch_…` del sandbox no existen en tu cuenta real (`NotFoundError` con `code === "MERCHANT_NOT_FOUND"`). En tu cuenta real, cada pago tiene su CVU y su alias exclusivos, lo cobrado se suma a tu saldo cuando se liquida y un reembolso puede fallar si no te alcanza el saldo (`INSUFFICIENT_BALANCE`).

## Tests de tu integración

Para probar tu código sin llamar a la API, usá un `fetch` falso: no sale nada a la red.

```js
import assert from "node:assert/strict";
import { RayaClient } from "rayacash";

async function fakeFetch(url) {
  assert.equal(new URL(url).pathname, "/v1/balance");
  return Response.json({ object: "balance", available: 1500, currency: "ARS" });
}

const client = new RayaClient("raya_sk_live_test", { fetch: fakeFetch });
const balance = await client.balance.retrieve();
assert.equal(balance.available, 1500);
```

Para probar tu endpoint de webhooks, firmá el body con `WebhookSignature.generateHeader(body, secret)` y mandalo en el header `Raya-Signature`. Para armar objetos sin hacer requests: `Payment.constructFrom({ object: "payment", id: "…", status: "succeeded" })`.

El `fetch` falso prueba tu código sin red; el flujo real (crear un pago, simular la transferencia y recibir el webhook, y en una app, autorizar y canjear el `code`) se prueba en un [sandbox](#sandbox), si tu cuenta lo tiene.

## Configuración avanzada

```js
import { RayaClient } from "rayacash";

const client = new RayaClient({
  apiKey: "raya_sk_live_…",
  apiBase: "https://api.raya.cash", // https:// (o http://localhost para desarrollo)
  timeout: 65_000, // milisegundos por intento
  maxNetworkRetries: 2,
  fetch: myFetch, // el tuyo (proxies, certificados, tests)
  appInfo: { name: "mi-plugin", version: "1.2.0", url: "https://plugin.example" },
});
```

- **Proxies y certificados:** pasá tu propio `fetch`. Por ejemplo, con el paquete [undici](https://undici.nodejs.org/) y su `ProxyAgent`:

```js
import { RayaClient } from "rayacash";
import { fetch, ProxyAgent } from "undici";

const dispatcher = new ProxyAgent("http://proxy.interno:3128");
const client = new RayaClient({ fetch: (url, init) => fetch(url, { ...init, dispatcher }) });
```

- **`appInfo`:** identifica tu plugin en el `User-Agent` (`rayacash-node/1.8.0 … mi-plugin/1.2.0`), que ves en [Developers › Logs](https://raya.cash/dashboard/developers/logs). En el estilo global: `setAppInfo("mi-plugin", { version: "1.2.0" })`.
- **Logging:** con `RAYA_LOG=info` (o `config.log = "info"`) ves en stderr cada request, su status, su `request_id` y los reintentos; con `debug`, también la query y la idempotency key. Nunca logueamos la clave ni los bodies.
- **Endpoints nuevos:** si la API suma un endpoint antes que el SDK, usá `client.rawRequest("get", "/v1/…", { params, body })`: tiene la misma autenticación, reintentos y errores. El método es `get`, `post` o `delete`; la query va en `params`, nunca en la ruta, y `body`, solo en un POST.
- **Estilo global:** `config.apiBase`, `config.timeout`, `config.maxNetworkRetries`, `config.fetch`, `config.log` y `setAppInfo()`.

## Seguridad

- **La clave secreta va solo en tu servidor**, leída de una variable de entorno. Nunca en el navegador, en una app mobile ni en el repositorio. Para cobrar desde el navegador está [Raya.js](https://raya.cash/raya-js), con la clave pública; para verificar identidades, Identity.js (`npm install rayacash-identity`), sin ninguna clave.
- El SDK rechaza la clave pública (`raya_pk_…`) sin mandar nada, nunca la muestra completa (`console.log(client)` y `JSON.stringify(client)` la enmascaran) y nunca sigue redirects.
- Si la clave se filtró, rotala en Developers › API Keys con vencimiento «Ahora»: la anterior deja de funcionar al instante.
- Podés **restringir** la clave secreta, al crearla o al rotarla en Developers › API Keys: que solo funcione desde las IPs de tus servidores (IPv4 e IPv6, sueltas o en rangos; si tu servidor tiene IPv6, cargá también esa) y que solo transfiera a cuentas del mismo titular. Desde otra IP, cualquier llamada da `PermissionDeniedError` con `code === "API_KEY_IP_NOT_ALLOWED"` (la IP que vimos, en `error.data.ip`; `error.data` es `null` si no pudimos determinarla); una transferencia o un payout a otro titular, `PermissionDeniedError` con `code === "API_KEY_DESTINATION_NOT_ALLOWED"`. Aparte de la clave, Raya puede configurar tu cuenta para que solo transfiera a cuentas del mismo titular: ahí una transferencia o un payout a otro titular da `PermissionDeniedError` con `code === "ACCOUNT_DESTINATION_NOT_ALLOWED"`, con cualquier clave (rotarla no lo cambia). Las claves de prueba nunca son restringidas. No cargues la IP de una VPN ni de un servicio que la comparte con otros usuarios (por ejemplo, WARP o Zero Trust de Cloudflare sin una IP de salida dedicada): si la clave se filtra, cualquiera que salga por esa IP podría usarla. Ver [Claves restringidas](https://raya.cash/api/authentication/restricted-keys).
- Las requests que hacés con la clave secreta quedan 30 días en [Developers › Logs](https://raya.cash/dashboard/developers/logs).
- El access_token de una cuenta conectada (`raya_at_live_…`) y el `client_secret` de tu app (`raya_cs_live_…`) son secretos como la clave: solo en tu servidor, el token junto al `user_id`. `console.log(token)` lo enmascara; `JSON.stringify(token)` lo da entero, para guardarlo. Las credenciales de prueba de un [sandbox](#sandbox) (`raya_sk_test_…`, `raya_at_test_…` y `raya_cs_test_…`) también son secretas, y `console.log` enmascara la clave y el access_token de prueba con su prefijo, como los reales.
- `person` y las imágenes de una verificación de Identidad son datos personales: no los escribas en logs (`console.log(verification)` los muestra) y guardá solo lo que necesitás. Los eventos nunca traen `person`.
- El CUIL, el nombre y las fotos del DNI de tus clientes de Raya PSP también son datos personales: mandalos solo con su consentimiento, no los escribas en logs y, si mandás fotos, que sus URLs venzan pronto.
- El DNI de las facturas del Facturador también es un dato personal: no lo escribas en logs (`console.log(invoice)` lo muestra) ni lo pongas en `metadata`.
- El CUIT o CUIL (`tax_id`) y el nombre de un merchant también pueden ser datos personales, si es una persona humana: no los escribas en logs (`console.log(merchant)` los muestra). Las respuestas que los traen quedan 30 días en Developers › Logs, como todas.
- El `payer` de las transferencias a una [cuenta dedicada](#cuentas-dedicadas) (el nombre, el CUIT o CUIL y la cuenta de quien transfirió) también son datos personales: no los escribas en logs (`console.log(event)` los muestra).
- El `payer_name` de una [conciliación](#conciliación) (el titular de la cuenta de quien transfirió) también es un dato personal: no lo escribas en logs (`console.log(reconciliation)` lo muestra). Las consultas y sus respuestas quedan 30 días en Developers › Logs, como todas.

## Versionado y compatibilidad

- [Semver](https://semver.org/lang/es/): los cambios incompatibles solo llegan en una versión mayor (`2.0.0`). Las menores (`1.1.0`) suman cosas sin romper nada y las de parche (`1.0.1`) corrigen errores. Todo queda anotado en el [CHANGELOG](CHANGELOG.md).
- La API puede sumar campos, valores de enums, eventos, códigos de error y endpoints. El SDK los deja pasar: tu código tiene que ignorar lo que no conoce.
- Node.js 22 o más nuevo, con ESM o CommonJS. Trae sus tipos de TypeScript.

## Desarrollo

```bash
npm ci                    # dependencias de desarrollo (no hay de runtime)
npm test                  # tests con node:test (nunca llaman a la API: usan un fetch falso)
npm run test:coverage     # lo mismo, con cobertura mínima del 95 %
npm run lint && npm run typecheck
npm run build             # dist/esm y dist/cjs
npm run check:package     # build, publint, attw y el paquete cargado con import y con require
```

Los ejemplos de [`examples/`](examples) importan `rayacash`: desde este repo, corré `npm run build` antes.

Para publicar una versión: subila con `npm version patch|minor|major --no-git-tag-version`, actualizá el CHANGELOG y creá un release `vX.Y.Z` en GitHub. El workflow `release.yml` corre los chequeos y publica en npm con Trusted Publishing.

---

Referencia de la API: https://raya.cash/api · Soporte: soporte@raya.cash

Raya Cash S.A
