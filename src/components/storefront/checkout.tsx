'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BadgeCheck, ShoppingBag } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { delivery, euros, total, type Product } from '@/commerce/data';
import type { Address } from '@/commerce/account';
import {
  defaultDeliveryOption,
  deliveryCost,
  deliveryOptions,
} from '@/commerce/delivery-options';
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
  const account = useShop((state) =>
    state.accounts.find((item) => item.id === state.session),
  );
  const saveAccount = useShop((state) => state.saveAccount);
  const router = useRouter();
  const [choice, setChoice] = useState(defaultDeliveryOption);
  const [editing, setEditing] = useState(false);
  const subtotal = total(lines);
  const promotions = config.features.promotions;
  const selected =
    deliveryOptions.find((option) => option.id === choice) ??
    deliveryOptions[1];
  const fees = checkout
    ? deliveryCost(selected, subtotal, promotions)
    : delivery(subtotal, promotions);
  const savedAddress = account?.shipping;
  const askAddress = !savedAddress || editing;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    const customer = read('customer');
    const address: Address =
      askAddress || !savedAddress
        ? {
            name: customer,
            line1: read('line1'),
            postalCode: read('postal'),
            city: read('city'),
            phone: read('phone'),
          }
        : savedAddress;
    const id = order({
      customer,
      email: read('email'),
      postalCode: address.postalCode || undefined,
      address,
      shipping: {
        carrier: selected.carrier,
        label: selected.label,
        days: selected.days,
        cost: fees,
      },
    });
    if (id && account && askAddress && data.get('save'))
      saveAccount(account.id, { shipping: address });
    if (id) router.push('/suivi?id=' + id + '&confirmation=1');
  }
  return (
    <div className="wrap inner-page">
      <Crumb trail={checkout ? [['Panier', '/panier']] : []}>
        {checkout ? 'Commande' : 'Panier'}
      </Crumb>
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
          <aside className="panel stack checkout-panel">
            <h2>Récapitulatif</h2>
            <div className="spread">
              <span>Sous-total</span>
              <span>{euros(subtotal)}</span>
            </div>
            <div className="spread">
              <span>
                Livraison{checkout ? ' · ' + selected.carrier : ''}
              </span>
              <span>{fees ? euros(fees) : 'Offerte'}</span>
            </div>
            <div className="spread">
              <strong>Total</strong>
              <strong>{euros(subtotal + fees)}</strong>
            </div>
            {checkout ? (
              <form
                className="stack checkout-form"
                onSubmit={submit}
                key={account?.id ?? 'invite'}
              >
                <fieldset>
                  <legend>Coordonnées</legend>
                  <label>
                    Nom complet
                    <input
                      name="customer"
                      required
                      autoComplete="name"
                      defaultValue={account?.displayName}
                    />
                  </label>
                  <label>
                    Adresse e-mail
                    <input
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      defaultValue={account?.email}
                      readOnly={!!account}
                    />
                  </label>
                  {!account && (
                    <p className="checkout-hint">
                      Tu as un compte ?{' '}
                      <Link href="/compte">Connecte-toi</Link> pour retrouver
                      ton adresse et suivre ta commande.
                    </p>
                  )}
                </fieldset>
                <fieldset>
                  <legend>Adresse de livraison</legend>
                  {!askAddress && savedAddress ? (
                    <div className="checkout-address">
                      <address>
                        {savedAddress.name}
                        <br />
                        {savedAddress.line1}
                        <br />
                        {savedAddress.postalCode} {savedAddress.city}
                        {savedAddress.phone && (
                          <>
                            <br />
                            {savedAddress.phone}
                          </>
                        )}
                      </address>
                      <button
                        type="button"
                        className="text-link"
                        onClick={() => setEditing(true)}
                      >
                        Modifier
                      </button>
                    </div>
                  ) : (
                    <>
                      {account && !savedAddress && (
                        <p className="checkout-hint">
                          Aucune adresse enregistrée : renseigne-la ici.
                        </p>
                      )}
                      <label>
                        Adresse
                        <input
                          name="line1"
                          required
                          autoComplete="address-line1"
                          defaultValue={savedAddress?.line1}
                        />
                      </label>
                      <div className="two-fields">
                        <label>
                          Code postal
                          <input
                            name="postal"
                            required
                            autoComplete="postal-code"
                            inputMode="numeric"
                            pattern="[0-9]{5}"
                            maxLength={5}
                            defaultValue={savedAddress?.postalCode}
                          />
                        </label>
                        <label>
                          Ville
                          <input
                            name="city"
                            required
                            autoComplete="address-level2"
                            defaultValue={savedAddress?.city}
                          />
                        </label>
                      </div>
                      <label>
                        Téléphone (facultatif)
                        <input
                          name="phone"
                          autoComplete="tel"
                          inputMode="tel"
                          defaultValue={savedAddress?.phone}
                        />
                      </label>
                      {account && (
                        <label className="check">
                          <input name="save" type="checkbox" defaultChecked />{' '}
                          Enregistrer cette adresse sur mon compte
                        </label>
                      )}
                    </>
                  )}
                </fieldset>
                <fieldset>
                  <legend>Mode de livraison</legend>
                  <div className="delivery-options">
                    {deliveryOptions.map((option) => {
                      const cost = deliveryCost(option, subtotal, promotions);
                      return (
                        <label
                          key={option.id}
                          className={
                            'delivery-option' +
                            (choice === option.id ? ' on' : '')
                          }
                        >
                          <input
                            type="radio"
                            name="delivery"
                            value={option.id}
                            checked={choice === option.id}
                            onChange={() => setChoice(option.id)}
                          />
                          <span className="delivery-radio" aria-hidden="true" />
                          <span className="delivery-text">
                            <strong>{option.carrier}</strong>
                            <small>
                              {option.label} · {option.days}
                            </small>
                          </span>
                          <b>{cost ? euros(cost) : 'Offerte'}</b>
                        </label>
                      );
                    })}
                  </div>
                  <p className="checkout-hint">Tarifs de démonstration.</p>
                </fieldset>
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
  const account = useShop((state) =>
    state.accounts.find((item) => item.id === state.session),
  );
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
            {order.id}.{' '}
            {account && (
              <Link href="/compte/commandes">Voir mes commandes</Link>
            )}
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
              {order.shipping && (
                <p>
                  Livraison {order.shipping.carrier} · {order.shipping.label} (
                  {order.shipping.days}) ·{' '}
                  {order.shipping.cost ? euros(order.shipping.cost) : 'offerte'}
                </p>
              )}
              {order.address && (
                <p>
                  Adresse : {order.address.line1}, {order.address.postalCode}{' '}
                  {order.address.city}
                </p>
              )}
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
