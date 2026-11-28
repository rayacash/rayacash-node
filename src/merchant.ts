import type { ListObject } from "./listObject.ts";
import {
  type MerchantCreateParams,
  type MerchantListParams,
  MerchantService,
  type MerchantUpdateParams,
} from "./merchantService.ts";
import { RayaObject, resolveRequestor } from "./rayaObject.ts";
import { defaultRequestor, registerObjectClass } from "./registry.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";

/** `active` o `inactive` (desactivado: no acepta pagos nuevos). */
export type MerchantStatus = "active" | "inactive";
/** Quién desactivó un merchant: vos (`account`) o Raya (`raya`: solo lo reactivamos nosotros). */
export type MerchantDeactivatedBy = "account" | "raya";

function merchantIdOf(merchant: Merchant, action: string): string {
  const id: unknown = merchant.id;
  if (typeof id !== "string" || !id) {
    throw new RangeError(`Este Merchant no tiene id: no se puede ${action}.`);
  }
  return id;
}

/**
 * Un merchant: una empresa (o una persona) en cuyo nombre cobrás. Los pagos que creás con su `id`
 * en `merchant` salen con un CVU a nombre de su `descriptor`, que es lo que ve quien paga, y la
 * plata se acredita en tu cuenta, como cualquier pago.
 */
export class Merchant extends RayaObject {
  static override readonly OBJECT_NAME = "merchant";

  /** `mch_…` */
  declare id: string;
  declare object: "merchant";
  /** El nombre que le diste: es para vos (quien paga ve el `descriptor`). */
  declare name: string;
  /**
   * El titular del CVU de cada pago con este merchant, como lo registró el banco: hasta 40
   * caracteres, en mayúsculas y sin tildes. Es lo que ve quien paga.
   */
  declare descriptor: string;
  /** Su CUIT o CUIL: 11 dígitos, sin guiones. Puede ser un dato personal: no lo escribas en logs. */
  declare tax_id: string;
  /** `active` o `inactive` (pueden sumarse valores). Uno `inactive` no acepta pagos nuevos. */
  declare status: MerchantStatus;
  /**
   * Quién lo desactivó: `account` (vos) o `raya` (no lo podés reactivar ni actualizar). `null` si
   * está `active`.
   */
  declare deactivated_by: MerchantDeactivatedBy | null;
  /** Fecha ISO 8601 en UTC, como `"2026-11-27T14:00:00Z"`. */
  declare created_at: string;

  /**
   * Cambia el nombre o el descriptor de este merchant, con el cliente del SDK del que vino (o con
   * la configuración global, si lo armaste a mano). Devuelve el merchant actualizado: este objeto
   * no cambia.
   */
  async update(params: MerchantUpdateParams, options?: PostRequestOptions): Promise<Merchant> {
    const id = merchantIdOf(this, "actualizar");
    return new MerchantService(resolveRequestor(this)).update(id, params, options);
  }

  /** Desactiva este merchant. Devuelve el merchant actualizado: este objeto no cambia. */
  async deactivate(options?: PostRequestOptions): Promise<Merchant> {
    const id = merchantIdOf(this, "desactivar");
    return new MerchantService(resolveRequestor(this)).deactivate(id, options);
  }

  /** Reactiva este merchant. Devuelve el merchant actualizado: este objeto no cambia. */
  async reactivate(options?: PostRequestOptions): Promise<Merchant> {
    const id = merchantIdOf(this, "reactivar");
    return new MerchantService(resolveRequestor(this)).reactivate(id, options);
  }

  // --- Estilo global (Merchant.create/retrieve/list/update/…); ver MerchantService. ---

  /** Crea un merchant con `config.apiKey` (tu clave secreta). Puede tardar hasta 45 s. */
  static async create(
    params: MerchantCreateParams,
    options?: PostRequestOptions,
  ): Promise<Merchant> {
    return new MerchantService(defaultRequestor()).create(params, options);
  }

  static async retrieve(merchantId: string, options?: RequestOptions): Promise<Merchant> {
    return new MerchantService(defaultRequestor()).retrieve(merchantId, options);
  }

  static async list(
    params?: MerchantListParams,
    options?: RequestOptions,
  ): Promise<ListObject<Merchant>> {
    return new MerchantService(defaultRequestor()).list(params, options);
  }

  /** Cambia el nombre o el descriptor de un merchant por id: `Merchant.update(merchant.id, …)`. */
  static async update(
    merchantId: string,
    params: MerchantUpdateParams,
    options?: PostRequestOptions,
  ): Promise<Merchant> {
    return new MerchantService(defaultRequestor()).update(merchantId, params, options);
  }

  /** Desactiva un merchant por id: `Merchant.deactivate(merchant.id)`. */
  static async deactivate(merchantId: string, options?: PostRequestOptions): Promise<Merchant> {
    return new MerchantService(defaultRequestor()).deactivate(merchantId, options);
  }

  static async reactivate(merchantId: string, options?: PostRequestOptions): Promise<Merchant> {
    return new MerchantService(defaultRequestor()).reactivate(merchantId, options);
  }
}

registerObjectClass("merchant", Merchant);
