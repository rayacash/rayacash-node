import { type Amount, canonicalAmount, checkParams, encodeQuery, pathId } from "./encoding.ts";
import type { ListObject } from "./listObject.ts";
import type { Product, ProductStatus } from "./product.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";
import type { APIRequestor } from "./requestor.ts";

export interface ProductCreateParams {
  /** El nombre, en una línea: de 1 a 120 caracteres. Lo ve quien paga. */
  name: string;
  /** El precio en pesos, hasta 2 decimales: `15000`, `"15000.50"` o un `Decimal`. */
  unit_price: Amount;
  /** Hasta 500 caracteres, en una o varias líneas. La ve quien paga. */
  description?: string | null;
  /**
   * La imagen: una URL `https://` pública de un JPG o un PNG (hasta 2048 caracteres). La copiamos a
   * nuestro CDN en segundo plano: hasta que termina, el producto trae `image_url` en `null`.
   */
  image_url?: string | null;
}

export interface ProductUpdateParams {
  /** El nombre nuevo (de 1 a 120 caracteres, en una línea). Sin él, no cambia. */
  name?: string | null;
  /** El precio nuevo, en pesos. Sin él, no cambia. */
  unit_price?: Amount | null;
  /** La descripción nueva. Con `""` la borrás; sin ella (o en `null`), no cambia. */
  description?: string | null;
  /**
   * La URL `https://` de la imagen nueva: hasta que la procesamos, queda la anterior. Con `""` la
   * borrás; sin ella (o en `null`), no cambia.
   */
  image_url?: string | null;
  /** `archived` lo archiva y `active` lo vuelve a activar. Sin él, no cambia. */
  status?: ProductStatus | null;
}

export interface ProductListParams {
  /** `active` o `archived`. Sin él, los dos. */
  status?: ProductStatus | null;
  /** De 1 a 100 por página (por defecto, 20). */
  limit?: number | null;
  /** El `next_cursor` de la página anterior. */
  cursor?: string | null;
}

const PATH = "/v1/products";
const OBJECT = "product";
// El espejo de la API: en ese orden viajan el body y la query.
const CREATE_PARAMS = ["name", "unit_price", "description", "image_url"] as const;
const UPDATE_PARAMS = ["name", "unit_price", "description", "image_url", "status"] as const;
const LIST_PARAMS = ["status", "limit", "cursor"] as const;

/**
 * El body en el orden de la API. Acá, solo lo que nunca puede andar: un `unit_price` que no es un
 * monto. El nombre, la descripción, la imagen y los rangos los valida la API, con el campo en
 * `data.field`.
 */
function createBody(params: unknown): Record<string, unknown> {
  const values = checkParams("products.create", params, CREATE_PARAMS);
  return {
    name: values.name,
    unit_price: canonicalAmount(values.unit_price, "unit_price"),
    description: values.description,
    image_url: values.image_url,
  };
}

/** Lo que vino, en el orden de la API: `{}` no cambia nada y un `""` viaja (borra el valor). */
function updateBody(params: unknown): Record<string, unknown> {
  const values = checkParams("products.update", params, UPDATE_PARAMS);
  const price = values.unit_price;
  return {
    name: values.name,
    unit_price:
      price === undefined || price === null ? undefined : canonicalAmount(price, "unit_price"),
    description: values.description,
    image_url: values.image_url,
    status: values.status,
  };
}

function productPath(productId: string): string {
  return `${PATH}/${pathId("productId", productId)}`;
}

/**
 * `client.products`: lo que vendés en tus links de pago, con su precio. Va con tu clave secreta y
 * solo en tu cuenta real: en un sandbox da `PermissionDeniedError` con
 * `code === "SANDBOX_NOT_SUPPORTED"`.
 */
export class ProductService {
  readonly #requestor: APIRequestor;

  constructor(requestor: APIRequestor) {
    this.#requestor = requestor;
  }

  /**
   * Crea un producto con su nombre y su precio (`POST /v1/products`). Vuelve `active`: ponelo en un
   * link por su `id`, con `paymentLinks.create({ items: [{ product: product.id }] })`. Para cobrar
   * algo una sola vez no hace falta un producto: mandá un ítem suelto en el link.
   *
   * Si todavía no configuraste tu negocio, da `PermissionDeniedError` con
   * `code === "MERCHANT_NOT_CONFIGURED"`. Si llegaste al máximo de productos (los archivados
   * también cuentan) o de imágenes por día, `UnprocessableEntityError` con
   * `code === "LIMIT_EXCEEDED"` y `error.data.limit` en `products` o `product_images`.
   *
   * La `idempotencyKey` es opcional pero recomendada: guardala con el producto y reusala si
   * reintentás. Si no la pasás, generamos una que protege los reintentos de esta llamada.
   */
  async create(params: ProductCreateParams, options?: PostRequestOptions): Promise<Product> {
    const body = createBody(params);
    return (await this.#requestor.request("POST", PATH, { body }, options, OBJECT)) as Product;
  }

  /**
   * Un producto de tu cuenta (`GET /v1/products/:id`). Si no existe o no es tuyo, da
   * `NotFoundError` con `code === "PRODUCT_NOT_FOUND"`.
   */
  async retrieve(productId: string, options?: RequestOptions): Promise<Product> {
    const path = productPath(productId);
    return (await this.#requestor.request("GET", path, {}, options, OBJECT)) as Product;
  }

  /**
   * Tus productos, del más nuevo al más viejo (`GET /v1/products`).
   *
   * Devuelve una página. Para recorrer todas: `for await (const p of page.autoPagingIter())`.
   */
  async list(params?: ProductListParams, options?: RequestOptions): Promise<ListObject<Product>> {
    const values = checkParams("products.list", params, LIST_PARAMS);
    const query = encodeQuery(Object.fromEntries(LIST_PARAMS.map((name) => [name, values[name]])));
    const page = await this.#requestor.requestList(PATH, query, options);
    return page as ListObject<Product>;
  }

  /**
   * Cambia un producto (`POST /v1/products/:id`): solo lo que mandás. Con `""` borrás
   * `description` o `image_url`. El nombre, la descripción, el precio y la imagen cambian en todos
   * los links que lo tienen, también en los que ya compartiste: lo ya pagado no cambia, y las
   * suscripciones activas pagan el precio nuevo desde la próxima cuota, después de que les avisamos
   * por email.
   *
   * Un producto no se elimina: con `status: "archived"` no lo podés poner en links nuevos
   * (`PRODUCT_ARCHIVED`), y los que ya lo tienen siguen andando. Con `status: "active"` vuelve.
   *
   * Si mandás una `image_url` y llegaste al máximo de imágenes por día, da
   * `UnprocessableEntityError` con `code === "LIMIT_EXCEEDED"` y no cambia nada.
   */
  async update(
    productId: string,
    params: ProductUpdateParams,
    options?: PostRequestOptions,
  ): Promise<Product> {
    const path = productPath(productId);
    const body = updateBody(params);
    return (await this.#requestor.request("POST", path, { body }, options, OBJECT)) as Product;
  }
}
