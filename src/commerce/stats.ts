import { total, type Order } from './data';

/**
 * Statistiques de la boutique. Les ventes sont calculées à partir des
 * commandes réellement présentes dans le store local ; les visites ne
 * viennent d'aucune source ici et sont donc simulées (série reproductible).
 * Quand Shopify sera branché, seul ce module changera : chaque indicateur a
 * une correspondance dans `shopifySources`.
 */

export type StatsPeriod = 7 | 30 | 90;

export type DayStat = {
  /** Jour au format AAAA-MM-JJ (UTC). */
  day: string;
  revenue: number;
  orders: number;
  visitors: number;
};

export type Totals = {
  revenue: number;
  orders: number;
  units: number;
  visitors: number;
  averageBasket: number;
  conversion: number;
};

export type ShopStats = {
  period: StatsPeriod;
  days: DayStat[];
  current: Totals;
  previous: Totals;
  returningRate: number;
  topProducts: Array<{ name: string; units: number; revenue: number }>;
  byStatus: Array<{ label: string; count: number }>;
  byShipping: Array<{ label: string; count: number }>;
  traffic: Array<{ label: string; share: number }>;
};

const DAY = 86_400_000;
const dayKey = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Montant d'une commande : articles + livraison choisie. */
export const orderRevenue = (order: Order) =>
  Math.round((total(order.lines) + (order.shipping?.cost ?? 0)) * 100) / 100;

/** Visites simulées d'un jour : entre ~30 et ~75, stables d'un chargement à l'autre. */
function simulatedVisitors(day: string) {
  let hash = 0;
  for (const char of day) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const weekday = new Date(day).getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 1.18 : 1;
  return Math.round((30 + (hash % 40)) * weekend);
}

function totalsFor(days: DayStat[], orders: Order[]): Totals {
  const revenue = days.reduce((sum, item) => sum + item.revenue, 0);
  const count = days.reduce((sum, item) => sum + item.orders, 0);
  const visitors = days.reduce((sum, item) => sum + item.visitors, 0);
  const units = orders.reduce(
    (sum, order) =>
      sum + order.lines.reduce((inner, line) => inner + line.quantity, 0),
    0,
  );
  return {
    revenue,
    orders: count,
    units,
    visitors,
    averageBasket: count ? revenue / count : 0,
    conversion: visitors ? count / visitors : 0,
  };
}

function window(orders: Order[], from: number, to: number) {
  const start = new Date(from).getTime();
  const days: DayStat[] = [];
  for (let time = start; time < to; time += DAY) {
    const day = dayKey(time);
    const todays = orders.filter((order) => order.date.slice(0, 10) === day);
    days.push({
      day,
      revenue: todays.reduce((sum, order) => sum + orderRevenue(order), 0),
      orders: todays.length,
      visitors: simulatedVisitors(day),
    });
  }
  const inside = orders.filter((order) => {
    const time = Date.parse(order.date);
    return time >= start && time < to;
  });
  return { days, inside };
}

export function computeStats(
  orders: Order[],
  period: StatsPeriod,
  now = new Date(),
): ShopStats {
  // Fenêtre qui se termine à la fin de la journée en cours (UTC).
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + DAY;
  const current = window(orders, end - period * DAY, end);
  const previous = window(orders, end - 2 * period * DAY, end - period * DAY);

  const products = new Map<string, { units: number; revenue: number }>();
  for (const order of current.inside)
    for (const line of order.lines) {
      const entry = products.get(line.name) ?? { units: 0, revenue: 0 };
      entry.units += line.quantity;
      entry.revenue += line.quantity * line.unitPrice;
      products.set(line.name, entry);
    }
  const count = (values: string[]) => {
    const map = new Map<string, number>();
    for (const value of values) map.set(value, (map.get(value) ?? 0) + 1);
    return [...map].map(([label, amount]) => ({ label, count: amount }));
  };
  // Clients récurrents : même e-mail sur plusieurs commandes de la période.
  const emails = count(current.inside.map((order) => order.email));
  const returning = emails.filter((entry) => entry.count > 1).length;

  return {
    period,
    days: current.days,
    current: totalsFor(current.days, current.inside),
    previous: totalsFor(previous.days, previous.inside),
    returningRate: emails.length ? returning / emails.length : 0,
    topProducts: [...products]
      .map(([name, value]) => ({ name, ...value }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5),
    byStatus: count(current.inside.map((order) => order.status)),
    byShipping: count(
      current.inside.map((order) => order.shipping?.carrier ?? 'Non précisé'),
    ),
    // Répartition simulée des sources de trafic (aucune mesure locale).
    traffic: [
      { label: 'Recherche', share: 0.38 },
      { label: 'Direct', share: 0.27 },
      { label: 'Réseaux sociaux', share: 0.22 },
      { label: 'E-mail', share: 0.13 },
    ],
  };
}

/** Variation en % entre deux valeurs ; null si la période précédente est vide. */
export function variation(current: number, previous: number) {
  if (!previous) return null;
  return ((current - previous) / previous) * 100;
}

export type ShopifyAvailability = 'api' | 'reports' | 'none';

/**
 * Ce que Shopify peut alimenter ici. « api » : API Admin (commandes,
 * produits, clients). « reports » : analyses (visites, conversion), qui
 * demandent l'accès aux rapports de la boutique. À confirmer au branchement,
 * selon le forfait et les droits accordés à l'application.
 */
export const shopifySources: Array<{
  metric: string;
  source: string;
  status: ShopifyAvailability;
}> = [
  { metric: 'Chiffre d’affaires, commandes, panier moyen', source: 'API Admin · commandes', status: 'api' },
  { metric: 'Produits les plus vendus', source: 'API Admin · lignes de commande', status: 'api' },
  { metric: 'Statuts de commande et expéditions', source: 'API Admin · commandes et fulfillments', status: 'api' },
  { metric: 'Clients récurrents', source: 'API Admin · clients (nombre de commandes)', status: 'api' },
  { metric: 'Visiteurs et sessions', source: 'Analyses Shopify (ShopifyQL)', status: 'reports' },
  { metric: 'Taux de conversion', source: 'Analyses Shopify (ShopifyQL)', status: 'reports' },
  { metric: 'Sources de trafic', source: 'Analyses Shopify (ShopifyQL)', status: 'reports' },
  { metric: 'Mesure du chat et de l’assistant', source: 'Hors Shopify : données de cette boutique', status: 'none' },
];
