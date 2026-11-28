// @ts-check
// Cobrar en nombre de un merchant (una empresa o una persona que es tu cliente): sin argumentos,
// lista tus merchants activos; con un nombre, un descriptor y un CUIT o CUIL, crea un merchant; con
// el id de un merchant, crea un pago a su nombre. El CVU del pago sale a nombre del descriptor y la
// plata se acredita en tu cuenta. Los merchants están en piloto: si tu cuenta todavía no los tiene,
// la API responde API_NOT_ENABLED.
//
// ATENCIÓN: con un nombre, un descriptor y un CUIT o CUIL, este script da de alta un merchant de
// verdad (verificamos el descriptor con el banco); con el id de un merchant, crea un pago, que
// reserva un CVU hasta que vence.
//
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/cobrar-a-nombre-de-un-merchant.mjs
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/cobrar-a-nombre-de-un-merchant.mjs <nombre> <descriptor> <cuit>
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/cobrar-a-nombre-de-un-merchant.mjs <mch_…>

import { randomUUID } from "node:crypto";
import { APIError, RayaClient, UnprocessableEntityError } from "rayacash";

const client = new RayaClient(); // lee RAYA_SECRET_KEY
const [first, descriptor, taxId, ...rest] = process.argv.slice(2);

if (!first) {
  // Tus merchants activos, del más nuevo al más viejo (la lista no filtra por CUIT o CUIL).
  const page = await client.payments.merchants.list({ status: "active", limit: 100 });
  for await (const merchant of page.autoPagingIter()) {
    console.log(`${merchant.id}  ${merchant.descriptor}  (${merchant.name})`);
  }
} else if (descriptor && taxId && rest.length === 0) {
  // En tu sistema: generá la clave y guardala con el alta ANTES de llamar, y reusala si
  // reintentás. Verificar el descriptor con el banco puede tardar hasta 45 s.
  try {
    const merchant = await client.payments.merchants.create(
      { name: first, descriptor, tax_id: taxId }, // el CUIT o CUIL va como texto, sin guiones
      { idempotencyKey: randomUUID() },
    );
    console.log(`Merchant ${merchant.id}: ${merchant.status}, a nombre de ${merchant.descriptor}`);
    console.log("Después, corré este script con su id para cobrar en su nombre.");
  } catch (error) {
    if (error instanceof UnprocessableEntityError && error.code === "DESCRIPTOR_REJECTED") {
      console.log("El banco no aceptó ese descriptor: probá con otro.");
    } else if (error instanceof APIError && error.code === "BANK_UNAVAILABLE") {
      // No se creó nada y el SDK no reintenta solo: error.retryAfter dice cuándo probar de nuevo.
      console.log(`El banco no respondió: probá de nuevo en ${error.retryAfter ?? 120} s.`);
    } else {
      throw error;
    }
  }
} else if (!descriptor) {
  // Un pago en nombre del merchant: su CVU sale a nombre del descriptor. Un merchant inactive da
  // ConflictError con code MERCHANT_STATUS_CONFLICT.
  const payment = await client.payments.create(
    { amount: 15000, description: "Pedido #1042", merchant: first },
    { idempotencyKey: randomUUID() },
  );
  console.log(`Pago ${payment.id} (merchant ${payment.merchant}): ${payment.status}`);
  console.log(`Transferí $${payment.amount} al CVU ${payment.bank_transfer.cvu}`);
  console.log(`O pagá en ${payment.checkout_url}, antes de ${payment.expires_at}`);
} else {
  console.log("Pasá un nombre, un descriptor y un CUIT o CUIL, o el id de un merchant (mch_…).");
  process.exitCode = 1;
}
