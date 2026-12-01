'use client';

import Link from 'next/link';
import { useShop } from '@/commerce/store';
import { euros, total } from '@/commerce/data';
import { Heading } from './heading';

export function Dashboard() {
  const orders = useShop((state) => state.orders);
  return (
    <>
      <Heading title="Tableau de bord">
        Activité de la boutique de démonstration
      </Heading>
      <div className="admin-grid">
        {[
          ['Commandes', orders.length],
          [
            'À transmettre',
            orders.filter((order) => order.status === 'À transmettre').length,
          ],
          [
            'Total des articles',
            euros(orders.reduce((sum, order) => sum + total(order.lines), 0)),
          ],
        ].map(([label, value]) => (
          <article className="panel stat" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <div className="panel stack admin-note">
        <h2>Dernières commandes</h2>
        {orders.slice(0, 5).map((order) => (
          <Link
            className="spread"
            key={order.id}
            href={'/admin/commandes?id=' + order.id}
          >
            <strong>{order.id}</strong>
            <span>{order.customer}</span>
            <span className="status-tag">{order.status}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
