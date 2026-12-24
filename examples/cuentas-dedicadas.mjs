// @ts-check
// Cuentas dedicadas: un CVU fijo para cada cliente que te paga. Con «crear», crea una cuenta que
// acepta cualquier monto o, con un monto, solo ese monto; con un CVU, muestra su cuenta; con un CVU
// y «cerrar», la cierra. Lo que llega a cada CVU te lo avisamos con los webhooks
// dedicated_account.transfer_received y dedicated_account.transfer_returned (mirá
// examples/webhook-express.mjs). Si tu cuenta todavía no tiene las cuentas dedicadas habilitadas,
// la API responde API_NOT_ENABLED: escribinos a soporte@raya.cash.
//
// ATENCIÓN: crea un CVU real. «crear» da de alta un CVU de verdad, que acepta transferencias hasta
// que cerrás la cuenta, y «cerrar» es definitivo. El CVU y su alias no se reusan, salvo que tu
// negocio tenga vencimiento: después de expires_at pueden pasar a otra cuenta tuya, así que no
// cierres por su CVU una que ya venció (cerrarías la que hoy lo tiene).
//
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/cuentas-dedicadas.mjs crear [monto]
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/cuentas-dedicadas.mjs <cvu>
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/cuentas-dedicadas.mjs <cvu> cerrar

import { randomUUID } from "node:crypto";
import { APIError, NotFoundError, RayaClient } from "rayacash";

const client = new RayaClient(); // lee RAYA_SECRET_KEY
const [first, second, ...rest] = process.argv.slice(2);

if (first === "crear" && rest.length === 0) {
  // En tu sistema: generá la clave y guardala con tu cliente ANTES de llamar, y reusala si
  // reintentás: así un reintento (incluso después de un corte) no crea otra cuenta. Crearla puede
  // tardar hasta 45 s.
  try {
    const account = await client.dedicatedAccounts.create(
      {
        amount: second, // opcional: sin amount, la cuenta acepta cualquier monto
        description: "Cuenta del cliente 8812",
        external_reference: "cliente-8812", // tu id del cliente, nunca datos personales
        metadata: { cliente_id: "8812" },
      },
      { idempotencyKey: randomUUID() },
    );
    console.log(`Cuenta ${account.cvu}: ${account.status}`);
    console.log(`Alias: ${account.alias ?? "sin alias (mostrá solo el CVU)"}`);
    console.log(`Quien transfiere ve como titular a ${account.holder_name}.`);
    console.log(`Acepta: ${account.amount ?? "cualquier monto"}`);
  } catch (error) {
    if (error instanceof APIError && error.code === "BANK_UNAVAILABLE") {
      // No se creó nada y el SDK no reintenta solo: error.retryAfter dice cuándo probar de nuevo.
      console.log(`No pudimos darte el CVU: probá de nuevo en ${error.retryAfter ?? 120} s.`);
    } else {
      throw error;
    }
  }
} else if (first && first !== "crear" && (second === undefined || second === "cerrar")) {
  // El CVU va siempre como texto: como número perdería los ceros de adelante.
  try {
    const account =
      second === "cerrar"
        ? await client.dedicatedAccounts.close(first, { idempotencyKey: randomUUID() })
        : await client.dedicatedAccounts.retrieve(first);
    console.log(`Cuenta ${account.cvu} (alias ${account.alias ?? "-"}): ${account.status}`);
    console.log(`Tu referencia: ${account.external_reference ?? "-"}`);
    if (account.status === "closed") {
      console.log(`Cerrada el ${account.closed_at} por ${account.closed_by}.`);
      console.log("Las transferencias que lleguen a su CVU las devolvemos a quien las hizo.");
    }
  } catch (error) {
    if (error instanceof NotFoundError && error.code === "DEDICATED_ACCOUNT_NOT_FOUND") {
      console.log("No encontramos esa cuenta dedicada: revisá el CVU.");
    } else {
      throw error;
    }
  }
} else {
  console.log("Pasá «crear» (y, si querés, un monto), un CVU, o un CVU y «cerrar».");
  process.exitCode = 1;
}
