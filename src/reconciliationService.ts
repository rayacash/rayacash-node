import { checkParams, isPlainObject, typeName } from "./encoding.ts";
import type { Reconciliation } from "./reconciliation.ts";
import { type RequestOptions, validateOptions } from "./requestOptions.ts";
import type { APIRequestor } from "./requestor.ts";

export interface ReconciliationCreateParams {
  /**
   * El COELSA ID de una transferencia que te hicieron, siempre como string: está en el comprobante
   * (en algunos bancos figura como «Código de identificación») y tiene 22 letras y números. Los
   * espacios y las minúsculas no importan. El formato lo valida la API.
   */
  coelsa_id: string;
}

const PATH = "/v1/reconciliations";
const OBJECT = "reconciliation";
const METHOD = "reconciliations.create";
// El espejo de la API (publicapi/reconciliation_params.py): su único parámetro.
const CREATE_PARAMS = ["coelsa_id"] as const;

// La API no usa Idempotency-Key acá: es solo una consulta (no acredita ni devuelve nada), así que
// repetirla no cambia nada. Por eso no se acepta ni en los parámetros ni en las opciones, como en
// testHelpers.payments.simulateTransfer.
function noIdempotencyKey(key: string, where: string): string {
  return (
    `${METHOD} no acepta ${key} ${where}: no lleva Idempotency-Key, es solo una consulta (no ` +
    "acredita ni devuelve nada)."
  );
}

/**
 * El body: solo `coelsa_id`, como vino. Acá, solo lo que nunca puede andar: que falte o que no sea
 * un string. Los espacios, las minúsculas y el formato (22 letras y números) los resuelve la API,
 * con el campo en `data.field`.
 */
function createBody(params: unknown): Record<string, unknown> {
  if (isPlainObject(params)) {
    // Antes de checkParams, que diría que la idempotencyKey va en las opciones.
    for (const key of ["idempotencyKey", "idempotency_key"]) {
      if (Object.hasOwn(params, key)) {
        throw new TypeError(noIdempotencyKey(key, "entre los parámetros"));
      }
    }
  }
  const coelsaId = checkParams(METHOD, params, CREATE_PARAMS).coelsa_id;
  if (typeof coelsaId !== "string") {
    throw new TypeError(
      "coelsa_id tiene que ser un string con el COELSA ID de la transferencia (22 letras y " +
        `números, como "M8R2T5W1Z4C7F0H3K6N9PQ"), no ${typeName(coelsaId)}.`,
    );
  }
  return { coelsa_id: coelsaId };
}

function checkOptions(options: unknown): void {
  if ("idempotencyKey" in validateOptions(options)) {
    throw new RangeError(noIdempotencyKey("idempotencyKey", "en las opciones"));
  }
}

/**
 * `client.reconciliations`: consultar, por su COELSA ID, una transferencia que te hicieron. Va con
 * la clave secreta de tu cuenta (`raya_sk_live_…`): con una clave de prueba, la API responde
 * `SANDBOX_NOT_SUPPORTED`.
 */
export class ReconciliationService {
  readonly #requestor: APIRequestor;

  constructor(requestor: APIRequestor) {
    this.#requestor = requestor;
  }

  /**
   * Consulta una transferencia que te hicieron, por su COELSA ID (`POST /v1/reconciliations`): si
   * ya la registramos (`listed`, con el `Payment`, la `Transfer` o la `DedicatedAccountTransfer` en
   * `listed`), si la recibimos y el aviso está por llegar (`received`), si llegó y ningún pago la
   * tomó (`returned`: normalmente se la devolvemos a quien la hizo), si no figura como acreditada
   * (`not_credited`), si la tenemos que revisar (`support`) o si no hay una transferencia a tu
   * cuenta con ese COELSA ID (`not_found`). Vuelve `200` con la `Reconciliation`, también en
   * `not_found`. Es solo una consulta: no acredita ni devuelve nada.
   *
   * Nunca entregues con `received`: esperá el webhook. En `listed`, mirá el `status` del objeto:
   * entregá solo con un `Payment` `succeeded`, un `Transfer` `completed` o una
   * `DedicatedAccountTransfer` `received`.
   *
   * El COELSA ID viaja en el body, como lo pasaste: los espacios y las minúsculas no importan. Si no
   * es un string, da `TypeError` sin mandar nada. El formato lo valida la API: uno que no tiene 22
   * letras y números (o el de una transferencia simulada en un sandbox, o uno que parece un CBU, un
   * CVU o un número de operación) da `InvalidRequestError` con `code === "PARAMETER_INVALID"` y
   * `error.param` en `coelsa_id`.
   *
   * Si no pudimos consultarla, da `APIError` con `code === "BANK_UNAVAILABLE"` o
   * `code === "TEMPORARILY_UNAVAILABLE"`: probá de nuevo en un rato. Con una clave de prueba, da
   * `PermissionDeniedError` con `code === "SANDBOX_NOT_SUPPORTED"`.
   *
   * No lleva Idempotency-Key (ni acepta `idempotencyKey`): consultar de nuevo no cambia nada.
   */
  async create(
    params: ReconciliationCreateParams,
    options?: RequestOptions,
  ): Promise<Reconciliation> {
    const body = createBody(params);
    checkOptions(options);
    return (await this.#requestor.request(
      "POST",
      PATH,
      { body, idempotent: false },
      options,
      OBJECT,
    )) as Reconciliation;
  }
}
