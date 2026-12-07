import {
  type Amount,
  canonicalAmount,
  checkParams,
  isPlainObject,
  pathId,
  typeName,
} from "./encoding.ts";
import { MerchantService } from "./merchantService.ts";
import type { Payment } from "./payment.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";
import type { APIRequestor } from "./requestor.ts";

export interface PaymentCreateParams {
  /**
   * Pesos, hasta 2 decimales, entre 0.01 y 99999999.99: `15000`, `"15000.50"` o un `Decimal`. Sin
   * él (o en `null`), el pago es de monto abierto: quien paga transfiere el monto que quiera y ese
   * es el monto del pago. `0` no es monto abierto: la API lo rechaza con `PARAMETER_INVALID`.
   */
  amount?: Amount | null;
  /** Qué se vendió (hasta 255 caracteres). */
  description?: string | null;
  /** Tu identificador, como el número de pedido. */
  external_reference?: string | null;
  /** A dónde vuelve quien paga desde `checkout_url`. */
  return_url?: string | null;
  /** Hasta 20 pares clave-valor de texto. */
  metadata?: Record<string, string> | null;
  /**
   * El `id` de uno de tus merchants (`mch_…`), para cobrar en su nombre: el CVU del pago sale a
   * nombre de su descriptor. Tiene que estar `active`. Ver `client.payments.merchants`.
   */
  merchant?: string | null;
}

// El espejo de publicapi/payment_params.py de la API (FIELDS): en ese orden viaja el body.
const CREATE_PARAMS = [
  "amount",
  "description",
  "external_reference",
  "return_url",
  "metadata",
  "merchant",
] as const;

function createBody(params: unknown): Record<string, unknown> {
  const values = checkParams("payments.create", params, CREATE_PARAMS);
  const metadata = values.metadata;
  if (metadata !== undefined && metadata !== null && !isPlainObject(metadata)) {
    throw new TypeError(
      'metadata tiene que ser un objeto de string a string, como { cliente_id: "8812" }.',
    );
  }
  // El id, no el Merchant entero. Su formato (mch_ y 24 letras y números) lo valida la API.
  const merchant = values.merchant;
  if (merchant !== undefined && merchant !== null && typeof merchant !== "string") {
    throw new TypeError(
      `merchant tiene que ser un string con el id de un merchant (mch_…), no ${typeName(merchant)}.`,
    );
  }
  // Sin amount (o en null), un pago de monto abierto: amount no viaja y el body puede quedar en {},
  // que la API toma igual que {"amount": null}. El null se resuelve acá y no en canonicalAmount,
  // que lo sigue rechazando: la comparten transferencias, payouts, facturas y Raya PSP, donde el
  // monto es obligatorio. Un 0 viaja tal cual (no es monto abierto) y lo rechaza la API.
  const amount = values.amount;
  return {
    amount: amount === undefined || amount === null ? undefined : canonicalAmount(amount),
    description: values.description,
    external_reference: values.external_reference,
    return_url: values.return_url,
    metadata,
    merchant,
  };
}

function refundPath(paymentId: string): string {
  return `/v1/payments/${pathId("paymentId", paymentId)}/refund`;
}

/** `client.payments`: cobrar por transferencia con un CVU exclusivo por pago. */
export class PaymentService {
  /**
   * `client.payments.merchants.create/retrieve/list/update/deactivate/reactivate`: las empresas en
   * cuyo nombre cobrás (el CVU de cada pago sale a nombre de su descriptor).
   */
  readonly merchants: MerchantService;
  readonly #requestor: APIRequestor;

  constructor(requestor: APIRequestor) {
    this.#requestor = requestor;
    this.merchants = new MerchantService(requestor);
  }

  /**
   * Crea un pago `pending` con un CVU y un alias exclusivos (`POST /v1/payments`).
   *
   * Mostrale a quien paga `bank_transfer.cvu` y `bank_transfer.alias`, o mandalo a `checkout_url`.
   * Te avisamos con `payment.succeeded` cuando llega la transferencia. Puede tardar hasta 40 s si
   * damos de alta un CVU nuevo (el timeout por defecto es de 65 s).
   *
   * Con `merchant` (el `id` de uno de tus merchants), el CVU sale a nombre de su descriptor (si en
   * ese momento no hay uno, a nombre de tu negocio o de Raya Cash) y el pago lo trae en
   * `payment.merchant`. Uno que no existe da `NotFoundError` con `code === "MERCHANT_NOT_FOUND"` (y
   * `error.param` en `merchant`); uno `inactive`, `ConflictError` con
   * `code === "MERCHANT_STATUS_CONFLICT"`.
   *
   * Sin `amount` (o con `amount: null`), el pago es de monto abierto: quien paga transfiere el
   * monto que quiera, la primera transferencia lo deja `succeeded` (nunca falla por monto) y lo
   * que llegó es su monto. Hasta entonces `payment.amount` es `null`; después, es igual a
   * `amount_received`. Como cualquier monto lo paga, mirá `amount_received` antes de entregar.
   * Para pedirlo, nunca mandes `amount: 0`: da `InvalidRequestError` con
   * `code === "PARAMETER_INVALID"`.
   *
   * La `idempotencyKey` es opcional pero recomendada: guardala con el pedido y reusala si
   * reintentás. Si no la pasás, generamos una que protege los reintentos de esta llamada.
   */
  async create(params: PaymentCreateParams, options?: PostRequestOptions): Promise<Payment> {
    const body = createBody(params);
    return (await this.#requestor.request(
      "POST",
      "/v1/payments",
      { body },
      options,
      "payment",
    )) as Payment;
  }

  /** Un pago de tu negocio (`GET /v1/payments/:id`). */
  async retrieve(paymentId: string, options?: RequestOptions): Promise<Payment> {
    const path = `/v1/payments/${pathId("paymentId", paymentId)}`;
    return (await this.#requestor.request("GET", path, {}, options, "payment")) as Payment;
  }

  /**
   * Devuelve todo lo recibido a la cuenta desde la que se pagó (`POST /v1/payments/:id/refund`).
   *
   * Solo pagos `succeeded`, hasta 30 días después de `paid_at`. Es total: no hay reembolsos
   * parciales. Si la confirmación tarda, sale `APIError` con `code === "BANK_UNAVAILABLE"`:
   * reintentá más tarde con la misma `idempotencyKey` (nunca se manda dos veces) o esperá el
   * webhook `payment.refunded`.
   */
  async refund(paymentId: string, options?: PostRequestOptions): Promise<Payment> {
    return (await this.#requestor.request(
      "POST",
      refundPath(paymentId),
      {},
      options,
      "payment",
    )) as Payment;
  }
}
