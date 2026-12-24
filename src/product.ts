import type { ListObject } from "./listObject.ts";
import {
  type ProductCreateParams,
  type ProductListParams,
  ProductService,
  type ProductUpdateParams,
} from "./productService.ts";
import { RayaObject, resolveRequestor } from "./rayaObject.ts";
import { defaultRequestor, registerObjectClass } from "./registry.ts";
import type { PostRequestOptions, RequestOptions } from "./requestOptions.ts";

/** `active` o `archived` (archivado: no va en links nuevos; los que ya lo tienen siguen andando). */
export type ProductStatus = "active" | "archived";

function productIdOf(product: Product): string {
  const id: unknown = product.id;
  if (typeof id !== "string" || !id) {
    throw new RangeError("Este Product no tiene id: no se puede actualizar.");
  }
  return id;
}

/**
 * Un producto: algo que vendés en tus links de pago, con su precio en pesos. Lo ponés en un link
 * por su `id`, y el mismo puede estar en varios: si le cambiás el nombre, la descripción, el
 * precio o la imagen, cambia en todos.
 */
export class Product extends RayaObject {
  static override readonly OBJECT_NAME = "product";

  /** `prod_…` */
  declare id: string;
  declare object: "product";
  /** `active` o `archived` (pueden sumarse valores). Uno `archived` no va en links nuevos. */
  declare status: ProductStatus;
  /** Lo ve quien paga. */
  declare name: string;
  /** La ve quien paga. `null` si no tiene. */
  declare description: string | null;
  /** El precio, en pesos. */
  declare unit_price: number;
  /** Siempre `"ARS"`. */
  declare currency: "ARS";
  /**
   * La imagen en nuestro CDN, nunca la URL que mandaste. `null` si no tiene o mientras la
   * procesamos. Si no la pudimos procesar, queda la que había.
   */
  declare image_url: string | null;
  /** Fecha ISO 8601 en UTC, como `"2026-12-23T15:04:05Z"`. */
  declare created_at: string;
  /** Cuándo lo archivaste, o `null` si está `active`. */
  declare archived_at: string | null;

  /**
   * Cambia este producto (con `status: "archived"`, lo archiva), con el cliente del SDK del que vino
   * (o con la configuración global, si lo armaste a mano). Devuelve el producto actualizado: este
   * objeto no cambia.
   */
  async update(params: ProductUpdateParams, options?: PostRequestOptions): Promise<Product> {
    const id = productIdOf(this);
    return new ProductService(resolveRequestor(this)).update(id, params, options);
  }

  // --- Estilo global (Product.create/retrieve/list/update); ver ProductService. ---

  /** Crea un producto con `config.apiKey` (tu clave secreta). */
  static async create(params: ProductCreateParams, options?: PostRequestOptions): Promise<Product> {
    return new ProductService(defaultRequestor()).create(params, options);
  }

  static async retrieve(productId: string, options?: RequestOptions): Promise<Product> {
    return new ProductService(defaultRequestor()).retrieve(productId, options);
  }

  static async list(
    params?: ProductListParams,
    options?: RequestOptions,
  ): Promise<ListObject<Product>> {
    return new ProductService(defaultRequestor()).list(params, options);
  }

  /** Cambia un producto por id: `Product.update(product.id, { unit_price: 18000 })`. */
  static async update(
    productId: string,
    params: ProductUpdateParams,
    options?: PostRequestOptions,
  ): Promise<Product> {
    return new ProductService(defaultRequestor()).update(productId, params, options);
  }
}

registerObjectClass("product", Product);
