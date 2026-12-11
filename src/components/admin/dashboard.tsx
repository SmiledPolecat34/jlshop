'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ClipboardList,
  Euro,
  MessageSquare,
  PackageCheck,
  ReceiptText,
  Store,
  TriangleAlert,
} from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import { euros, total, type OrderStatus } from '@/commerce/data';
import { dashboardSummary } from '@/commerce/dashboard';
import { Heading } from './heading';

const statusTone: Record<OrderStatus, string> = {
  'À transmettre': 'todo',
  Transmise: 'sent',
  'En préparation': 'progress',
  'À vérifier': 'check',
  Expédiée: 'done',
};

const day = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleDateString('fr-FR', { timeZone: 'UTC', ...options });

const orderLink = (id: string) => '/admin/commandes?id=' + id;

export function Dashboard() {
  const orders = useShop((state) => state.orders);
  const overrides = useShop((state) => state.overrides);
  const unread = useShop((state) =>
    state.chats.reduce((sum, thread) => sum + thread.unreadAdmin, 0),
  );
  const summary = dashboardSummary(orders);
  const images = new Map(catalog(overrides).map((product) => [product.id, product.image]));
  const countOf = (status: OrderStatus) =>
    summary.statuses.find((entry) => entry.status === status)!.count;
  const peak = Math.max(1, ...summary.daily.map((entry) => entry.revenue));

  const indicators = [
    { label: 'Total des ventes', value: euros(summary.revenue), icon: Euro, note: 'Toutes les commandes' },
    { label: 'Commandes', value: summary.count, icon: ReceiptText, note: countOf('Expédiée') + ' expédiées' },
    { label: 'Panier moyen', value: euros(summary.average), icon: ClipboardList, note: 'Par commande' },
    { label: 'À transmettre', value: countOf('À transmettre'), icon: PackageCheck, note: 'En attente du fournisseur' },
  ];
  const tasks = [
    {
      href: '/admin/commandes',
      icon: PackageCheck,
      count: countOf('À transmettre'),
      title: 'Commandes à transmettre',
      detail: 'À envoyer au fournisseur',
    },
    {
      href: '/admin/commandes',
      icon: TriangleAlert,
      count: countOf('À vérifier'),
      title: 'Commandes à vérifier',
      detail: 'Une information manque',
    },
    {
      href: '/admin/messages',
      icon: MessageSquare,
      count: unread,
      title: 'Messages non lus',
      detail: 'Clients en attente d’une réponse',
    },
  ];

  return (
    <div className="dash">
      <Heading
        title="Tableau de bord"
        eyebrow="Vue d’ensemble"
        actions={
          <>
            <Link className="dash-button is-main" href="/admin/commandes">
              <ClipboardList size={17} aria-hidden="true" />
              Gérer les commandes
            </Link>
            <Link className="dash-button" href="/">
              <Store size={17} aria-hidden="true" />
              Ouvrir la boutique
            </Link>
          </>
        }
      >
        Activité de la boutique de démonstration
      </Heading>

      <ul className="dash-indicators" aria-label="Indicateurs">
        {indicators.map(({ label, value, icon: Icon, note }) => (
          <li key={label}>
            <span className="dash-icon" aria-hidden="true">
              <Icon size={20} />
            </span>
            <span className="dash-label">{label}</span>
            <strong>{value}</strong>
            <small>{note}</small>
          </li>
        ))}
      </ul>

      <div className="dash-columns">
        <section className="dash-card" aria-labelledby="dash-sales">
          <div className="dash-card-head">
            <h2 id="dash-sales">Ventes par jour</h2>
            <Link href="/admin/stats">
              Statistiques <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {summary.daily.length ? (
            <ol className="dash-chart">
              {summary.daily.map((entry) => (
                <li key={entry.date.toISOString()}>
                  <span className="dash-chart-value">
                    {entry.revenue ? Math.round(entry.revenue) + ' €' : '—'}
                  </span>
                  <span className="dash-chart-track" aria-hidden="true">
                    <i style={{ height: (entry.revenue / peak) * 100 + '%' }} />
                  </span>
                  <span className="dash-chart-day">
                    {day(entry.date, { day: 'numeric', month: 'short' })}
                  </span>
                  <span className="sr-only">
                    , {entry.orders} commande{entry.orders > 1 ? 's' : ''}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="dash-empty">Aucune vente pour le moment.</p>
          )}
        </section>

        <section className="dash-card" aria-labelledby="dash-todo">
          <div className="dash-card-head">
            <h2 id="dash-todo">À traiter</h2>
          </div>
          <ul className="dash-tasks">
            {tasks.map(({ href, icon: Icon, count, title, detail }) => (
              <li key={title}>
                <Link href={href} className={count ? 'is-pending' : undefined}>
                  <span className="dash-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <small>{count ? detail : 'Rien en attente'}</small>
                  </span>
                  <b>{count}</b>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="dash-card" aria-labelledby="dash-orders">
          <div className="dash-card-head">
            <h2 id="dash-orders">Dernières commandes</h2>
            <Link href="/admin/commandes">
              Tout voir <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          {summary.recent.length ? (
            <ul className="dash-orders">
              {summary.recent.map((order) => (
                <li key={order.id}>
                  <Link href={orderLink(order.id)}>
                    <strong>{order.id}</strong>
                    <span className="dash-customer">
                      {order.customer}
                      <small>{day(new Date(order.date), { day: 'numeric', month: 'long' })}</small>
                    </span>
                    <span className="dash-amount">{euros(total(order.lines))}</span>
                    <span className={'dash-status is-' + statusTone[order.status]}>
                      {order.status}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="dash-empty">Aucune commande. Elles apparaîtront ici.</p>
          )}
        </section>

        <div className="dash-side">
          <section className="dash-card" aria-labelledby="dash-pipeline">
            <div className="dash-card-head">
              <h2 id="dash-pipeline">Suivi des commandes</h2>
            </div>
            <ul className="dash-pipeline">
              {summary.statuses.map(({ status, count }) => (
                <li key={status} className={'is-' + statusTone[status]}>
                  <span>{status}</span>
                  <b>{count}</b>
                  <span className="dash-meter" aria-hidden="true">
                    <i style={{ width: (count / Math.max(1, summary.count)) * 100 + '%' }} />
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="dash-card" aria-labelledby="dash-top">
            <div className="dash-card-head">
              <h2 id="dash-top">Meilleures ventes</h2>
              <Link href="/admin/produits">
                Produits <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            {summary.topProducts.length ? (
              <ol className="dash-top">
                {summary.topProducts.map((product) => (
                  <li key={product.id}>
                    {images.get(product.id) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={images.get(product.id)} alt="" width={46} height={46} loading="lazy" />
                    )}
                    <span>
                      <strong>{product.name}</strong>
                      <small>
                        {product.quantity} vendu{product.quantity > 1 ? 's' : ''} ·{' '}
                        {euros(product.revenue)}
                      </small>
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="dash-empty">Aucune vente pour le moment.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
