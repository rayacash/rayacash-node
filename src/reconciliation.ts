import type { DedicatedAccountTransfer } from "./dedicatedAccountTransfer.ts";
import type { Payment } from "./payment.ts";
import { RayaObject } from "./rayaObject.ts";
import { type ReconciliationCreateParams, ReconciliationService } from "./reconciliationService.ts";
import { defaultRequestor, registerObjectClass } from "./registry.ts";
import type { RequestOptions } from "./requestOptions.ts";
import type { Transfer } from "./transfer.ts";

/**
 * Qué pasó con la transferencia: `listed` (ya la registramos: está en tus movimientos, en el objeto
 * de `listed`), `received` (la recibimos y el aviso está por llegar), `returned` (llegó, pero
 * ningún pago la tomó y no suma a tu saldo; normalmente se la devolvemos a quien la hizo),
 * `not_credited` (no figura como acreditada), `support` (es para tu cuenta, pero la tenemos que
 * revisar) o `not_found` (no hay una transferencia a tu cuenta con ese COELSA ID). Es un string
 * abierto: pueden sumarse valores, así que no des por hecho que son solo estos seis.
 */
export type ReconciliationStatus =
  | "listed"
  | "received"
  | "returned"
  | "not_credited"
  | "support"
  | "not_found"
  | (string & {});
/**
 * A qué CVU llegó (es un string abierto: pueden sumarse valores):
 *
 * - `account`: tu CVU: un depósito en tu cuenta (o, ya registrada, una transferencia al CVU de un
 *   cliente tuyo de Raya PSP).
 * - `payment`: el CVU de un pago tuyo: de la API, de un link de pago, de Raya.js o de Raya Connect
 *   a tu nombre.
 * - `dedicated_account`: el de una cuenta dedicada.
 */
export type ReconciliationDestination = "account" | "payment" | "dedicated_account" | (string & {});
/**
 * En qué está la devolución (es un string abierto: pueden sumarse valores):
 *
 * - `returning`: se la estamos devolviendo.
 * - `returned`: se la devolvimos (`returned_at` dice cuándo).
 * - `review`: la estamos revisando antes de devolverla.
 * - `closed`: no la devolvemos automáticamente: si tenés dudas, escribinos a soporte@raya.cash.
 */
export type ReconciliationReturnStatus =
  | "returning"
  | "returned"
  | "review"
  | "closed"
  | (string & {});
/**
 * Por qué no la tomó el pago de ese CVU: `no_payment` (no esperaba ningún pago), `expired_unpaid`
 * (el pago ya había vencido), `canceled`, `paid`, `failed` o `refunded` (el pago ya estaba
 * cancelado, pagado, fallido o reembolsado). Es un string abierto: pueden sumarse valores.
 */
export type ReconciliationReturnReason =
  | "no_payment"
  | "expired_unpaid"
  | "canceled"
  | "paid"
  | "failed"
  | "refunded"
  | (string & {});

/**
 * Lo que sabemos de una transferencia que te hicieron, por su COELSA ID: si ya la registramos, si
 * la recibimos y el aviso está por llegar, si llegó y ningún pago la tomó (normalmente se la
 * devolvemos a quien la hizo) o si no existe. Lo devuelve `client.reconciliations.create`. Es solo
 * una consulta (no acredita ni devuelve nada) y no se guarda: no tiene `id`.
 *
 * Nunca entregues con `received`. En `listed`, mirá el `status` del objeto: entregá solo con un
 * `Payment` `succeeded`, un `Transfer` `completed` o una `DedicatedAccountTransfer` `received`.
 * `not_found` no distingue una transferencia que no existe de una que no es para tu cuenta.
 */
export class Reconciliation extends RayaObject {
  static override readonly OBJECT_NAME = "reconciliation";

  declare object: "reconciliation";
  /**
   * El COELSA ID que consultaste, sin espacios y en mayúsculas: 22 letras y números. Es el mismo
   * identificador que el `reference` de una `Transfer` o de una `DedicatedAccountTransfer`.
   */
  declare coelsa_id: string;
  /**
   * `listed`, `received`, `returned`, `not_credited`, `support` o `not_found` (string abierto:
   * pueden sumarse valores). Una `received` de hace más de 24 h llega como `support`.
   */
  declare status: ReconciliationStatus;
  /**
   * A qué CVU llegó (string abierto: pueden sumarse valores). `null` solo en `not_found`.
   *
   * - `account`: tu CVU: un depósito en tu cuenta (o, ya registrada, una transferencia al CVU de
   *   un cliente tuyo de Raya PSP).
   * - `payment`: el CVU de un pago tuyo: de la API, de un link de pago, de Raya.js o de Raya
   *   Connect a tu nombre.
   * - `dedicated_account`: el de una cuenta dedicada.
   */
  declare destination: ReconciliationDestination | null;
  /**
   * El CVU de la cuenta dedicada a la que llegó (22 dígitos) si `destination` es
   * `dedicated_account`, en cualquier `status`; si no, `null`.
   */
  declare dedicated_account: string | null;
  /**
   * Los datos de la transferencia (monto, fecha y quién la hizo), en `received`, `returned`,
   * `not_credited` y `support`. En `listed` y `not_found`, `null`.
   */
  declare transfer: Reconciliation.Transfer | null;
  /**
   * Solo en `listed`: el objeto en el que ya quedó registrada, con su clase (sale de su `object`).
   * Un `Payment` (como el de `payments.retrieve`), una `Transfer` (como la de
   * `transfers.retrieve`) o una `DedicatedAccountTransfer` (como la de los webhooks
   * `dedicated_account.*`). Mirá su `status` antes de entregar: un `Payment` `failed` o
   * `refunded`, o una `DedicatedAccountTransfer` `returned`, no suman a tu saldo.
   *
   * Puede ser `null` también en `listed`: lo que no tiene un objeto en esta API (por ejemplo, un
   * pago de la integración anterior, o una transferencia a una cuenta dedicada que no aceptamos y
   * todavía estamos devolviendo). Entonces no la des por cobrada: mirala en Transacciones, en el
   * dashboard. En los demás estados, `null`.
   */
  declare listed: Payment | Transfer | DedicatedAccountTransfer | null;
  /** Solo en `returned`: en qué está la devolución y por qué. En los demás estados, `null`. */
  declare returned: Reconciliation.Returned | null;

  // --- Estilo global (Reconciliation.create); ver ReconciliationService. ---

  /**
   * Consulta una transferencia por su COELSA ID con `config.apiKey` (tu clave secreta). Sin
   * Idempotency-Key: es solo una consulta.
   */
  static async create(
    params: ReconciliationCreateParams,
    options?: RequestOptions,
  ): Promise<Reconciliation> {
    return new ReconciliationService(defaultRequestor()).create(params, options);
  }
}

export declare namespace Reconciliation {
  /** La transferencia, como la informa la red: cada dato es `null` si no lo pudimos leer. */
  interface Transfer {
    /** Lo que transfirieron, en pesos. */
    amount: number | null;
    /** Cuándo la hicieron (ISO 8601 en UTC, como `"2026-10-24T14:10:52Z"`). */
    created_at: string | null;
    /** El titular de la cuenta de origen. Es un dato personal: no lo escribas en logs. */
    payer_name: string | null;
  }

  /**
   * En qué está la devolución a quien la hizo: normalmente se la devolvemos automáticamente, pero
   * no siempre (`closed`).
   */
  interface Returned {
    /**
     * `returning`, `returned`, `review` o `closed` (ver `ReconciliationReturnStatus`; string
     * abierto: pueden sumarse valores).
     */
    status: ReconciliationReturnStatus;
    /**
     * Por qué no la tomó el pago de ese CVU, o `null` si no lo sabemos. Siempre `null` si no llegó
     * al CVU de un pago (por ejemplo, en una cuenta dedicada).
     */
    reason: ReconciliationReturnReason | null;
    /** Cuándo se la devolvimos (ISO 8601 en UTC), solo si `status` es `returned`; si no, `null`. */
    returned_at: string | null;
  }
}

registerObjectClass("reconciliation", Reconciliation);
