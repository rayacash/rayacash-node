import { checkParams, encodeQuery, pathId, typeName } from "./encoding.ts";
import type { ListObject } from "./listObject.ts";
import type { Merchant, MerchantStatus } from "./merchant.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";
import type { APIRequestor } from "./requestor.ts";

export interface MerchantCreateParams {
  /**
   * El nombre de la empresa (o de la persona) para la que cobrás, en una línea: de 2 a 120
   * caracteres. Es para vos: quien paga ve el `descriptor`.
   */
  name: string;
  /**
   * El nombre que ve quien paga, en su banco o billetera y en la página de pago: el titular del CVU
   * de cada pago con este merchant. De 3 a 40 caracteres (letras, números, espacios y `. & -`), con
   * al menos una letra y sin números de 6 cifras o más. Lo guardamos en mayúsculas y sin tildes, y
   * lo verificamos con el banco antes de crear el merchant.
   */
  descriptor: string;
  /** Su CUIT o CUIL: 11 dígitos, sin guiones, siempre como string. No puede ser el de tu cuenta. */
  tax_id: string;
}

export interface MerchantUpdateParams {
  /** El nombre nuevo (de 2 a 120 caracteres, en una línea). Sin él, no cambia. */
  name?: string | null;
  /**
   * El descriptor nuevo, con las mismas reglas que al crear. Si cambia, lo verificamos con el banco:
   * los pagos nuevos salen con él y los que ya creaste conservan su CVU. Sin él, no cambia.
   */
  descriptor?: string | null;
}

export interface MerchantListParams {
  /** `active` o `inactive`. Sin él, los dos. */
  status?: MerchantStatus | null;
  /** De 1 a 100 por página (por defecto, 20). */
  limit?: number | null;
  /** El `next_cursor` de la página anterior. */
  cursor?: string | null;
}

const PATH = "/v1/payments/merchants";
const OBJECT = "merchant";
// El espejo de la API (publicapi/merchant_params.py): en ese orden viajan el body y la query. La
// lista no filtra por tax_id: sería un dato personal en la URL.
const CREATE_PARAMS = ["name", "descriptor", "tax_id"] as const;
const UPDATE_PARAMS = ["name", "descriptor"] as const;
const LIST_PARAMS = ["status", "limit", "cursor"] as const;

/** Qué va en cada parámetro, para el `TypeError` de uno que no es un string. */
const WHAT: Record<(typeof CREATE_PARAMS)[number], string> = {
  name: "el nombre del merchant",
  descriptor: "el descriptor del merchant (el nombre que ve quien paga)",
  tax_id: 'el CUIT o CUIL del merchant, 11 dígitos sin guiones (como "30715986423")',
};

/** Un string, o un `TypeError` que dice qué va (el formato lo valida la API). */
function requireString(name: (typeof CREATE_PARAMS)[number], value: unknown): string {
  if (typeof value !== "string") {
    throw new TypeError(
      `${name} tiene que ser un string con ${WHAT[name]}, no ${typeName(value)}.`,
    );
  }
  return value;
}

/**
 * El body en el orden de la API. Acá, solo lo que nunca puede andar: un `name`, un `descriptor` o
 * un `tax_id` que no son strings. Los largos, los caracteres del descriptor, los términos
 * reservados y el CUIT o CUIL los valida la API, con el campo en `data.field`.
 */
function createBody(params: unknown): Record<string, unknown> {
  const values = checkParams("payments.merchants.create", params, CREATE_PARAMS);
  return {
    name: requireString("name", values.name),
    descriptor: requireString("descriptor", values.descriptor),
    tax_id: requireString("tax_id", values.tax_id),
  };
}

/** Lo que vino de `name` y `descriptor` (strings), en el orden de la API: `{}` no cambia nada. */
function updateBody(params: unknown): Record<string, unknown> {
  const values = checkParams("payments.merchants.update", params, UPDATE_PARAMS);
  for (const name of UPDATE_PARAMS) {
    if (values[name] !== undefined && values[name] !== null) requireString(name, values[name]);
  }
  return { name: values.name, descriptor: values.descriptor };
}

function merchantPath(merchantId: string, action = ""): string {
  return `${PATH}/${pathId("merchantId", merchantId)}${action}`;
}

/**
 * `client.payments.merchants`: las empresas (o personas) en cuyo nombre cobrás. El CVU de cada pago
 * que creás con `merchant` sale a nombre de su descriptor, y la plata se acredita en tu cuenta. Va
 * con tu clave secreta, también la de prueba de un sandbox.
 */
export class MerchantService {
  readonly #requestor: APIRequestor;

  constructor(requestor: APIRequestor) {
    this.#requestor = requestor;
  }

  /**
   * Crea un merchant con su nombre, su descriptor y su CUIT o CUIL (`POST /v1/payments/merchants`).
   * Antes verificamos el descriptor con el banco, así que puede tardar hasta 45 s (el timeout por
   * defecto, 65 s, alcanza). Vuelve `201` con `status: "active"` y el descriptor como lo registró
   * el banco: en mayúsculas y sin tildes.
   *
   * Si el banco no acepta el descriptor, no se crea nada y da `UnprocessableEntityError` con
   * `code === "DESCRIPTOR_REJECTED"`: probá con otro. Si el banco no responde, `APIError` con
   * `code === "BANK_UNAVAILABLE"` y `retryAfter` en 120: el SDK no reintenta solo y no se creó
   * nada. Cada alta cuenta para un tope diario (`RateLimitError` con `error.data.limit` en
   * `daily`).
   *
   * La `idempotencyKey` es opcional pero recomendada: guardala con el alta y reusala si
   * reintentás. Si no la pasás, generamos una que protege los reintentos de esta llamada.
   */
  async create(params: MerchantCreateParams, options?: PostRequestOptions): Promise<Merchant> {
    const body = createBody(params);
    return (await this.#requestor.request("POST", PATH, { body }, options, OBJECT)) as Merchant;
  }

  /**
   * Un merchant de tu cuenta (`GET /v1/payments/merchants/:id`). Si no existe o no es tuyo, da
   * `NotFoundError` con `code === "MERCHANT_NOT_FOUND"`.
   */
  async retrieve(merchantId: string, options?: RequestOptions): Promise<Merchant> {
    const path = merchantPath(merchantId);
    return (await this.#requestor.request("GET", path, {}, options, OBJECT)) as Merchant;
  }

  /**
   * Tus merchants, del más nuevo al más viejo (`GET /v1/payments/merchants`). No filtra por
   * `tax_id`: sería un dato personal en la URL.
   *
   * Devuelve una página. Para recorrer todas: `for await (const m of page.autoPagingIter())`.
   */
  async list(params?: MerchantListParams, options?: RequestOptions): Promise<ListObject<Merchant>> {
    const values = checkParams("payments.merchants.list", params, LIST_PARAMS);
    const query = encodeQuery(Object.fromEntries(LIST_PARAMS.map((name) => [name, values[name]])));
    const page = await this.#requestor.requestList(PATH, query, options);
    return page as ListObject<Merchant>;
  }

  /**
   * Cambia el nombre o el descriptor de un merchant (`POST /v1/payments/merchants/:id`). Un
   * descriptor nuevo lo verificamos con el banco, como al crear (hasta 45 s,
   * `DESCRIPTOR_REJECTED` o `BANK_UNAVAILABLE`, y entonces no cambia nada): los pagos nuevos salen
   * con él y los que ya creaste conservan su CVU. Sin cambios, lo devuelve igual. Un merchant
   * `inactive` da `ConflictError` con `code === "MERCHANT_STATUS_CONFLICT"`.
   */
  async update(
    merchantId: string,
    params: MerchantUpdateParams,
    options?: PostRequestOptions,
  ): Promise<Merchant> {
    const path = merchantPath(merchantId);
    const body = updateBody(params);
    return (await this.#requestor.request("POST", path, { body }, options, OBJECT)) as Merchant;
  }

  /**
   * Desactiva un merchant (`POST /v1/payments/merchants/:id/deactivate`, sin body): queda
   * `inactive`, con `deactivated_by` en `account`, y crear un pago con él da `ConflictError` con
   * `code === "MERCHANT_STATUS_CONFLICT"`. Los pagos que ya creaste siguen andando. Desactivar uno
   * `inactive` lo devuelve igual.
   */
  async deactivate(merchantId: string, options?: PostRequestOptions): Promise<Merchant> {
    return this.#action(merchantId, "/deactivate", options);
  }

  /**
   * Reactiva un merchant que desactivaste vos (`POST /v1/payments/merchants/:id/reactivate`, sin
   * body). Reactivar uno `active` lo devuelve igual. Si lo desactivamos nosotros
   * (`deactivated_by` en `raya`), o si su descriptor ya no se puede usar, da `ConflictError` con
   * `code === "MERCHANT_STATUS_CONFLICT"`: escribinos a soporte@raya.cash.
   */
  async reactivate(merchantId: string, options?: PostRequestOptions): Promise<Merchant> {
    return this.#action(merchantId, "/reactivate", options);
  }

  async #action(
    merchantId: string,
    action: string,
    options: PostRequestOptions | undefined,
  ): Promise<Merchant> {
    const path = merchantPath(merchantId, action);
    return (await this.#requestor.request("POST", path, {}, options, OBJECT)) as Merchant;
  }
}
