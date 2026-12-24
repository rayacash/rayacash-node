import {
  type Amount,
  canonicalAmount,
  checkParams,
  encodeQuery,
  isPlainObject,
  pathId,
  typeName,
} from "./encoding.ts";
import type { ListObject } from "./listObject.ts";
import type { Payment, PaymentStatus } from "./payment.ts";
import type { PaymentLink, PaymentLinkStatus } from "./paymentLink.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";
import type { APIRequestor } from "./requestor.ts";

/** Un ítem con un producto tuyo: el nombre, el precio y la imagen salen de ahí. */
export interface PaymentLinkProductItemParams {
  /** El `id` de un producto `active` (`prod_…`). Cada producto va una sola vez en un link. */
  product: string;
  /** No va: es el del producto. */
  name?: null;
  /** No va: es el del producto. */
  unit_price?: null;
  /** No va: es la del producto. */
  description?: null;
}

/** Un ítem suelto: queda solo en ese link (no crea un producto) y no lleva imagen. */
export interface PaymentLinkCustomItemParams {
  /** No va: un ítem suelto no es de un producto. */
  product?: null;
  /** Qué es, en una línea: de 1 a 120 caracteres. Lo ve quien paga. */
  name: string;
  /** El precio en pesos, hasta 2 decimales: `48500`, `"48500.50"` o un `Decimal`. */
  unit_price: Amount;
  /** Hasta 500 caracteres, en una o varias líneas. La ve quien paga. */
  description?: string | null;
}

/**
 * Un ítem de un link: un producto tuyo (`{ product: "prod_…" }`) o un ítem suelto
 * (`{ name: "Pedido 1042", unit_price: 48500.5 }`), nunca las dos cosas.
 */
export type PaymentLinkItemParams = PaymentLinkProductItemParams | PaymentLinkCustomItemParams;

/** «Llevá `buy`, pagá `pay`»: `{ buy: 3, pay: 2 }` es un 3x2. */
export interface PaymentLinkPromotionParams {
  /** Cuántas unidades se lleva: de 2 a 10, y no más que `max_quantity`. */
  buy: number;
  /** Cuántas paga: de 1 a una menos que `buy`. */
  pay: number;
  /** Cómo se llama, en una línea (de 1 a 60 caracteres). Sin él, «3x2». */
  name?: string | null;
}

/**
 * Qué datos le pedimos a quien paga. Los ves en Negocios › Links de pago, en el dashboard: no
 * llegan por la API ni por los webhooks.
 */
export interface PaymentLinkCollectParams {
  /** Su email, para mandarle el comprobante. En un link `recurring` va siempre. */
  email?: boolean | null;
  /** Su DNI. */
  dni?: boolean | null;
  /** Si lleva varias unidades, el DNI de cada persona. Pide también `dni` en `true`. */
  dni_each?: boolean | null;
  /** Su teléfono. */
  phone?: boolean | null;
  /** Su dirección, en Argentina. */
  address?: boolean | null;
}

/** Cuando se acredita el pago, ve un mensaje. */
export interface PaymentLinkAfterPaymentMessageParams {
  type: "message";
  /** Hasta 500 caracteres. Sin él, «¡Gracias por tu pago!». */
  message?: string | null;
  /** No va: solo con `type: "redirect"`. */
  url?: null;
}

/** Cuando se acredita el pago, ve un botón para continuar a tu sitio (no lo redirigimos solo). */
export interface PaymentLinkAfterPaymentRedirectParams {
  type: "redirect";
  /** A dónde lleva el botón: una URL `https://` (hasta 2048 caracteres). La usamos tal cual. */
  url: string;
  /** No va: solo con `type: "message"`. */
  message?: null;
}

/**
 * Qué ve quien paga cuando se acredita el pago: un mensaje (`{ type: "message", message }`) o un
 * botón para continuar a tu sitio (`{ type: "redirect", url }`).
 */
export type PaymentLinkAfterPaymentParams =
  | PaymentLinkAfterPaymentMessageParams
  | PaymentLinkAfterPaymentRedirectParams;

export interface PaymentLinkCreateParams {
  /**
   * De 1 a 20 ítems: quien paga elige uno. Cada uno es un producto tuyo (`{ product }`) o un ítem
   * suelto (`{ name, unit_price }`). Obligatorio, salvo con `open_amount: true`. La página del link
   * es pública: no pongas datos personales de tu cliente en `name` ni en `description`.
   */
  items?: PaymentLinkItemParams[] | null;
  /**
   * Cómo se llama en tu dashboard, en una línea: de 1 a 120 caracteres. Sin él, el nombre del ítem
   * (con varios, «A y N más»). No pongas nada interno: puede verse en la vista previa al compartir
   * el link. Con `open_amount: true` es obligatorio: es el concepto que ve quien paga.
   */
  title?: string | null;
  /**
   * `true`: quien paga elige el monto. No lleva `items`, `promotion`, `recurring` ni
   * `collect.dni_each`, y se paga de a una unidad. Por defecto, `false`.
   */
  open_amount?: boolean | null;
  /** «Llevá `buy`, pagá `pay`»: `{ buy: 3, pay: 2 }` es un 3x2. */
  promotion?: PaymentLinkPromotionParams | null;
  /**
   * `true`: es una suscripción mensual. A cada persona que paga le mandamos todos los meses un email
   * para pagar la cuota, que es otra transferencia (por eso siempre pide el email). Por defecto,
   * `false`.
   */
  recurring?: boolean | null;
  /** Cuántas unidades puede llevar quien paga: de 1 a 10 (por defecto, 10; 1 si es de monto abierto). */
  max_quantity?: number | null;
  /**
   * Cuántas veces se puede pagar: de 1 a 100000. Cuando llega, el link queda `sold_out`. Sin él, no
   * tiene tope. En una suscripción, las cuotas no cuentan.
   */
  max_payments?: number | null;
  /** Qué datos le pedimos a quien paga (por defecto, ninguno): los ves en Negocios › Links de pago. */
  collect?: PaymentLinkCollectParams | null;
  /** Qué ve quien paga cuando se acredita el pago. Sin él, «¡Gracias por tu pago!». */
  after_payment?: PaymentLinkAfterPaymentParams | null;
}

export interface PaymentLinkUpdateParams {
  /** El `title` nuevo (de 1 a 120 caracteres, en una línea). Sin él, no cambia. */
  title?: string | null;
  /** De 1 a 10, y no menos que el `buy` de su promoción. Sin él, no cambia. */
  max_quantity?: number | null;
  /** El tope nuevo, de 1 a 100000. Con `""` se lo sacás; sin él (o en `null`), no cambia. */
  max_payments?: number | "" | null;
  /**
   * Cambian solo las claves que mandás. Si apagás `dni`, se apaga `dni_each`. En un link `recurring`,
   * `email` queda siempre en `true`.
   */
  collect?: PaymentLinkCollectParams | null;
  /** Se reemplaza entero. Sin él, no cambia. */
  after_payment?: PaymentLinkAfterPaymentParams | null;
  /**
   * `active` vuelve a activar un link eliminado, con la misma `checkout_url`; `inactive` lo
   * desactiva, como `delete`. Sin él, no cambia.
   */
  status?: PaymentLinkStatus | null;
}

export interface PaymentLinkListParams {
  /** `active` o `inactive`. Sin él, los dos. */
  status?: PaymentLinkStatus | null;
  /** De 1 a 100 por página (por defecto, 20). */
  limit?: number | null;
  /** El `next_cursor` de la página anterior. */
  cursor?: string | null;
}

export interface PaymentLinkListPaymentsParams {
  /** `pending`, `succeeded`, `expired`, `failed` o `refunded`. Sin él, todos. */
  status?: PaymentStatus | null;
  /** De 1 a 100 por página (por defecto, 20). */
  limit?: number | null;
  /** El `next_cursor` de la página anterior. */
  cursor?: string | null;
}

const PATH = "/v1/payment_links";
const OBJECT = "payment_link";
// El espejo de la API: en ese orden viajan el body, lo que va adentro y la query.
const CREATE_PARAMS = [
  "items",
  "title",
  "open_amount",
  "promotion",
  "recurring",
  "max_quantity",
  "max_payments",
  "collect",
  "after_payment",
] as const;
const UPDATE_PARAMS = [
  "title",
  "max_quantity",
  "max_payments",
  "collect",
  "after_payment",
  "status",
] as const;
const LIST_PARAMS = ["status", "limit", "cursor"] as const;
const ITEM_PARAMS = ["product", "name", "unit_price", "description"] as const;
const PROMOTION_PARAMS = ["buy", "pay", "name"] as const;
const COLLECT_PARAMS = ["email", "dni", "dni_each", "phone", "address"] as const;
const AFTER_PAYMENT_PARAMS = ["type", "message", "url"] as const;

/** Un objeto anidado con solo lo que vino, en el orden de la API: un `null` no viaja, un `""` sí. */
function present(
  names: readonly string[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const name of names) {
    const value = values[name];
    if (value !== undefined && value !== null) result[name] = value;
  }
  return result;
}

/** `promotion`, `collect` o `after_payment`, si vino: un objeto con solo sus claves. */
function nestedBody(
  name: string,
  value: unknown,
  allowed: readonly string[],
): Record<string, unknown> | undefined {
  if (value === undefined || value === null) return undefined;
  if (!isPlainObject(value)) {
    throw new TypeError(
      `${name} tiene que ser un objeto { ${allowed.join(", ")} }, no ${typeName(value)}.`,
    );
  }
  return present(allowed, checkParams(name, value, allowed));
}

/** El `id` de un producto o un ítem suelto. Qué forma tiene (una, y solo una) lo valida la API. */
function itemBody(item: unknown, name: string): Record<string, unknown> {
  if (!isPlainObject(item)) {
    throw new TypeError(
      `${name} tiene que ser un objeto { product } o { name, unit_price, description }, no ${typeName(item)}.`,
    );
  }
  const values = checkParams(name, item, ITEM_PARAMS);
  const { product, unit_price: price } = values;
  if (product !== undefined && product !== null && typeof product !== "string") {
    // El id, no el Product entero.
    throw new TypeError(
      `${name}.product tiene que ser un string con el id de un producto (prod_…), no ${typeName(product)}.`,
    );
  }
  return present(ITEM_PARAMS, {
    ...values,
    unit_price:
      price === undefined || price === null
        ? undefined
        : canonicalAmount(price, `${name}.unit_price`),
  });
}

function itemsBody(items: unknown): Record<string, unknown>[] | undefined {
  if (items === undefined || items === null) return undefined;
  if (!Array.isArray(items)) {
    throw new TypeError(
      'items tiene que ser una lista de ítems, como [{ product: "prod_…" }] o ' +
        `[{ name: "Pedido 1042", unit_price: 48500.5 }], no ${typeName(items)}.`,
    );
  }
  return items.map((item: unknown, index) => itemBody(item, `items[${index}]`));
}

/**
 * El body en el orden de la API. Acá, solo lo que nunca puede andar: una lista o un objeto que no lo
 * son, una clave desconocida, un `product` que no es un string y un `unit_price` que no es un monto.
 * Los largos, los rangos y qué va con qué los valida la API, con el campo en `data.field`.
 */
function createBody(params: unknown): Record<string, unknown> {
  const values = checkParams("paymentLinks.create", params, CREATE_PARAMS);
  return {
    items: itemsBody(values.items),
    title: values.title,
    open_amount: values.open_amount,
    promotion: nestedBody("promotion", values.promotion, PROMOTION_PARAMS),
    recurring: values.recurring,
    max_quantity: values.max_quantity,
    max_payments: values.max_payments,
    collect: nestedBody("collect", values.collect, COLLECT_PARAMS),
    after_payment: nestedBody("after_payment", values.after_payment, AFTER_PAYMENT_PARAMS),
  };
}

/** Lo que vino, en el orden de la API: `{}` no cambia nada y un `""` viaja (saca el tope). */
function updateBody(params: unknown): Record<string, unknown> {
  const values = checkParams("paymentLinks.update", params, UPDATE_PARAMS);
  return {
    title: values.title,
    max_quantity: values.max_quantity,
    max_payments: values.max_payments,
    collect: nestedBody("collect", values.collect, COLLECT_PARAMS),
    after_payment: nestedBody("after_payment", values.after_payment, AFTER_PAYMENT_PARAMS),
    status: values.status,
  };
}

function linkPath(paymentLinkId: string): string {
  return `${PATH}/${pathId("paymentLinkId", paymentLinkId)}`;
}

/** La query de las dos listas: las dos llevan `status`, `limit` y `cursor`. */
function listQuery(method: string, params: unknown): Record<string, string> {
  const values = checkParams(method, params, LIST_PARAMS);
  return encodeQuery(Object.fromEntries(LIST_PARAMS.map((name) => [name, values[name]])));
}

/**
 * `client.paymentLinks`: links de pago, una página nuestra (`checkout_url`) que compartís y donde
 * tus clientes eligen y pagan por transferencia. Va con tu clave secreta y solo en tu cuenta real:
 * en un sandbox da `PermissionDeniedError` con `code === "SANDBOX_NOT_SUPPORTED"`.
 */
export class PaymentLinkService {
  readonly #requestor: APIRequestor;

  constructor(requestor: APIRequestor) {
    this.#requestor = requestor;
  }

  /**
   * Crea un link de pago (`POST /v1/payment_links`): compartí su `checkout_url`. Quien la abre
   * elige un ítem y cuántas unidades lleva, y paga por transferencia. El mismo link lo pueden usar
   * varias personas; para uno por pedido, mandá un ítem suelto con el total, `max_quantity: 1` y
   * `max_payments: 1`.
   *
   * Cada pago del link es un `Payment`: te avisamos con `payment.succeeded`, y su `metadata` trae
   * el `id` del link en `payment_link`.
   *
   * La página es pública: cualquiera que tenga la URL ve el nombre, la descripción y el precio, y los
   * buscadores la pueden mostrar. No pongas datos personales de tu cliente.
   *
   * Si te falta configurar tu negocio o tu nombre comercial, da `PermissionDeniedError` con `code`
   * en `MERCHANT_NOT_CONFIGURED` o `BUSINESS_NAME_REQUIRED`. Un producto que no existe da
   * `NotFoundError` con `code === "PRODUCT_NOT_FOUND"` y uno archivado, `ConflictError` con
   * `code === "PRODUCT_ARCHIVED"`: cuál es viene en `error.data.field` (`items[0].product`). Si
   * llegaste al máximo de links activos, `UnprocessableEntityError` con
   * `code === "LIMIT_EXCEEDED"` y `error.data.limit` en `payment_links`.
   *
   * La `idempotencyKey` es opcional pero recomendada: guardala con el pedido y reusala si
   * reintentás. Si no la pasás, generamos una que protege los reintentos de esta llamada.
   */
  async create(
    params: PaymentLinkCreateParams,
    options?: PostRequestOptions,
  ): Promise<PaymentLink> {
    const body = createBody(params);
    return (await this.#requestor.request("POST", PATH, { body }, options, OBJECT)) as PaymentLink;
  }

  /**
   * Un link de tu cuenta (`GET /v1/payment_links/:id`), también uno eliminado o uno que creaste en
   * el dashboard, en Negocios › Links de pago. Si no existe o no es tuyo, da `NotFoundError` con
   * `code === "PAYMENT_LINK_NOT_FOUND"`.
   */
  async retrieve(paymentLinkId: string, options?: RequestOptions): Promise<PaymentLink> {
    const path = linkPath(paymentLinkId);
    return (await this.#requestor.request("GET", path, {}, options, OBJECT)) as PaymentLink;
  }

  /**
   * Tus links, del más nuevo al más viejo (`GET /v1/payment_links`), también los que creaste en el
   * dashboard.
   *
   * Devuelve una página. Para recorrer todas: `for await (const l of page.autoPagingIter())`.
   */
  async list(
    params?: PaymentLinkListParams,
    options?: RequestOptions,
  ): Promise<ListObject<PaymentLink>> {
    const query = listQuery("paymentLinks.list", params);
    const page = await this.#requestor.requestList(PATH, query, options);
    return page as ListObject<PaymentLink>;
  }

  /**
   * Cambia un link (`POST /v1/payment_links/:id`): solo lo que mandás. De `collect` cambian solo
   * las claves que vienen, `after_payment` se reemplaza entero y con `max_payments: ""` le sacás el
   * tope. Con `status: "active"` volvés a activar uno eliminado, con la misma `checkout_url`: pide
   * lo mismo que crear uno (tu negocio configurado, tu nombre comercial y no haber llegado al máximo
   * de links activos), con los mismos errores.
   *
   * `items`, `promotion`, `recurring` y `open_amount` no se cambian: creá un link nuevo.
   */
  async update(
    paymentLinkId: string,
    params: PaymentLinkUpdateParams,
    options?: PostRequestOptions,
  ): Promise<PaymentLink> {
    const path = linkPath(paymentLinkId);
    const body = updateBody(params);
    return (await this.#requestor.request("POST", path, { body }, options, OBJECT)) as PaymentLink;
  }

  /**
   * Elimina un link (`DELETE /v1/payment_links/:id`): queda `inactive` y su página deja de aceptar
   * pagos en el momento. Sus pagos quedan, y los que ya estaban en curso se acreditan igual. Las
   * suscripciones que ya tiene siguen: para frenarlas, dalas de baja en el dashboard. Devuelve el
   * link: lo volvés a activar con `update(id, { status: "active" })`.
   *
   * No lleva `idempotencyKey`: es idempotente, así que eliminar uno `inactive` lo devuelve igual.
   */
  async delete(paymentLinkId: string, options?: RequestOptions): Promise<PaymentLink> {
    const path = linkPath(paymentLinkId);
    return (await this.#requestor.request("DELETE", path, {}, options, OBJECT)) as PaymentLink;
  }

  /**
   * Los pagos de un link, del más nuevo al más viejo (`GET /v1/payment_links/:id/payments`),
   * también las cuotas de sus suscripciones. Son los mismos `Payment` de siempre: los reembolsás
   * con `payment.refund()`. Vienen también los que esperan la transferencia (`pending`) y los que no
   * se pagaron a tiempo o canceló quien iba a pagar (`expired`; si lo canceló y su transferencia
   * llega igual antes de `expires_at`, pasa a `succeeded`): para ver solo lo que cobraste, pedí
   * `status: "succeeded"`. Los datos que pediste en `collect` no vienen: los ves en Negocios › Links
   * de pago.
   *
   * Devuelve una página. Para recorrer todas: `for await (const p of page.autoPagingIter())`.
   */
  async listPayments(
    paymentLinkId: string,
    params?: PaymentLinkListPaymentsParams,
    options?: RequestOptions,
  ): Promise<ListObject<Payment>> {
    const path = `${linkPath(paymentLinkId)}/payments`;
    const query = listQuery("paymentLinks.listPayments", params);
    const page = await this.#requestor.requestList(path, query, options);
    return page as ListObject<Payment>;
  }
}
