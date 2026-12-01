import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FlockSize } from './flocking';
import {
  defaultConfig,
  MockConfigurationProvider,
  type StoreConfig,
} from './config';
import {
  demoOrders,
  suppliers,
  type CartLine,
  type Order,
  type Supplier,
} from './data';
import {
  demoIdentity,
  normalizeEmail,
  type Account,
  type Provider,
} from './account';
import {
  mockCatalog,
  mockOrders,
  mockSuppliers,
  type CheckoutDetails,
  type ProductOverrides,
  type SupplierInput,
} from './services';

type FlockDraft = {
  withName: boolean;
  withNumber: boolean;
  nameText: string;
  numberText: string;
  flockSize: FlockSize;
  withUnderNumber: boolean;
  underNumberText: string;
};

export const emptyFlockDraft: FlockDraft = {
  withName: false,
  withNumber: false,
  nameText: '',
  numberText: '',
  flockSize: 'standard',
  withUnderNumber: false,
  underNumberText: '',
};

type State = {
  cart: CartLine[];
  presets: Array<{ id: string; name: string; config: StoreConfig }>;
  savePreset: (name: string, config: StoreConfig) => void;
  removePreset: (id: string) => void;
  flockDrafts: Partial<Record<string, FlockDraft>>;
  saveFlockDraft: (id: string, patch: Partial<FlockDraft>) => void;
  favorites: string[];
  orders: Order[];
  recent: string[];
  overrides: ProductOverrides;
  suppliers: Supplier[];
  config: StoreConfig;
  accounts: Account[];
  session: string | null;
  register: (account: Account) => string | undefined;
  signIn: (id: string) => void;
  signInWith: (provider: Exclude<Provider, 'site'>) => void;
  signOut: () => void;
  saveAccount: (id: string, patch: Partial<Account>) => string | undefined;
  add: (line: CartLine) => void;
  quantity: (key: string, value: number) => void;
  favorite: (id: string) => void;
  checkout: (details: CheckoutDetails) => string | undefined;
  updateOrders: (ids: string[], update: (order: Order) => Order) => void;
  updateProducts: (changes: State['overrides']) => void;
  saveConfig: (config: StoreConfig) => void;
  saveSupplier: (
    id: string | undefined,
    input: SupplierInput,
    productIds: string[],
  ) => void;
  removeSupplier: (id: string) => void;
};

const configuration = new MockConfigurationProvider();
const legacyPalette = { primary: '#10162b', accent: '#e5fa52' };

export const useShop = create<State>()(
  persist(
    (set, get) => ({
      cart: [],
      presets: [],
      savePreset: (name, config) =>
        set(({ presets }) => ({
          presets: [...presets, {
            id: crypto.randomUUID(),
            name: name.trim(),
            config: configuration.validate(config),
          }],
        })),
      removePreset: (id) =>
        set(({ presets }) => ({ presets: presets.filter((preset) => preset.id !== id) })),
      flockDrafts: {},
      saveFlockDraft: (id, patch) =>
        set(({ flockDrafts }) => ({
          flockDrafts: {
            ...flockDrafts,
            [id]: { ...emptyFlockDraft, ...flockDrafts[id], ...patch },
          },
        })),
      favorites: [],
      orders: demoOrders,
      recent: [],
      overrides: {},
      suppliers,
      config: defaultConfig,
      accounts: [],
      session: null,
      register: (account) => {
        if (
          get().accounts.some(
            (item) => normalizeEmail(item.email) === normalizeEmail(account.email),
          )
        )
          return 'Un compte existe déjà avec cet e-mail.';
        set(({ accounts }) => ({
          accounts: [...accounts, account],
          session: account.id,
        }));
      },
      signIn: (id) => set({ session: id }),
      signInWith: (provider) =>
        set(({ accounts }) => {
          const identity = demoIdentity(provider);
          const known = accounts.find((item) => item.email === identity.email);
          if (known) return { session: known.id };
          const account: Account = {
            ...identity,
            id: 'compte-' + provider,
            provider,
            createdAt: new Date().toISOString(),
          };
          return { accounts: [...accounts, account], session: account.id };
        }),
      signOut: () => set({ session: null }),
      saveAccount: (id, patch) => {
        const email = patch.email && normalizeEmail(patch.email);
        if (
          email &&
          get().accounts.some(
            (item) => item.id !== id && normalizeEmail(item.email) === email,
          )
        )
          return 'Un autre compte utilise déjà cet e-mail.';
        set(({ accounts }) => ({
          accounts: accounts.map((item) =>
            item.id === id ? { ...item, ...patch, ...(email ? { email } : {}) } : item,
          ),
        }));
      },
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
      checkout: (details) => {
        const { cart, overrides } = get();
        if (!cart.length) return;
        const order = mockOrders.create(
          cart.map((line) => ({
            ...line,
            supplier: overrides[line.product]?.supplier ?? line.supplier,
          })),
          details,
        );
        set(({ orders, recent }) => ({
          orders: [order, ...orders],
          recent: [order.id, ...recent],
          cart: [],
        }));
        return order.id;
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
      saveSupplier: (id, input, productIds) =>
        set((state) => {
          const next = mockSuppliers.save(state.suppliers, id, input);
          const supplierId = id ?? next.at(-1)!.id;
          const overrides = { ...state.overrides };
          for (const product of mockCatalog.list(overrides)) {
            if (productIds.includes(product.id)) {
              overrides[product.id] = {
                ...overrides[product.id],
                supplier: supplierId,
              };
            } else if (product.supplier === supplierId) {
              overrides[product.id] = {
                ...overrides[product.id],
                supplier: '',
              };
            }
          }
          return { suppliers: next, overrides };
        }),
      removeSupplier: (id) =>
        set((state) => {
          const overrides = { ...state.overrides };
          for (const product of mockCatalog.list(overrides)) {
            if (product.supplier === id)
              overrides[product.id] = {
                ...overrides[product.id],
                supplier: '',
              };
          }
          return {
            suppliers: state.suppliers.map((item) =>
              item.id === id ? { ...item, archived: true, whatsapp: '' } : item,
            ),
            overrides,
          };
        }),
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
            // Ancienne palette par défaut : bascule vers noir, blanc et bleu.
            if (
              config.accent === legacyPalette.accent &&
              config.primary === legacyPalette.primary
            )
              config = {
                ...config,
                accent: defaultConfig.accent,
                primary: defaultConfig.primary,
              };
          } catch {
            /* Restore defaults for obsolete settings. */
          }
        }
        const orders =
          stored?.orders?.map((order) => {
            if (order.postalCode) return order;
            const sample = demoOrders.find(
              (item) => item.id === order.id && item.email === order.email,
            );
            return sample ? { ...order, postalCode: sample.postalCode } : order;
          }) ?? current.orders;
        return { ...current, ...stored, config, orders };
      },
    },
  ),
);

export const catalog = mockCatalog.list;
