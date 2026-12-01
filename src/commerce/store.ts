import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  defaultConfig,
  MockConfigurationProvider,
  type StoreConfig,
} from './config';
import {
  demoOrders,
  products,
  type CartLine,
  type Order,
  type Product,
} from './data';

type State = {
  cart: CartLine[];
  favorites: string[];
  orders: Order[];
  recent: string[];
  overrides: Record<string, Partial<Pick<Product, 'image' | 'price' | 'name'>>>;
  config: StoreConfig;
  add: (line: CartLine) => void;
  quantity: (key: string, value: number) => void;
  favorite: (id: string) => void;
  checkout: (customer: string, email: string) => string | undefined;
  updateOrders: (ids: string[], update: (order: Order) => Order) => void;
  updateProducts: (changes: State['overrides']) => void;
  saveConfig: (config: StoreConfig) => void;
};

const configuration = new MockConfigurationProvider();

export const useShop = create<State>()(
  persist(
    (set, get) => ({
      cart: [],
      favorites: [],
      orders: demoOrders,
      recent: [],
      overrides: {},
      config: defaultConfig,
      add: (line) =>
        set(({ cart }) => ({
          cart: cart.some((item) => item.key === line.key)
            ? cart.map((item) =>
                item.key === line.key
                  ? { ...item, quantity: item.quantity + line.quantity }
                  : item,
              )
            : [...cart, line],
        })),
      quantity: (key, value) =>
        set(({ cart }) => ({
          cart:
            value <= 0
              ? cart.filter((item) => item.key !== key)
              : cart.map((item) =>
                  item.key === key ? { ...item, quantity: value } : item,
                ),
        })),
      favorite: (id) =>
        set(({ favorites }) => ({
          favorites: favorites.includes(id)
            ? favorites.filter((item) => item !== id)
            : [...favorites, id],
        })),
      checkout: (customer, email) => {
        const { cart } = get();
        if (!cart.length) return;
        const id = 'JL-' + crypto.randomUUID().slice(0, 8).toUpperCase();
        const order: Order = {
          id,
          customer,
          email,
          lines: cart,
          date: new Date().toISOString(),
          status: 'À transmettre',
          transmissions: [],
        };
        set(({ orders, recent }) => ({
          orders: [order, ...orders],
          recent: [id, ...recent],
          cart: [],
        }));
        return id;
      },
      updateOrders: (ids, update) =>
        set(({ orders }) => ({
          orders: orders.map((order) =>
            ids.includes(order.id) ? update(order) : order,
          ),
        })),
      updateProducts: (changes) =>
        set(({ overrides }) => ({
          overrides: {
            ...overrides,
            ...Object.fromEntries(
              Object.entries(changes).map(([id, fields]) => [
                id,
                { ...overrides[id], ...fields },
              ]),
            ),
          },
        })),
      saveConfig: (config) => set({ config: configuration.validate(config) }),
    }),
    {
      name: 'jlshop-demo-v1',
      skipHydration: true,
      merge: (saved, current) => {
        const stored = saved as Partial<State> | undefined;
        let config = current.config;
        if (stored?.config) {
          try {
            config = configuration.validate(stored.config);
          } catch {
            /* Restore defaults for obsolete settings. */
          }
        }
        return { ...current, ...stored, config };
      },
    },
  ),
);

export function catalog(overrides: State['overrides']): Product[] {
  return products.map((product) => ({ ...product, ...overrides[product.id] }));
}
