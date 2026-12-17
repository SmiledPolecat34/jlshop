import { applyFlockOffer } from './flock-offer';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { colorStyles, syncActivePreset } from './color-styles';
import { describeLayout, type Layout } from './layouts';
import { sharedColorKeys } from './dark-palette';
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
  chatId,
  demoChats,
  makeMessage,
  sampleCustomerMessage,
  type ChatAuthor,
  type ChatThread,
} from './chat';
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
  chats: ChatThread[];
  /** Conversation du visiteur courant (côté boutique). */
  chatThread: string | null;
  startChat: (customer: string, email?: string) => string;
  closeChat: () => void;
  postChat: (
    threadId: string,
    author: ChatAuthor,
    text: string,
    auto?: boolean,
    extra?: { fromAssistant?: boolean; context?: string },
  ) => void;
  readChat: (threadId: string, side: 'admin' | 'customer') => void;
  simulateCustomerMessage: () => string;
  cart: CartLine[];
  presets: Array<{ id: string; name: string; config: StoreConfig }>;
  savePreset: (name: string, config: StoreConfig) => void;
  removePreset: (id: string) => void;
  /** Preset dans lequel chaque changement de couleur est enregistré. */
  activePresetId: string;
  /** Dispositions créées dans l'administration. */
  customLayouts: Layout[];
  saveLayout: (layout: Omit<Layout, 'id' | 'description'>) => string;
  removeLayout: (id: string) => void;
  /** Réponses rapides ajoutées par la boutique. */
  replies: string[];
  addReply: (text: string) => void;
  removeReply: (text: string) => void;
  setActivePreset: (id: string) => void;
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
  /** Réglages modifiés mais pas encore enregistrés : survivent au rechargement. */
  settingsDraft: Partial<StoreConfig>;
  editSettings: (
    update: (draft: Partial<StoreConfig>) => Partial<StoreConfig>,
  ) => void;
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
      chats: demoChats(),
      chatThread: null,
      startChat: (customer, email) => {
        const id = chatId('chat');
        set((state) => ({
          chats: [
            ...state.chats,
            {
              id,
              customer: customer.trim() || 'Visiteur',
              email: email?.trim() || undefined,
              messages: [],
              unreadAdmin: 0,
              unreadCustomer: 0,
            },
          ],
          chatThread: id,
        }));
        return id;
      },
      closeChat: () => set({ chatThread: null }),
      postChat: (threadId, author, text, auto = false, extra) => {
        if (!text.trim()) return;
        set((state) => ({
          chats: state.chats.map((thread) =>
            thread.id === threadId
              ? {
                  ...thread,
                  messages: [
                    ...thread.messages,
                    makeMessage(
                      author,
                      text,
                      auto,
                      undefined,
                      extra,
                    ),
                  ],
                  unreadAdmin:
                    thread.unreadAdmin + (author === 'customer' ? 1 : 0),
                  unreadCustomer:
                    thread.unreadCustomer + (author === 'shop' ? 1 : 0),
                }
              : thread,
          ),
        }));
      },
      readChat: (threadId, side) =>
        set((state) => {
          const thread = state.chats.find((item) => item.id === threadId);
          if (
            !thread ||
            (side === 'admin' ? !thread.unreadAdmin : !thread.unreadCustomer)
          )
            return state;
          return {
            chats: state.chats.map((item) =>
              item.id === threadId
                ? side === 'admin'
                  ? { ...item, unreadAdmin: 0 }
                  : { ...item, unreadCustomer: 0 }
                : item,
            ),
          };
        }),
      simulateCustomerMessage: () => {
        const sample = sampleCustomerMessage(get().chats.length);
        const id = chatId('chat');
        set((state) => ({
          chats: [
            ...state.chats,
            {
              id,
              customer: sample.customer,
              email: sample.email,
              unreadAdmin: 1,
              unreadCustomer: 0,
              messages: [makeMessage('customer', sample.text)],
            },
          ],
        }));
        return id;
      },
      cart: [],
      presets: [],
      activePresetId: '',
      customLayouts: [],
      replies: [],
      addReply: (text) =>
        set(({ replies }) => {
          const reply = text.trim().slice(0, 500);
          return { replies: !reply || replies.includes(reply) ? replies : [...replies, reply] };
        }),
      removeReply: (text) =>
        set(({ replies }) => ({ replies: replies.filter((reply) => reply !== text) })),
      // Un nom déjà pris met à jour la disposition.
      saveLayout: ({ label, hero, order }) => {
        const name = label.trim();
        let id = '';
        set(({ customLayouts }) => {
          const known = customLayouts.find((entry) => entry.label === name);
          id = known?.id ?? crypto.randomUUID();
          const saved = { id, label: name, hero, order, description: describeLayout(order, hero) };
          return {
            customLayouts: known
              ? customLayouts.map((entry) => (entry === known ? saved : entry))
              : [...customLayouts, saved],
          };
        });
        return id;
      },
      removeLayout: (id) =>
        set(({ customLayouts }) => ({
          customLayouts: customLayouts.filter((entry) => entry.id !== id),
        })),
      setActivePreset: (activePresetId) => set({ activePresetId }),
      // Un nom déjà pris met à jour le preset au lieu d'en créer un doublon.
      savePreset: (name, config) =>
        set(({ presets }) => {
          const label = name.trim();
          const saved = configuration.validate(config);
          const known = presets.find((preset) => preset.name === label);
          const id =
            known?.id ??
            colorStyles.find((style) => style.name === label)?.id ??
            crypto.randomUUID();
          return {
            activePresetId: id,
            presets: known
              ? presets.map((preset) =>
                  preset === known ? { ...preset, config: saved } : preset,
                )
              : [...presets, { id, name: label, config: saved }],
          };
        }),
      removePreset: (id) =>
        set(({ presets, activePresetId }) => ({
          presets: presets.filter((preset) => preset.id !== id),
          activePresetId: activePresetId === id ? '' : activePresetId,
        })),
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
        set(({ cart, config }) => ({
          cart: applyFlockOffer(
            cart.some((item) => item.key === line.key)
              ? cart.map((item) =>
                  item.key === line.key
                    ? { ...item, quantity: item.quantity + line.quantity }
                    : item,
                )
              : [...cart, line],
            config.features.flockOffer,
          ),
        })),
      quantity: (key, value) =>
        set(({ cart, config }) => ({
          cart: applyFlockOffer(
            value <= 0
              ? cart.filter((item) => item.key !== key)
              : cart.map((item) =>
                  item.key === key ? { ...item, quantity: value } : item,
                ),
            config.features.flockOffer,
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
      saveConfig: (config) =>
        set(({ presets, activePresetId, cart }) => {
          const saved = configuration.validate(config);
          return {
            config: saved,
            cart: applyFlockOffer(cart, saved.features.flockOffer),
            presets: syncActivePreset(presets, activePresetId, saved),
          };
        }),
      settingsDraft: {},
      editSettings: (update) =>
        set(({ settingsDraft }) => ({ settingsDraft: update(settingsDraft) })),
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
      // Tant que les données enregistrées n'ont pas été relues, rien n'est écrit :
      // une écriture trop tôt remplacerait presets et réglages par les défauts.
      storage: createJSONStorage(() => ({
        getItem: (key) => localStorage.getItem(key),
        setItem: (key, value) => {
          if (useShop.persist.hasHydrated()) localStorage.setItem(key, value);
        },
        removeItem: (key) => localStorage.removeItem(key),
      })),
      merge: (saved, current) => {
        const stored = saved as Partial<State> | undefined;
        let config = current.config;
        if (stored?.config) {
          try {
            config = configuration.validate(stored.config);
            // Réglage créé avant le lien clair / sombre : des couleurs sombres
            // choisies à la main restent distinctes.
            if (
              !('linkColors' in stored.config) &&
              sharedColorKeys.some((key) => config.darkPalette[key])
            )
              config = { ...config, linkColors: false };
            // Ancien logo (JPEG unique) : remplacé par les deux logos jour / nuit.
            if (config.logo === '/images/logo.jpeg')
              config = { ...config, logo: defaultConfig.logo };
            if (config.favicon === '/images/logo.jpeg')
              config = { ...config, favicon: defaultConfig.favicon };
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
        const cart = applyFlockOffer(
          stored?.cart ?? current.cart,
          config.features.flockOffer,
        );
        return { ...current, ...stored, config, orders, cart };
      },
    },
  ),
);

export const catalog = mockCatalog.list;
