import type { DedicatedAccount } from "./dedicatedAccount.ts";
import { type Amount, canonicalAmount, checkParams, isPlainObject, pathId } from "./encoding.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";
import type { APIRequestor } from "./requestor.ts";

export interface DedicatedAccountCreateParams {
  /**
   * El alias que querés para el CVU: de 6 a 20 caracteres (letras sin tildes ni ñ, números, punto
   * o guion), que empieza y termina con una letra o un número. Lo guardamos en minúsculas. Sin él
   * (o en `null`), generamos uno. Si no está disponible, la API responde `ALIAS_UNAVAILABLE`:
   * probá con otro.
   */
  alias?: string | null;
  /**
   * El único monto que acepta la cuenta, en pesos, hasta 2 decimales, entre 0.01 y 99999999.99:
   * `45000`, `"45000.50"` o un `Decimal`. Una transferencia por otro monto la devolvemos a quien
   * la hizo. Sin él (o en `null`), la cuenta acepta cualquier monto.
   */
  amount?: Amount | null;
  /**
   * Con `true`, la cuenta es de un solo uso: acepta una sola transferencia. Con la primera que
   * aceptamos (si tiene `amount`, la primera por exactamente ese monto) la cerramos sola, con
   * `closed_by` en `single_use`. Sin él (o en `null` o `false`), no se cierra sola: sigue
   * aceptando las que cumplen sus reglas (como `amount`) hasta que se cierra.
   */
  single_use?: boolean | null;
  /** Para vos (hasta 255 caracteres): vuelve en la cuenta. */
  description?: string | null;
  /**
   * Tu identificador del cliente (hasta 255 caracteres, en una línea): vuelve en la cuenta y en
   * los eventos de sus transferencias.
   */
  external_reference?: string | null;
  /** Hasta 20 pares clave-valor de texto: vuelven en la cuenta y en los eventos de sus transferencias. */
  metadata?: Record<string, string> | null;
}

const PATH = "/v1/dedicated_accounts";
const OBJECT = "dedicated_account";
// El espejo de la API: en ese orden viaja el body. Todos son opcionales.
const CREATE_PARAMS = [
  "alias",
  "amount",
  "single_use",
  "description",
  "external_reference",
  "metadata",
] as const;

/**
 * El body en el orden de la API, solo con lo que vino. Acá, solo lo que nunca puede andar: una
 * `metadata` que no es un objeto y un `amount` que no es un monto. El formato del alias, que
 * `single_use` sea `true` o `false`, los largos y el rango del monto los valida la API, con el
 * campo en `data.field`.
 */
function createBody(params: unknown): Record<string, unknown> {
  const values = checkParams("dedicatedAccounts.create", params, CREATE_PARAMS);
  const metadata = values.metadata;
  if (metadata !== undefined && metadata !== null && !isPlainObject(metadata)) {
    throw new TypeError(
      'metadata tiene que ser un objeto de string a string, como { cliente_id: "8812" }.',
    );
  }
  // Sin amount (o en null), la cuenta acepta cualquier monto: amount no viaja y, si no vino nada
  // más, el body es {}.
  const amount = values.amount;
  // single_use viaja como vino, también en false; en null no viaja, como los demás.
  return {
    alias: values.alias,
    amount: amount === undefined || amount === null ? undefined : canonicalAmount(amount),
    single_use: values.single_use,
    description: values.description,
    external_reference: values.external_reference,
    metadata,
  };
}

/** La ruta de una cuenta: el CVU va como string (como número perdería los ceros de adelante). */
function accountPath(cvu: string, action = ""): string {
  return `${PATH}/${pathId("cvu", cvu)}${action}`;
}

/**
 * `client.dedicatedAccounts`: un CVU fijo para cada cliente que te paga. Lo que llega a su CVU se
 * suma a tu saldo como un cobro y te lo avisamos por webhook. Va con tu clave secreta, solo en tu
 * cuenta real: con una clave de prueba, la API responde `SANDBOX_NOT_SUPPORTED`.
 */
export class DedicatedAccountService {
  readonly #requestor: APIRequestor;

  constructor(requestor: APIRequestor) {
    this.#requestor = requestor;
  }

  /**
   * Crea una cuenta dedicada (`POST /v1/dedicated_accounts`): un CVU solo para esa cuenta, con un
   * alias (el que pediste o uno que generamos; si no pediste uno y no pudimos registrarlo, `alias`
   * es `null`). Vuelve `201` con `status: "active"`. Puede tardar hasta 45 s (el timeout por
   * defecto, 65 s, alcanza).
   *
   * Con `amount`, acepta solo transferencias por exactamente ese monto: una por otro monto la
   * devolvemos a quien la hizo. Sin él, acepta cualquier monto.
   *
   * Con `single_use: true`, acepta una sola transferencia: con la primera que aceptamos la cerramos
   * sola (`closed_by` en `single_use`) y te llegan `dedicated_account.transfer_received` y
   * `dedicated_account.closed`, en cualquier orden. Las que no aceptamos no la usan.
   *
   * Necesita tu negocio configurado y con su nombre comercial aprobado: si no,
   * `PermissionDeniedError` con `code === "MERCHANT_NOT_CONFIGURED"` o, si solo falta el nombre
   * comercial, `code === "BUSINESS_NAME_REQUIRED"`.
   *
   * Si el alias que pediste no está disponible, da `UnprocessableEntityError` con
   * `code === "ALIAS_UNAVAILABLE"`: probá con otro. Si no pudimos darte el CVU, `APIError` con
   * `code === "BANK_UNAVAILABLE"` y `retryAfter` en 120: no se creó nada y el SDK no reintenta
   * solo. Cada alta que intentás, también las que no se crearon, suma a un tope por día (al
   * llegar, `RateLimitError` con `error.data.limit` en `daily`). Si tu cuenta todavía no tiene las
   * cuentas dedicadas habilitadas, `PermissionDeniedError` con `code === "API_NOT_ENABLED"`:
   * escribinos a soporte@raya.cash.
   *
   * La `idempotencyKey` es opcional pero recomendada: guardala con tu cliente y reusala si
   * reintentás. Si no la pasás, generamos una que protege los reintentos de esta llamada. Si no
   * te llegó la respuesta o dio `INTERNAL_ERROR`, la cuenta puede haberse creado: reintentá con
   * la misma clave (la que usó el SDK queda en `error.idempotencyKey`), nunca con otra, y si se
   * creó te la devolvemos.
   */
  async create(
    params?: DedicatedAccountCreateParams,
    options?: PostRequestOptions,
  ): Promise<DedicatedAccount> {
    const body = createBody(params);
    return (await this.#requestor.request(
      "POST",
      PATH,
      { body },
      options,
      OBJECT,
    )) as DedicatedAccount;
  }

  /**
   * Una cuenta dedicada tuya, por su CVU (`GET /v1/dedicated_accounts/:cvu`). Si no existe o no es
   * tuya, da `NotFoundError` con `code === "DEDICATED_ACCOUNT_NOT_FOUND"`.
   */
  async retrieve(cvu: string, options?: RequestOptions): Promise<DedicatedAccount> {
    const path = accountPath(cvu);
    return (await this.#requestor.request("GET", path, {}, options, OBJECT)) as DedicatedAccount;
  }

  /**
   * Cierra una cuenta dedicada (`POST /v1/dedicated_accounts/:cvu/close`, sin body): queda
   * `closed`, con `closed_by` en `account`, y las transferencias que lleguen después las
   * devolvemos a quien las hizo. Es definitivo. Cerrar una cuenta ya cerrada (también una de un
   * solo uso que ya se usó) la devuelve igual.
   *
   * El CVU y su alias no se reusan, tampoco después de cerrarla, salvo que tu negocio tenga
   * vencimiento: después de `expires_at` pueden pasar a otra cuenta tuya. Si ya venció, no la
   * cierres por su CVU: cerrarías la que hoy lo tiene.
   *
   * La `idempotencyKey` es opcional pero recomendada. Si no la pasás, generamos una que protege
   * los reintentos de esta llamada.
   */
  async close(cvu: string, options?: PostRequestOptions): Promise<DedicatedAccount> {
    const path = accountPath(cvu, "/close");
    return (await this.#requestor.request("POST", path, {}, options, OBJECT)) as DedicatedAccount;
  }
}
