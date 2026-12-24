// @ts-check
// Links de pago: una página nuestra que compartís y donde tus clientes pagan por transferencia. Sin
// argumentos, lista tus links activos; con «producto», crea un producto y un link que lo vende; con
// «pedido», crea un link para un solo pedido (un ítem suelto con el total, que se agota con el
// primer pago); con el id de un link, muestra cuánto cobró y sus pagos; con el id y «eliminar» o
// «activar», lo elimina o lo vuelve a activar. Cada pago te lo avisamos con el webhook
// payment.succeeded, con el id del link en metadata.payment_link (mirá
// examples/webhook-express.mjs).
//
// ATENCIÓN: usa tu cuenta real (los links de pago todavía no están disponibles en el sandbox).
// «producto» y «pedido» crean un link de verdad, que puede pagar cualquiera que tenga su URL: si es
// una prueba, después eliminalo.
//
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/links-de-pago.mjs
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/links-de-pago.mjs producto <nombre> <precio>
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/links-de-pago.mjs pedido <nombre> <total>
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/links-de-pago.mjs <plink_…> [eliminar | activar]

import { randomUUID } from "node:crypto";
import { NotFoundError, PermissionDeniedError, RayaClient } from "rayacash";

const client = new RayaClient(); // lee RAYA_SECRET_KEY
const [first, second, third, ...rest] = process.argv.slice(2);

try {
  if (!first) {
    // Tus links activos, del más nuevo al más viejo: también los que creaste en el dashboard.
    const page = await client.paymentLinks.list({ status: "active", limit: 100 });
    for await (const link of page.autoPagingIter()) {
      console.log(`${link.id}  ${link.title}  ${link.checkout_url}`);
    }
  } else if (first === "producto" && second && third && rest.length === 0) {
    // En tu sistema: generá cada clave y guardala con lo que vendés ANTES de llamar, y reusala si
    // reintentás. El precio puede ir como texto: viaja exacto.
    const product = await client.products.create(
      { name: second, unit_price: third },
      { idempotencyKey: randomUUID() },
    );
    console.log(`Producto ${product.id}: ${product.name}, $${product.unit_price}`);
    const link = await client.paymentLinks.create(
      { items: [{ product: product.id }] },
      { idempotencyKey: randomUUID() },
    );
    console.log(`Compartí ${link.checkout_url} (${link.id})`);
  } else if (first === "pedido" && second && third && rest.length === 0) {
    const link = await client.paymentLinks.create(
      {
        items: [{ name: second, unit_price: third }], // un ítem suelto: queda solo en este link
        max_quantity: 1, // una unidad
        max_payments: 1, // se agota con el primer pago
      },
      { idempotencyKey: randomUUID() }, // en tu sistema, guardada con el pedido
    );
    // Guardá link.id con tu pedido: es el metadata.payment_link de su payment.succeeded.
    console.log(`Compartí ${link.checkout_url} (${link.id}): se agota con el primer pago`);
  } else if (first.startsWith("plink_") && !second) {
    const link = await client.paymentLinks.retrieve(first);
    console.log(`${link.title}: ${link.status}, ${link.paid_count} pagos por $${link.paid_amount}`);
    // Los datos que pediste en collect no vienen: los ves en Negocios › Links de pago.
    const page = await link.listPayments({ status: "succeeded", limit: 100 });
    for await (const payment of page.autoPagingIter()) {
      console.log(`${payment.id}  $${payment.amount_received}  ${payment.paid_at}`);
    }
  } else if (first.startsWith("plink_") && second === "eliminar" && !third) {
    const link = await client.paymentLinks.delete(first);
    console.log(`${link.id}: ${link.status}. Su página ya no acepta pagos.`);
  } else if (first.startsWith("plink_") && second === "activar" && !third) {
    const link = await client.paymentLinks.update(
      first,
      { status: "active" },
      { idempotencyKey: randomUUID() },
    );
    console.log(`${link.id}: ${link.status}, en ${link.checkout_url}`);
  } else {
    console.log(
      "Pasá «producto» o «pedido» con un nombre y un monto, o el id de un link (plink_…).",
    );
    process.exitCode = 1;
  }
} catch (error) {
  if (error instanceof PermissionDeniedError && error.code === "MERCHANT_NOT_CONFIGURED") {
    // No se creó nada: completá tu negocio y reintentá con la misma clave.
    console.log("Te falta configurar tu negocio en Configuración › Negocio, en el dashboard.");
    process.exitCode = 1;
  } else if (error instanceof PermissionDeniedError && error.code === "BUSINESS_NAME_REQUIRED") {
    // Lo mismo mientras estamos revisando el que pediste.
    console.log("Te falta un nombre comercial aprobado: pedilo en Configuración › Negocio.");
    process.exitCode = 1;
  } else if (error instanceof NotFoundError && error.code === "PAYMENT_LINK_NOT_FOUND") {
    console.log("No encontramos ese link en tu cuenta.");
    process.exitCode = 1;
  } else {
    throw error;
  }
}
