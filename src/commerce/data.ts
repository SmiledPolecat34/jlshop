import type { Address } from './account';
import { existingWixProducts, importedWixProducts } from './wix-products';

export type Product = {
  id: string;
  name: string;
  team: string;
  league: string;
  category: string;
  collection: string;
  price: number;
  previousPrice?: number;
  /** Unité dans laquelle la réduction est affichée sur la fiche. */
  discountKind?: 'amount' | 'percent';
  image?: string;
  gallery?: string[];
  sourceUrl?: string;
  imageSourceId?: string;
  imageIllustrative?: boolean;
  colors: [string, string];
  supplier: string;
  sizes: string[];
  badge?: string;
  /** En rupture : visible dans la boutique, mais impossible à ajouter au panier. */
  soldOut?: boolean;
};

const adult = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];
const kids = ['6 ans', '8 ans', '10 ans', '12 ans', '14 ans'];
const baseProducts: Product[] = [
  {
    id: 'psg-domicile',
    name: 'Maillot PSG Domicile 2 étoiles',
    team: 'Paris Saint-Germain',
    league: 'Ligue 1',
    category: 'Maillots',
    collection: 'Clubs',
    price: 34.9,
    previousPrice: 44.9,
    image: '/images/psg-domicile.jpeg',
    colors: ['#142149', '#cc2038'],
    supplier: 'atlas',
    sizes: adult,
    badge: 'BEST-SELLER',
  },
  {
    id: 'psg-jordan',
    name: 'Maillot PSG Édition Jordan',
    team: 'Paris Saint-Germain',
    league: 'Ligue 1',
    category: 'Maillots',
    collection: 'Clubs',
    price: 39.9,
    image: '/images/psg-jordan.jpeg',
    colors: ['#242325', '#a28c5a'],
    supplier: 'atlas',
    sizes: adult,
    badge: 'NOUVEAUTÉ',
  },
  {
    id: 'france-domicile',
    name: 'Maillot France Domicile 2026',
    team: 'France',
    league: 'Sélections',
    category: 'Maillots',
    collection: 'Nations',
    price: 34.9,
    colors: ['#193578', '#263e83'],
    supplier: 'surface',
    sizes: adult,
  },
  {
    id: 'brazil-domicile',
    name: 'Maillot Brésil Domicile 2026',
    team: 'Brésil',
    league: 'Sélections',
    category: 'Maillots',
    collection: 'Nations',
    price: 34.9,
    colors: ['#eac529', '#137846'],
    supplier: 'surface',
    sizes: adult,
  },
  {
    id: 'madrid-domicile',
    name: 'Maillot Real Madrid Domicile 26/27',
    team: 'Real Madrid',
    league: 'La Liga',
    category: 'Maillots',
    collection: 'Clubs',
    price: 30.99,
    colors: ['#e9edf4', '#b5c5e1'],
    supplier: 'atlas',
    sizes: adult,
  },
  {
    id: 'bresil-retro',
    name: 'Maillot Brésil Rétro Domicile 1998',
    team: 'Brésil',
    league: 'Sélections',
    category: 'Maillots',
    collection: 'Rétro',
    price: 39.9,
    colors: ['#efcb26', '#24674e'],
    supplier: 'surface',
    sizes: adult,
  },
  {
    id: 'argentine-domicile',
    name: 'Maillot Argentine Domicile 25/26',
    team: 'Argentine',
    league: 'Sélections',
    category: 'Maillots',
    collection: 'Nations',
    price: 34.9,
    colors: ['#d9eff5', '#77b6da'],
    supplier: 'surface',
    sizes: adult,
  },
  {
    id: 'paris-enfant',
    name: 'Kit Paris Enfant',
    team: 'Paris Saint-Germain',
    league: 'Ligue 1',
    category: 'Kits enfant',
    collection: 'Enfants',
    price: 29.9,
    colors: ['#1a2854', '#b61d37'],
    supplier: 'club',
    sizes: kids,
  },
  {
    id: 'portugal-enfant',
    name: 'Kit Enfant Portugal Domicile',
    team: 'Portugal',
    league: 'Sélections',
    category: 'Kits enfant',
    collection: 'Enfants',
    price: 29.9,
    colors: ['#cf2630', '#1d774e'],
    supplier: 'club',
    sizes: kids,
  },
  {
    id: 'france-entrainement',
    name: 'Maillot Training France Bleu',
    team: 'France',
    league: 'Sélections',
    category: 'Entraînement',
    collection: 'Nations',
    price: 44.9,
    colors: ['#2355a0', '#e9eff4'],
    supplier: 'club',
    sizes: adult,
  },
  {
    id: 'manchester-retro',
    name: 'Maillot Manchester United Rétro 1992/94',
    team: 'Manchester United',
    league: 'Premier League',
    category: 'Maillots',
    collection: 'Rétro',
    price: 39.9,
    colors: ['#a82a39', '#28262b'],
    supplier: 'surface',
    sizes: adult,
  },
  {
    id: 'bayern-domicile',
    name: 'Maillot Bayern Munich Domicile 26/27',
    team: 'Bayern Munich',
    league: 'Bundesliga',
    category: 'Maillots',
    collection: 'Clubs',
    price: 30.99,
    colors: ['#aa202b', '#d03a42'],
    supplier: 'atlas',
    sizes: adult,
  },
  {
    id: 'haiti-revolution',
    name: 'Maillot Haïti Collector Révolution',
    team: 'Haïti',
    league: 'Sélections',
    category: 'Maillots',
    collection: 'Haïti Collector',
    price: 39.9,
    colors: ['#24448a', '#bd283d'],
    supplier: 'surface',
    sizes: adult,
  },
  {
    id: 'paris-survetement',
    name: 'Survêtement Paris Démonstration',
    team: 'Paris Saint-Germain',
    league: 'Ligue 1',
    category: 'Survêtements',
    collection: 'Clubs',
    price: 49.9,
    colors: ['#232643', '#454c7a'],
    supplier: 'club',
    sizes: adult,
  },
];

export const products: Product[] = [
  ...baseProducts.map((product) => {
    const source = existingWixProducts.get(product.id);
    if (!source) return product;

    return {
      ...product,
      sourceUrl: source.sourceUrl,
      image: source.image ?? product.image,
      gallery: source.gallery?.length ? source.gallery : product.gallery,
      price: source.price,
      previousPrice: source.previousPrice,
      sizes: source.sizes.includes('Taille unique') ? product.sizes : source.sizes,
    };
  }),
  ...importedWixProducts,
];

export type Supplier = {
  id: string;
  name: string;
  scope: string;
  whatsapp: string;
  archived?: boolean;
};

export const suppliers: Supplier[] = [
  {
    id: 'atlas',
    name: 'Atlas Football',
    scope: 'Maillots clubs',
    whatsapp: '',
  },
  {
    id: 'surface',
    name: 'Surface 90',
    scope: 'Sélections et rétro',
    whatsapp: '',
  },
  {
    id: 'club',
    name: 'Club Textile',
    scope: 'Enfants et entraînement',
    whatsapp: '',
  },
];
export const orderStatuses = [
  'À transmettre',
  'Transmise',
  'En préparation',
  'À vérifier',
  'Expédiée',
] as const;
export type OrderStatus = (typeof orderStatuses)[number];
/** Option choisie en plus de l'article (flocage, texte…), avec son supplément. */
export type LineOption = { label: string; value: string; fee?: number };
export type CartLine = {
  key: string;
  product: string;
  name: string;
  supplier: string;
  size: string;
  quantity: number;
  unitPrice: number;
  printing: string;
  options?: LineOption[];
  /** Supplément de flocage offert (3 maillots ou plus dans le panier). */
  flockOffered?: boolean;
};
export type OrderShipping = {
  carrier: string;
  label: string;
  days: string;
  cost: number;
};
export type Order = {
  id: string;
  customer: string;
  email: string;
  postalCode?: string;
  address?: Address;
  shipping?: OrderShipping;
  lines: CartLine[];
  date: string;
  status: OrderStatus;
  transmissions: string[];
  tracking?: string;
  carrier?: string;
};
export const total = (lines: CartLine[]) =>
  Math.round(
    lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0) * 100,
  ) / 100;
export const delivery = (subtotal: number, promotions: boolean) =>
  subtotal === 0 || (promotions && subtotal >= 60) ? 0 : 4.9;
export const euros = (amount: number) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(
    amount,
  );

export const demoOrders: Order[] = Array.from({ length: 10 }, (_, index) => {
  const product = products[index];
  return {
    id: 'JL-' + (1001 + index),
    customer: [
      'Camille Martin',
      'Alex Petit',
      'Charlie Bernard',
      'Sacha Robert',
      'Lou Laurent',
    ][index % 5],
    email: 'demo' + (index + 1) + '@example.test',
    postalCode: ['75011', '69002', '13001', '59000', '33000', '75019'][
      index % 6
    ],
    date: new Date(Date.UTC(2026, 10, 28 - index)).toISOString(),
    status: orderStatuses[index % orderStatuses.length],
    transmissions: index % orderStatuses.length > 0 ? [product.supplier] : [],
    lines: [
      {
        key: product.id,
        product: product.id,
        name: product.name,
        supplier: product.supplier,
        size: product.sizes[1],
        quantity: (index % 3) + 1,
        unitPrice: product.price,
        printing: index === 0 ? 'DEMO 10' : '',
      },
    ],
    ...(index % 5 === 4
      ? { carrier: 'GOFO', tracking: 'GOFOFR20260' + index }
      : {}),
  };
});
