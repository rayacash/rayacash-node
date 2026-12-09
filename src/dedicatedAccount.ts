import {
  type DedicatedAccountCreateParams,
  DedicatedAccountService,
} from "./dedicatedAccountService.ts";
import { RayaObject, resolveRequestor } from "./rayaObject.ts";
import { defaultRequestor, registerObjectClass } from "./registry.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";

/**
 * `active` (acepta transferencias) o `closed` (cerrada: las que lleguen las devolvemos). Es un
 * string abierto: pueden sumarse valores, así que no des por hecho que son solo estos dos.
 */
export type DedicatedAccountStatus = "active" | "closed" | (string & {});
/**
 * Quién (o qué) cerró una cuenta dedicada: vos (`account`), Raya (`raya`) o su único uso
 * (`single_use`: era de un solo uso y ya aceptamos su transferencia). Es un string abierto: pueden
 * sumarse valores.
 */
export type DedicatedAccountClosedBy = "account" | "raya" | "single_use" | (string & {});

function cvuOf(account: DedicatedAccount): string {
  const cvu: unknown = account.cvu;
  if (typeof cvu !== "string" || !cvu) {
    throw new RangeError("Esta DedicatedAccount no tiene cvu: no se puede cerrar.");
  }
  return cvu;
}

/**
 * Una cuenta dedicada: un CVU fijo, solo para un cliente que te paga. Toda transferencia que llega
 * a su CVU (o a su alias) mientras está `active` (y, si tiene `amount`, por exactamente ese monto)
 * la aceptamos: se suma a tu saldo como un cobro y te avisamos con
 * `dedicated_account.transfer_received`. Las demás las devolvemos a quien las hizo y te avisamos
 * con `dedicated_account.transfer_returned` (si una no se puede devolver, la resolvemos por
 * soporte). Si es de un solo uso (`single_use`), con la primera que aceptamos la cerramos sola.
 *
 * La identifica su `cvu`: no tiene `id`. Sus eventos (`dedicated_account.created` y
 * `dedicated_account.closed`) se deduplican por `event.id`.
 */
export class DedicatedAccount extends RayaObject {
  static override readonly OBJECT_NAME = "dedicated_account";
  static override readonly PLAIN_FIELDS: ReadonlySet<string> = new Set(["metadata"]);

  /** El CVU: 22 dígitos, siempre como string. Identifica a la cuenta y nunca se vuelve a usar. */
  declare cvu: string;
  declare object: "dedicated_account";
  /**
   * El alias del CVU, que generamos nosotros al crear la cuenta (no se puede elegir). `null` si no
   * pudimos registrarle uno: mostrá solo el CVU. No se libera al cerrar la cuenta.
   */
  declare alias: string | null;
  /**
   * El titular que ve quien transfiere: el nombre de tu negocio de Configuración › Negocio cuando
   * creaste la cuenta (`RAYA CASH` si no tenías uno o no lo pudimos usar en ese momento). No cambia
   * después.
   */
  declare holder_name: string;
  /** `active` o `closed` (string abierto: pueden sumarse valores). */
  declare status: DedicatedAccountStatus;
  /** El único monto que acepta, en pesos, o `null`: acepta cualquier monto. */
  declare amount: number | null;
  /**
   * `true` si es de un solo uso: con la primera transferencia que aceptamos, la cerramos sola
   * (`closed_by` en `single_use`). Nunca es `null`.
   */
  declare single_use: boolean;
  /** Siempre `"ARS"`. */
  declare currency: "ARS";
  declare description: string | null;
  /** Tu identificador del cliente. Vuelve también en los eventos de sus transferencias. */
  declare external_reference: string | null;
  /** Tus pares clave-valor (un objeto común). `{}` si no mandaste ninguno. */
  declare metadata: Record<string, string>;
  /** Fecha ISO 8601 en UTC, como `"2026-10-24T13:05:12Z"`. */
  declare created_at: string;
  /**
   * Cuándo se cerró (si se cerró por su único uso, cuándo aceptamos su transferencia); `null` si
   * está `active`.
   */
  declare closed_at: string | null;
  /**
   * Quién la cerró: `account` (vos), `raya` (nosotros) o `single_use` (era de un solo uso y ya
   * aceptamos su transferencia). `null` si está `active`. Es un string abierto: pueden sumarse
   * valores.
   */
  declare closed_by: DedicatedAccountClosedBy | null;

  /**
   * Cierra esta cuenta dedicada, con el cliente del SDK del que vino (o con la configuración
   * global, si la armaste a mano). Es definitivo. Devuelve la cuenta actualizada: este objeto no
   * cambia.
   */
  async close(options?: PostRequestOptions): Promise<DedicatedAccount> {
    const cvu = cvuOf(this);
    return new DedicatedAccountService(resolveRequestor(this)).close(cvu, options);
  }

  // --- Estilo global (DedicatedAccount.create/retrieve/close); ver DedicatedAccountService. ---

  /** Crea una cuenta dedicada con `config.apiKey` (tu clave secreta). Puede tardar hasta 45 s. */
  static async create(
    params?: DedicatedAccountCreateParams,
    options?: PostRequestOptions,
  ): Promise<DedicatedAccount> {
    return new DedicatedAccountService(defaultRequestor()).create(params, options);
  }

  static async retrieve(cvu: string, options?: RequestOptions): Promise<DedicatedAccount> {
    return new DedicatedAccountService(defaultRequestor()).retrieve(cvu, options);
  }

  /** Cierra una cuenta dedicada por su CVU: `DedicatedAccount.close(account.cvu)`. */
  static async close(cvu: string, options?: PostRequestOptions): Promise<DedicatedAccount> {
    return new DedicatedAccountService(defaultRequestor()).close(cvu, options);
  }
}

registerObjectClass("dedicated_account", DedicatedAccount);
