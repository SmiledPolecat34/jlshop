/** Indicateurs du tableau de bord, calculés depuis les commandes locales. */
import { orderStatuses, total, type Order } from './data';

const dayMs = 86_400_000;
const round = (amount: number) => Math.round(amount * 100) / 100;

export function dashboardSummary(orders: Order[], days = 7) {
  const revenue = round(orders.reduce((sum, order) => sum + total(order.lines), 0));

  // La période finit à la dernière commande : les données de démonstration sont
  // datées, un « aujourd'hui » réel laisserait le graphique vide.
  const dayOf = (date: string) => Math.floor(Date.parse(date) / dayMs);
  const last = orders.length ? Math.max(...orders.map((order) => dayOf(order.date))) : 0;
  const daily = Array.from({ length: orders.length ? days : 0 }, (_, index) => {
    const day = last - days + 1 + index;
    const ofDay = orders.filter((order) => dayOf(order.date) === day);
    return {
      date: new Date(day * dayMs),
      orders: ofDay.length,
      revenue: round(ofDay.reduce((sum, order) => sum + total(order.lines), 0)),
    };
  });

  const products = new Map<string, { id: string; name: string; quantity: number; revenue: number }>();
  for (const line of orders.flatMap((order) => order.lines)) {
    const entry = products.get(line.product) ?? {
      id: line.product,
      name: line.name,
      quantity: 0,
      revenue: 0,
    };
    entry.quantity += line.quantity;
    entry.revenue = round(entry.revenue + line.quantity * line.unitPrice);
    products.set(line.product, entry);
  }

  return {
    revenue,
    count: orders.length,
    average: orders.length ? round(revenue / orders.length) : 0,
    daily,
    statuses: orderStatuses.map((status) => ({
      status,
      count: orders.filter((order) => order.status === status).length,
    })),
    topProducts: [...products.values()]
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, 4),
    recent: [...orders].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
  };
}
