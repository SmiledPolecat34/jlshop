'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useNavigation } from './navigation';
import { BadgeCheck, Gift, ShoppingBag } from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import {
  delivery,
  euros,
  total,
  type OrderStatus,
  type Product,
} from '@/commerce/data';
import type { Address } from '@/commerce/account';
import {
  defaultDeliveryOption,
  deliveryCost,
  deliveryOptions,
} from '@/commerce/delivery-options';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { ProductImage } from '../shared';
import { Crumb } from './chrome';
import { Quantity } from './product';
import { ShipmentTracking } from '../shipment-tracking';
import { LineOptions } from '../order-options';
import { flockOfferFrom, jerseyCount, lineFees } from '@/commerce/flock-offer';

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
  const navigation = useNavigation();
  const [choice, setChoice] = useState(defaultDeliveryOption);
  const [editing, setEditing] = useState(false);
  const subtotal = total(lines);
  const withFlocking = lines.some((line) => (line.options ?? []).some((option) => option.fee));
  const flockOffered = lines.some((line) => line.flockOffered);
  const missingJerseys = Math.max(0, flockOfferFrom - jerseyCount(lines));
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
    if (id) navigation.push('/suivi?id=' + id + '&confirmation=1');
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
                      {line.options?.find((option) => option.label === 'Version')
                        ? ' · Version ' +
                          line.options
                            .find((option) => option.label === 'Version')!
                            .value.toLowerCase()
                        : ''}
                      {line.printing ? ' · ' + line.printing : ''}
                      {line.flockOffered && lineFees(line) ? ' · flocage offert' : ''}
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
            {withFlocking && config.features.flockOffer && (
              <p className={'flock-offer' + (flockOffered ? ' on' : '')} role="status">
                <Gift size={16} aria-hidden="true" />
                <span>
                  {flockOffered ? (
                    <>
                      <b>Flocage offert</b> : {flockOfferFrom} maillots ou plus.
                    </>
                  ) : (
                    <>
                      Plus que <b>{missingJerseys} maillot{missingJerseys > 1 ? 's' : ''}</b>{' '}
                      pour avoir le flocage offert.
                    </>
                  )}
                </span>
              </p>
            )}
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

const trackingDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const trackingSteps = [
  'Commande enregistrée',
  'En cours de préparation',
  'Colis expédié',
] as const;

function trackingStepIndex(status: OrderStatus): number {
  if (status === 'Expédiée') return 2;
  if (status === 'À transmettre') return 0;
  return 1;
}

export function Tracking({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  const overrides = useShop((state) => state.overrides);
  const recent = useShop((state) => state.recent);
  const account = useShop((state) =>
    state.accounts.find((item) => item.id === state.session),
  );
  const [id, setId] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const search = useNavigation().search.toString();
  useEffect(() => {
    const query = new URLSearchParams(search);
    const orderId = query.get('id') ?? '';
    queueMicrotask(() => {
      setId(orderId);
      setSubmitted(orderId);
      setConfirmed(query.get('confirmation') === '1');
    });
  }, [search]);
  const order = orders.find((item) => item.id === submitted);
  const productsById = new Map(
    catalog(overrides).map((item) => [item.id, item]),
  );
  const itemCount =
    order?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0;
  const orderSubtotal = order ? total(order.lines) : 0;
  const orderTotal = orderSubtotal + (order?.shipping?.cost ?? 0);
  const currentStep = order ? trackingStepIndex(order.status) : 0;

  return (
    <div className="wrap inner-page info-page order-tracking-page">
      <Crumb>Suivi</Crumb>
      <p className="eyebrow">Espace commande</p>
      <h1>Suivi de commande</h1>
      <p className="info-lead">
        Saisis la référence affichée lors de la confirmation (ex. JL-1001) pour
        consulter l’état de ton colis.
      </p>

      {confirmed && order && (
        <p className="tracking-notice" role="status">
          <BadgeCheck size={18} aria-hidden="true" />
          <span>
            Commande fictive confirmée. Référence <strong>{order.id}</strong>.{' '}
            {account && (
              <Link href="/compte/commandes">Voir mes commandes</Link>
            )}
          </span>
        </p>
      )}

      <form
        className="tracking-search"
        onSubmit={(event) => {
          event.preventDefault();
          setConfirmed(false);
          setSubmitted(id.trim().toUpperCase());
        }}
      >
        <input
          placeholder="Ex. JL-1001"
          aria-label={accessibleLabel(config, 'trackingNumber')}
          value={id}
          onChange={(event) => setId(event.target.value)}
          required
        />
        <button className="button dark">Suivre</button>
      </form>

      {recent.length > 0 && (
        <div className="tracking-recent">
          <span>Commandes récentes</span>
          <div className="tracking-chips">
            {recent.map((value) => (
              <button
                type="button"
                className={
                  'tracking-chip' + (value === submitted ? ' is-active' : '')
                }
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
          </div>
        </div>
      )}

      {submitted &&
        (order ? (
          <article className="tracking-result">
            <header className="tracking-result-head">
              <div>
                <h2>{order.id}</h2>
                <p className="tracking-subtitle">
                  {trackingDate.format(new Date(order.date))} · {itemCount}{' '}
                  {itemCount > 1 ? 'articles' : 'article'} ·{' '}
                  {euros(orderTotal)}
                </p>
              </div>
              <span className="status-pill">{order.status}</span>
            </header>

            <ol
              className="tracking-steps"
              aria-label="Avancement de la commande"
            >
              {trackingSteps.map((label, index) => (
                <li
                  key={label}
                  className={
                    index < currentStep
                      ? 'is-done'
                      : index === currentStep
                        ? 'is-current'
                        : ''
                  }
                >
                  <span className="tracking-dot" aria-hidden="true" />
                  <span>{label}</span>
                </li>
              ))}
            </ol>

            {config.features.tracking &&
              (order.tracking ? (
                <ShipmentTracking key={order.id} order={order} />
              ) : (
                <p className="tracking-pending">
                  Le numéro de suivi sera disponible dès l’expédition du colis.
                </p>
              ))}

            {(order.shipping || order.address) && (
              <div className="tracking-meta">
                {order.shipping && (
                  <div>
                    <span className="tracking-label">Mode de livraison</span>
                    <p>
                      {order.shipping.carrier} · {order.shipping.label} (
                      {order.shipping.days}) ·{' '}
                      {order.shipping.cost
                        ? euros(order.shipping.cost)
                        : 'offerte'}
                    </p>
                  </div>
                )}
                {order.address && (
                  <div>
                    <span className="tracking-label">Adresse de livraison</span>
                    <p>
                      {order.address.line1}, {order.address.postalCode}{' '}
                      {order.address.city}
                    </p>
                  </div>
                )}
              </div>
            )}

            <section className="tracking-lines" aria-label="Articles">
              <span className="tracking-label">
                {order.lines.length > 1 ? 'Articles' : 'Article'}
              </span>
              <ul>
                {order.lines.map((line) => {
                  const product = productsById.get(line.product);
                  return (
                    <li key={line.key} className="tracking-line">
                      {product && (
                        <div className="tracking-thumb">
                          <ProductImage product={product} />
                        </div>
                      )}
                      <div className="tracking-line-info">
                        <strong>
                          {line.quantity} × {line.name}
                        </strong>
                        <p>Taille {line.size}</p>
                        <LineOptions line={line} />
                      </div>
                      <span className="tracking-line-price">
                        {euros(line.quantity * line.unitPrice)}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className="tracking-total">
                <span>Total</span>
                <strong>{euros(orderTotal)}</strong>
              </div>
            </section>
          </article>
        ) : (
          <div className="tracking-empty" role="status">
            <strong>Commande introuvable.</strong>
            <p>
              Aucune commande ne correspond à « {submitted} ». Vérifie ta
              référence ou consulte ton espace compte.
            </p>
          </div>
        ))}
    </div>
  );
}
