// @ts-check
// Conciliar una transferencia: con el COELSA ID del comprobante que te mandó quien te transfirió,
// te dice si ya la registramos (y en qué pago, depósito o cuenta dedicada), si la recibimos y el
// aviso está por llegar, si llegó y ningún pago la tomó (normalmente se la devolvemos a quien la
// hizo) o si no hay una transferencia a tu cuenta con ese COELSA ID. El COELSA ID tiene 22 letras
// y números; los espacios y las minúsculas no importan.
//
// Solo lee (POST /v1/reconciliations): no acredita ni devuelve nada. Va con la clave secreta de tu
// cuenta (raya_sk_live_…): con una clave de prueba responde SANDBOX_NOT_SUPPORTED.
//
//   RAYA_SECRET_KEY=raya_sk_live_… node examples/conciliar-una-transferencia.mjs <COELSA ID>

import {
  APIError,
  DedicatedAccountTransfer,
  InvalidRequestError,
  Payment,
  RayaClient,
  Transfer,
} from "rayacash";

/**
 * El webhook que llega cuando nos avisan de una transferencia que ya recibimos.
 *
 * @param {string | null} destination
 */
function webhookFor(destination) {
  if (destination === "account") return "transfer.received";
  if (destination === "payment") {
    return "payment.succeeded (o payment.failed, si transfirieron de menos)";
  }
  if (destination === "dedicated_account") {
    return "dedicated_account.transfer_received (o dedicated_account.transfer_returned, si no la aceptamos)";
  }
  return "el webhook de la transferencia";
}

/**
 * Qué quiere decir el objeto de un `listed`, por su clase y su `status`: entregá solo con un pago
 * succeeded, un depósito completed o una transferencia a una cuenta dedicada received.
 *
 * @param {Payment | Transfer | DedicatedAccountTransfer | null} listed
 */
function describeListed(listed) {
  if (listed instanceof Payment) {
    return listed.status === "succeeded"
      ? `Es del pago ${listed.id}, succeeded: podés entregar.`
      : `Está registrada como un pago ${listed.status}: no suma a tu saldo.`;
  }
  if (listed instanceof Transfer) {
    return listed.status === "completed"
      ? `Es el depósito ${listed.id}: se sumaron ${listed.net_amount} a tu saldo.`
      : `Está registrada como un depósito ${listed.status}: no suma a tu saldo.`;
  }
  if (listed instanceof DedicatedAccountTransfer) {
    return listed.status === "received"
      ? `Llegó a la cuenta dedicada ${listed.dedicated_account}: la aceptamos y se sumó a tu saldo.`
      : `Está registrada como una transferencia ${listed.status} a la cuenta dedicada ` +
          `${listed.dedicated_account}: no suma a tu saldo.`;
  }
  // Registrada, pero sin un objeto en esta API (por ejemplo, un pago de la integración anterior).
  return "Está registrada, pero no tiene un objeto en esta API: no la des por cobrada; mirala en Transacciones, en el dashboard.";
}

/**
 * En qué está la devolución y qué hacer, por `returned.status` (un string abierto: puede llegar
 * otro). En ningún caso entregues nada: no suma a tu saldo.
 *
 * @param {{ status: string, returned_at: string | null } | null} returned
 */
function describeReturned(returned) {
  const payAgain = "si quien te pagó todavía te debe, pedile que vuelva a pagar";
  const support = "escribinos a soporte@raya.cash con el comprobante";
  switch (returned?.status) {
    case "returning":
      return `Se la estamos devolviendo: ${payAgain}.`;
    case "returned":
      return `Se la devolvimos el ${returned?.returned_at ?? "-"}: ${payAgain}.`;
    case "review":
      return `La estamos revisando antes de devolverla: ${support}.`;
    case "closed":
      return `No la devolvemos automáticamente: ${support}.`;
    default:
      return `La devolución está en ${returned?.status ?? "-"}: ${support}.`;
  }
}

const client = new RayaClient(); // lee RAYA_SECRET_KEY
const coelsaId = process.argv.slice(2).join(" ");

if (coelsaId.trim() === "") {
  console.log("Pasá el COELSA ID de la transferencia: está en el comprobante.");
  process.exitCode = 1;
} else {
  try {
    const reconciliation = await client.reconciliations.create({ coelsa_id: coelsaId });
    const { destination, listed, returned, status, transfer } = reconciliation;
    console.log(`COELSA ID ${reconciliation.coelsa_id}: ${status}`);
    if (status === "listed") {
      // Ya la registramos: listed es el objeto donde la ves, en su clase. Mirá su status.
      console.log(describeListed(listed));
    } else if (status === "received") {
      // Nunca entregues con received: esperá el webhook.
      console.log(`La recibimos (${transfer?.amount ?? "-"} el ${transfer?.created_at ?? "-"}).`);
      console.log(`El aviso está por llegar: esperá ${webhookFor(destination)}.`);
    } else if (status === "returned") {
      // Ningún pago la tomó y no suma a tu saldo: no entregues nada.
      console.log(
        `Llegó, pero ningún pago la tomó y no suma a tu saldo (motivo: ${returned?.reason ?? "-"}).`,
      );
      console.log(describeReturned(returned));
    } else if (status === "not_credited") {
      console.log(
        "No figura como acreditada: que quien la hizo lo consulte con su banco o billetera.",
      );
    } else if (status === "support") {
      console.log("Escribinos a soporte@raya.cash con el comprobante y la revisamos.");
    } else if (status === "not_found") {
      console.log("No hay una transferencia a tu cuenta con ese COELSA ID: revisá que esté bien.");
    }
  } catch (error) {
    if (error instanceof InvalidRequestError && error.param === "coelsa_id") {
      console.log(error.message); // por ejemplo, «coelsa_id tiene que tener 22 letras y números.»
      process.exitCode = 1;
    } else if (
      error instanceof APIError &&
      (error.code === "BANK_UNAVAILABLE" || error.code === "TEMPORARILY_UNAVAILABLE")
    ) {
      console.log("No pudimos consultarla: probá de nuevo en un rato.");
    } else {
      throw error;
    }
  }
}
