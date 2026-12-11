import { z } from 'zod';
import {
  products,
  type CartLine,
  type Order,
  type OrderShipping,
  type Product,
  type Supplier,
} from './data';
import type { Address } from './account';
import { catalogPhotos } from './photos';

export type ProductOverrides = Record<
  string,
  Partial<
    Pick<Product, 'image' | 'imageSourceId' | 'price' | 'previousPrice' | 'discountKind' | 'name' | 'supplier' | 'soldOut'>
  >
>;
export type CheckoutDetails = {
  customer: string;
  email: string;
  postalCode?: string;
  address?: Address;
  shipping?: OrderShipping;
};
export type SupplierInput = Pick<Supplier, 'name' | 'scope' | 'whatsapp'>;

export interface CatalogService {
  list(overrides: ProductOverrides): Product[];
}

// This read boundary can be supplied by Shopify Storefront on the server.
export interface StorefrontCatalogGateway {
  getProductByHandle(handle: string): Promise<Product | undefined>;
}

export interface OrderService {
  create(lines: CartLine[], details: CheckoutDetails): Order;
  buildSupplierMessage(orders: Order[], supplierId: string): string;
  markTransmitted(order: Order, supplierId: string): Order;
}

export interface SupplierService {
  save(
    suppliers: Supplier[],
    id: string | undefined,
    input: SupplierInput,
  ): Supplier[];
}

const photosById = new Map(catalogPhotos.map((photo) => [photo.id, photo]));
const firstPhotoByProduct = new Map(
  [...catalogPhotos].reverse().map((photo) => [photo.productId, photo]),
);
const productsById = new Map(products.map((product) => [product.id, product]));

function resolveProduct(
  product: Product,
  custom?: ProductOverrides[string],
): Product {
  const photo = custom?.image
    ? photosById.get(custom.imageSourceId ?? '')
    : firstPhotoByProduct.get(product.id);
  // 0 (réduction retirée) ou un prix barré dépassé par le prix : aucune réduction.
  const price = custom?.price ?? product.price;
  const previous = custom?.previousPrice ?? product.previousPrice;
  return {
    ...product,
    ...custom,
    previousPrice: previous && previous > price ? previous : undefined,
    image: custom?.image ?? photo?.image ?? product.image,
    gallery: custom?.image ? undefined : product.gallery,
    imageSourceId: photo?.id,
    imageIllustrative: photo
      ? photo.illustrative || photo.productId !== product.id
      : Boolean(custom?.image),
  };
}

export const mockCatalog: CatalogService = {
  list: (overrides) =>
    products.map((product) => resolveProduct(product, overrides[product.id])),
};

export const mockStorefrontCatalog: StorefrontCatalogGateway = {
  async getProductByHandle(handle) {
    const product = productsById.get(handle);
    return product && resolveProduct(product);
  },
};

export const mockOrders: OrderService = {
  create(lines, details) {
    return {
      ...details,
      id: 'JL-' + crypto.randomUUID().slice(0, 8).toUpperCase(),
      lines,
      date: new Date().toISOString(),
      status: 'À transmettre',
      transmissions: [],
    };
  },
  buildSupplierMessage(orders, supplierId) {
    return [
      'Bonjour, merci de préparer les articles suivants :',
      ...orders.flatMap((order) => [
        order.id,
        ...order.lines
          .filter((line) => line.supplier === supplierId)
          .map(
            (line) =>
              `• ${line.quantity} × ${line.name} | taille ${line.size}${line.printing ? ' | flocage ' + line.printing : ''}`,
          ),
      ]),
      'Merci !',
    ].join('\n');
  },
  markTransmitted(order, supplierId) {
    const transmissions = [...new Set([...order.transmissions, supplierId])];
    const complete = order.lines.every((line) =>
      transmissions.includes(line.supplier),
    );
    return {
      ...order,
      transmissions,
      status:
        complete && order.status === 'À transmettre'
          ? 'Transmise'
          : order.status,
    };
  },
};

const supplierSchema = z.object({
  name: z.string().trim().min(2, 'Saisis un nom de fournisseur.').max(80),
  scope: z.string().trim().max(120),
  whatsapp: z
    .string()
    .trim()
    .transform((value) => value.replace(/[().\s-]/g, ''))
    .refine(
      (value) => !value || /^\+[1-9]\d{6,14}$/.test(value),
      'Indique un numéro au format international, avec +.',
    ),
});

export const mockSuppliers: SupplierService = {
  save(suppliers, id, input) {
    const result = supplierSchema.safeParse(input);
    if (!result.success) throw new Error(result.error.issues[0]?.message);
    if (
      suppliers.some(
        (item) =>
          !item.archived &&
          item.id !== id &&
          item.name.localeCompare(result.data.name, 'fr', {
            sensitivity: 'base',
          }) === 0,
      )
    ) {
      throw new Error('Ce nom est déjà utilisé.');
    }
    if (id && !suppliers.some((item) => item.id === id && !item.archived)) {
      throw new Error('Ce fournisseur ne figure plus dans le répertoire.');
    }
    const supplier = { ...result.data, id: id ?? crypto.randomUUID() };
    return id
      ? suppliers.map((item) => (item.id === id ? supplier : item))
      : [...suppliers, supplier];
  },
};
