'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, ShoppingBag } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { delivery, euros, total, type Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { ProductImage } from '../shared';
import { Crumb } from './chrome';
import { Quantity } from './product';
import { ShipmentTracking } from '../shipment-tracking';

export function Basket({
  config,
  checkout,
  items,
}: {
  config: StoreConfig;
  checkout: boolean;
  items: Product[];
}) {
  const lines = useShop((state) => state.cart);
  const quantity = useShop((state) => state.quantity);
  const order = useShop((state) => state.checkout);
  const router = useRouter();
  const subtotal = total(lines);
  const fees = delivery(subtotal, config.features.promotions);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const id = order({
      customer: String(data.get('customer')).trim(),
      email: String(data.get('email')).trim(),
      postalCode: String(data.get('postal') ?? '').trim() || undefined,
    });
    if (id) router.push('/suivi?id=' + id + '&confirmation=1');
  }
  return (
    <div className="wrap inner-page">
      <Crumb>{checkout ? 'Commande' : 'Panier'}</Crumb>
      <h1>{checkout ? 'Commande de démonstration' : 'Ton panier'}</h1>
      {!lines.length ? (
        <div className="empty">
          <ShoppingBag />
          <p>Ton panier est vide.</p>
          <Link className="button dark" href="/catalogue">
            Voir les maillots
          </Link>
        </div>
      ) : (
        <div className="basket-grid">
          <div>
            {lines.map((line) => {
              const product = items.find((item) => item.id === line.product);
              return (
                <article className="line-item" key={line.key}>
                  {product && (
                    <div className="line-image">
                      <ProductImage product={product} />
                    </div>
                  )}
                  <div>
                    <Link href={'/produit/' + line.product}>
                      <strong>{line.name}</strong>
                    </Link>
                    <p>
                      Taille {line.size}
                      {line.printing ? ' · ' + line.printing : ''}
                    </p>
                    <Quantity
                      value={line.quantity}
                      setValue={(value) => quantity(line.key, value)}
                    />
                    <button
                      className="text-link"
                      onClick={() => quantity(line.key, 0)}
                    >
                      Supprimer
                    </button>
                  </div>
                  <strong>{euros(line.quantity * line.unitPrice)}</strong>
                </article>
              );
            })}
          </div>
          <aside className="panel stack">
            <h2>Récapitulatif</h2>
            <div className="spread">
              <span>Sous-total</span>
              <span>{euros(subtotal)}</span>
            </div>
            <div className="spread">
              <span>Livraison</span>
              <span>{fees ? euros(fees) : 'Offerte'}</span>
            </div>
            <div className="spread">
              <strong>Total</strong>
              <strong>{euros(subtotal + fees)}</strong>
            </div>
            {checkout ? (
              <form className="stack" onSubmit={submit}>
                <label>
                  Nom complet
                  <input name="customer" required autoComplete="name" />
                </label>
                <label>
                  Code postal (facultatif)
                  <input
                    name="postal"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    pattern="[0-9]{5}"
                    maxLength={5}
                  />
                </label>
                <label>
                  Adresse e-mail
                  <input
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                  />
                </label>
                <p>Commande fictive, sans paiement.</p>
                <button className="button dark">
                  Confirmer la commande fictive
                </button>
              </form>
            ) : (
              <Link className="button dark" href="/commande">
                Passer la commande
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export function Tracking({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  const recent = useShop((state) => state.recent);
  const [id, setId] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const orderId = query.get('id') ?? '';
    queueMicrotask(() => {
      setId(orderId);
      setSubmitted(orderId);
      setConfirmed(query.get('confirmation') === '1');
    });
  }, []);
  const order = orders.find((item) => item.id === submitted);
  return (
    <div className="wrap inner-page narrow order-tracking-page">
      <Crumb>Suivi</Crumb>
      <div className="order-tracking-card">
        <p className="eyebrow">Espace commande</p>
        <h1>Suivi de commande</h1>
        <p className="muted">
          Utilise la référence affichée lors de la confirmation.
        </p>
        {confirmed && order && (
          <p className="notice" role="status">
            <BadgeCheck size={18} /> Commande fictive confirmée. Référence{' '}
            {order.id}.
          </p>
        )}
        <form
          className="search-bar panel"
          onSubmit={(event) => {
            event.preventDefault();
            setConfirmed(false);
            setSubmitted(id.trim().toUpperCase());
          }}
        >
          <input
            placeholder="Ex. JL-1001"
            aria-label="Numéro de commande"
            value={id}
            onChange={(event) => setId(event.target.value)}
            required
          />
          <button className="button dark">Suivre</button>
        </form>
        {recent.length > 0 && (
          <p>
            Dernières commandes sur cet appareil&nbsp;{' '}
            {recent.map((value) => (
              <button
                className="text-link"
                key={value}
                onClick={() => {
                  setId(value);
                  setSubmitted(value);
                  setConfirmed(false);
                }}
              >
                {value}
              </button>
            ))}
          </p>
        )}
        {submitted &&
          (order ? (
            <article className="panel stack">
              <h2>{order.id}</h2>
              <p>{order.status}</p>
              {config.features.tracking && (
                <ShipmentTracking key={order.id} order={order} />
              )}
              {order.lines.map((line) => (
                <p key={line.key}>
                  {line.quantity} × {line.name} · {line.size}
                </p>
              ))}
            </article>
          ) : (
            <p role="status">Commande introuvable.</p>
          ))}
      </div>
    </div>
  );
}
