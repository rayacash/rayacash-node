import { RayaObject } from "./rayaObject.ts";
import { registerObjectClass } from "./registry.ts";

/**
 * `received` (la aceptamos y se sumó a tu saldo) o `returned` (la devolvimos a quien la hizo). Es
 * un string abierto: pueden sumarse valores.
 */
export type DedicatedAccountTransferStatus = "received" | "returned" | (string & {});
/**
 * Por qué devolvimos una transferencia: `amount_mismatch` (otro monto que el de la cuenta),
 * `account_closed` (la cuenta estaba cerrada), `account_unavailable` (tu cuenta de Raya no podía
 * recibir en ese momento) o `amount_not_supported` (más de 99999999.99 o un importe que no pudimos
 * leer). Es un string abierto: pueden sumarse valores.
 */
export type DedicatedAccountTransferReturnReason =
  | "amount_mismatch"
  | "account_closed"
  | "account_unavailable"
  | "amount_not_supported"
  | (string & {});

/**
 * Una transferencia a una cuenta dedicada: llega en los webhooks
 * `dedicated_account.transfer_received` (la aceptamos: se sumó a tu saldo como un cobro) y
 * `dedicated_account.transfer_returned` (la devolvimos a quien la hizo), y en el `listed` de una
 * conciliación (`client.reconciliations.create`, desde la 1.7.0).
 *
 * La API no tiene un endpoint para leerlas por su `id` ni para listarlas: los webhooks son el
 * registro de lo que aceptamos y devolvemos. Guardalas por su `id` (`dat_…`), que es la clave para
 * deduplicar: el mismo evento puede llegar más de una vez. No aparecen en
 * `client.transfers.list()` ni emiten `transfer.*` ni `payment.*`. Si alguien te dice que
 * transfirió a una cuenta dedicada y no tenés su evento, consultala con
 * `client.reconciliations.create`; si no la encontramos, escribinos a soporte@raya.cash con el
 * CVU, la fecha y el monto.
 */
export class DedicatedAccountTransfer extends RayaObject {
  static override readonly OBJECT_NAME = "dedicated_account.transfer";
  static override readonly PLAIN_FIELDS: ReadonlySet<string> = new Set(["metadata"]);

  /** `dat_…`: la clave para deduplicar. */
  declare id: string;
  declare object: "dedicated_account.transfer";
  /** El CVU de la cuenta dedicada a la que llegó (22 dígitos). */
  declare dedicated_account: string;
  /** `received` o `returned` (string abierto: pueden sumarse valores). */
  declare status: DedicatedAccountTransferStatus;
  /** Lo que llegó, en pesos. `null` solo si no pudimos leer el importe. */
  declare amount: number | null;
  /** Siempre `"ARS"`. */
  declare currency: "ARS";
  /**
   * Quién transfirió, con los datos que informa su entidad (`null` si no los tenemos). Son datos
   * personales: no los escribas en logs.
   */
  declare payer: DedicatedAccountTransfer.Payer | null;
  /** El identificador de la transferencia en la red; `null` si vino desde una cuenta de Raya. */
  declare reference: string | null;
  /** El `external_reference` de la cuenta dedicada, que no cambia nunca. */
  declare external_reference: string | null;
  /** La `metadata` de la cuenta dedicada (un objeto común), que no cambia nunca. */
  declare metadata: Record<string, string>;
  /** Por qué la devolvimos; `null` si la aceptamos. */
  declare return_reason: DedicatedAccountTransferReturnReason | null;
  /** Cuándo la procesamos (ISO 8601 en UTC). */
  declare created_at: string;
  /** Cuándo salió la devolución; `null` si no la devolvimos. */
  declare returned_at: string | null;
}

export declare namespace DedicatedAccountTransfer {
  /** Quién transfirió, con los datos que informa su entidad: cada uno puede ser `null`. */
  interface Payer {
    name: string | null;
    /** Su CUIT o CUIL. */
    tax_id: string | null;
    /** El CBU o CVU de origen: si la devolvemos, la plata vuelve acá. */
    account: string | null;
  }
}

// "dedicated_account.transfer", con el punto: el registro es por el valor entero de `object`.
registerObjectClass("dedicated_account.transfer", DedicatedAccountTransfer);
