import type { ListObject } from "./listObject.ts";
import type { Payment } from "./payment.ts";
import {
  type PaymentLinkCreateParams,
  type PaymentLinkListParams,
  type PaymentLinkListPaymentsParams,
  PaymentLinkService,
  type PaymentLinkUpdateParams,
} from "./paymentLinkService.ts";
import { RayaObject, resolveRequestor } from "./rayaObject.ts";
import { defaultRequestor, registerObjectClass } from "./registry.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";

/** `active` o `inactive` (eliminado: su página no acepta pagos; lo podés volver a activar). */
export type PaymentLinkStatus = "active" | "inactive";

function paymentLinkIdOf(link: PaymentLink, problem: string): string {
  const id: unknown = link.id;
  if (typeof id !== "string" || !id) {
    throw new RangeError(`Este PaymentLink no tiene id: ${problem}.`);
  }
  return id;
}

/**
 * Un link de pago: una página nuestra (`checkout_url`) que compartís por donde quieras. Quien la
 * abre elige uno de sus `items` y cuántas unidades lleva, y paga por transferencia, con un CVU
 * exclusivo. El mismo link lo pueden usar varias personas.
 *
 * Cada pago es un `Payment`: te avisamos con los `payment.*` de siempre, y su `metadata` trae el
 * `id` del link en `payment_link`.
 */
export class PaymentLink extends RayaObject {
  static override readonly OBJECT_NAME = "payment_link";

  /** `plink_…` */
  declare id: string;
  declare object: "payment_link";
  /**
   * `active` (se puede pagar, salvo que esté `sold_out` o que tu negocio se quede sin nombre
   * comercial aprobado) o `inactive` (no acepta pagos). Pueden sumarse valores.
   */
  declare status: PaymentLinkStatus;
  /** Cómo se llama en tu dashboard. En uno de monto abierto, el concepto que ve quien paga. */
  declare title: string;
  /**
   * La página del link: es lo que compartís. Está siempre y no cambia nunca, tampoco si lo eliminás
   * y lo volvés a activar.
   */
  declare checkout_url: string;
  /** `true` si quien paga elige el monto: `items` es `[]`. */
  declare open_amount: boolean;
  /** Lo que se puede pagar: quien abre el link elige uno. `[]` si es de monto abierto. */
  declare items: PaymentLink.Item[];
  /** Siempre `"ARS"`. */
  declare currency: "ARS";
  /** La promoción (un 3x2), o `null` si no tiene. */
  declare promotion: PaymentLink.Promotion | null;
  /** `true` si es una suscripción mensual: cada persona que paga queda suscripta. */
  declare recurring: boolean;
  /** Cuántas unidades puede llevar quien paga, como máximo. */
  declare max_quantity: number;
  /** Cuántas veces se puede pagar (sin contar las cuotas), o `null` si no tiene tope. */
  declare max_payments: number | null;
  /**
   * Qué datos le pedimos a quien paga; las claves están siempre. Los datos los ves en Negocios ›
   * Links de pago, en el dashboard: no llegan por la API ni por los webhooks.
   */
  declare collect: PaymentLink.Collect;
  /** Qué ve quien paga cuando se acredita el pago. */
  declare after_payment: PaymentLink.AfterPayment;
  /**
   * `true` si llegó a `max_payments`: no se puede pagar. Cuentan los pagos cobrados (también los
   * que reembolsaste) y los que están en curso: si uno no se paga a tiempo, libera su lugar.
   */
  declare sold_out: boolean;
  /** Cuántos pagos cobró, con las cuotas de las suscripciones y sin los reembolsados. */
  declare paid_count: number;
  /** Cuánto suman esos pagos, en pesos, sin descontar comisiones. */
  declare paid_amount: number;
  /** Fecha ISO 8601 en UTC, como `"2026-12-23T15:04:05Z"`. */
  declare created_at: string;
  /** Cuándo lo eliminaste, o `null` si está `active`. */
  declare deactivated_at: string | null;

  /**
   * Cambia este link (con `status: "active"`, vuelve a activar uno eliminado), con el cliente del
   * SDK del que vino (o con la configuración global, si lo armaste a mano). Devuelve el link
   * actualizado: este objeto no cambia.
   */
  async update(
    params: PaymentLinkUpdateParams,
    options?: PostRequestOptions,
  ): Promise<PaymentLink> {
    const id = paymentLinkIdOf(this, "no se puede actualizar");
    return new PaymentLinkService(resolveRequestor(this)).update(id, params, options);
  }

  /**
   * Elimina este link: queda `inactive` y su página deja de aceptar pagos. Devuelve el link
   * actualizado: este objeto no cambia.
   */
  async delete(options?: RequestOptions): Promise<PaymentLink> {
    const id = paymentLinkIdOf(this, "no se puede eliminar");
    return new PaymentLinkService(resolveRequestor(this)).delete(id, options);
  }

  /** Los pagos de este link, del más nuevo al más viejo: una página de `Payment`. */
  async listPayments(
    params?: PaymentLinkListPaymentsParams,
    options?: RequestOptions,
  ): Promise<ListObject<Payment>> {
    const id = paymentLinkIdOf(this, "no se pueden listar sus pagos");
    return new PaymentLinkService(resolveRequestor(this)).listPayments(id, params, options);
  }

  // --- Estilo global (PaymentLink.create/retrieve/list/update/…); ver PaymentLinkService. ---

  /** Crea un link de pago con `config.apiKey` (tu clave secreta). */
  static async create(
    params: PaymentLinkCreateParams,
    options?: PostRequestOptions,
  ): Promise<PaymentLink> {
    return new PaymentLinkService(defaultRequestor()).create(params, options);
  }

  static async retrieve(paymentLinkId: string, options?: RequestOptions): Promise<PaymentLink> {
    return new PaymentLinkService(defaultRequestor()).retrieve(paymentLinkId, options);
  }

  static async list(
    params?: PaymentLinkListParams,
    options?: RequestOptions,
  ): Promise<ListObject<PaymentLink>> {
    return new PaymentLinkService(defaultRequestor()).list(params, options);
  }

  /** Cambia un link por id: `PaymentLink.update(link.id, { title: "Remeras" })`. */
  static async update(
    paymentLinkId: string,
    params: PaymentLinkUpdateParams,
    options?: PostRequestOptions,
  ): Promise<PaymentLink> {
    return new PaymentLinkService(defaultRequestor()).update(paymentLinkId, params, options);
  }

  /** Elimina un link por id: `PaymentLink.delete(link.id)`. */
  static async delete(paymentLinkId: string, options?: RequestOptions): Promise<PaymentLink> {
    return new PaymentLinkService(defaultRequestor()).delete(paymentLinkId, options);
  }

  /** Los pagos de un link por id: `PaymentLink.listPayments(link.id, { status: "succeeded" })`. */
  static async listPayments(
    paymentLinkId: string,
    params?: PaymentLinkListPaymentsParams,
    options?: RequestOptions,
  ): Promise<ListObject<Payment>> {
    return new PaymentLinkService(defaultRequestor()).listPayments(paymentLinkId, params, options);
  }
}

export declare namespace PaymentLink {
  /** Lo que se puede pagar en un link. */
  interface Item {
    /** `lit_…`: el que trae `metadata.item` en cada pago de este ítem. */
    id: string;
    /** El `id` de su producto (`prod_…`), o `null` si es un ítem suelto. */
    product: string | null;
    name: string;
    description: string | null;
    /** El precio de una unidad, en pesos. */
    unit_price: number;
    /** La imagen de su producto en nuestro CDN, o `null` (un ítem suelto no lleva). */
    image_url: string | null;
  }

  /** «Llevá `buy`, pagá `pay`»: 3 y 2 es un 3x2. */
  interface Promotion {
    name: string;
    buy: number;
    pay: number;
  }

  /** Qué datos le pedimos a quien paga. */
  interface Collect {
    email: boolean;
    dni: boolean;
    /** El DNI de cada persona, si lleva varias unidades. */
    dni_each: boolean;
    phone: boolean;
    address: boolean;
  }

  /** Qué ve quien paga cuando se acredita el pago. */
  interface AfterPayment {
    /** `message` (un mensaje) o `redirect` (un botón para continuar a tu sitio). */
    type: "message" | "redirect";
    /** Tu mensaje. Si es `null` con `type` en `message`, mostramos «¡Gracias por tu pago!». */
    message: string | null;
    /** A dónde lleva el botón, con `type` en `redirect`; si no, `null`. */
    url: string | null;
  }
}

registerObjectClass("payment_link", PaymentLink);
