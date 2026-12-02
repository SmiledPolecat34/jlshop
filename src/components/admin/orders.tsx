'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useShop } from '@/commerce/store';
import { type StoreConfig } from '@/commerce/config';
import { euros, orderStatuses, total, type OrderStatus } from '@/commerce/data';
import { mockOrders } from '@/commerce/services';
import { ShipmentTracking } from '../shipment-tracking';
import { Button } from '../ui/button';
import { Heading } from './heading';
import { accessibleLabel } from '@/commerce/accessibility';

export function Orders({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  const suppliers = useShop((state) => state.suppliers);
  const update = useShop((state) => state.updateOrders);
  const [active, setActive] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [supplier, setSupplier] = useState('');
  const [draft, setDraft] = useState('');
  const [prepared, setPrepared] = useState<{
    ids: string[];
    supplier: string;
  }>();
  const [status, setStatus] = useState('');
  const [filter, setFilter] = useState('');
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    if (id) queueMicrotask(() => setActive(id));
  }, []);
  const order = orders.find((item) => item.id === active) ?? orders[0];
  const group = selected.length
    ? orders.filter((item) => selected.includes(item.id))
    : order
      ? [order]
      : [];
  const supplierIds = [
    ...new Set(
      group
        .flatMap((item) => item.lines.map((line) => line.supplier))
        .filter(Boolean),
    ),
  ];
  const chosen = supplierIds.includes(supplier)
    ? supplier
    : (supplierIds[0] ?? '');
  const selectedSupplier = suppliers.find((item) => item.id === chosen);

  function prepare() {
    const relevant = group.filter((item) =>
      item.lines.some((line) => line.supplier === chosen),
    );
    setDraft(mockOrders.buildSupplierMessage(relevant, chosen));
    setPrepared({ ids: relevant.map((item) => item.id), supplier: chosen });
    setStatus('');
  }
  function confirm() {
    if (!prepared) return;
    update(prepared.ids, (item) =>
      mockOrders.markTransmitted(item, prepared.supplier),
    );
    setStatus('Transmission enregistrée pour ' + prepared.ids.join(', ') + '.');
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus('Message copié.');
    } catch {
      setStatus('Sélectionne le message pour le copier manuellement.');
    }
  }
  return (
    <>
      <Heading title="Commandes">
        Suivi des commandes fictives et préparation fournisseur.
      </Heading>
      <div className="order-layout">
        <div className="panel stack">
          <label>
            Filtrer les commandes
            <input
              type="search"
              value={filter}
              placeholder="Référence, nom ou statut"
              onChange={(event) => setFilter(event.target.value)}
            />
          </label>
          <div className="order-list">
            {orders
              .filter((item) =>
                (item.id + ' ' + item.customer + ' ' + item.status)
                  .toLowerCase()
                  .includes(filter.toLowerCase()),
              )
              .map((item) => (
                <div
                  key={item.id}
                  className={
                    'order-row ' + (order?.id === item.id ? 'active' : '')
                  }
                >
                  {config.features.whatsapp && config.features.suppliers && (
                    <input
                      type="checkbox"
                      aria-label={accessibleLabel(config, 'orderSelect') + ' ' + item.id}
                      checked={selected.includes(item.id)}
                      onChange={(event) => {
                        setSelected(
                          event.target.checked
                            ? [...selected, item.id]
                            : selected.filter((id) => id !== item.id),
                        );
                        setPrepared(undefined);
                      }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActive(item.id);
                      setPrepared(undefined);
                      setStatus('');
                    }}
                  >
                    <strong>{item.id}</strong> · {item.customer}
                  </button>
                  <span className="status-tag">{item.status}</span>
                </div>
              ))}
          </div>
        </div>
        {order && (
          <div className="stack">
            <article className="panel stack">
              <h2>
                {order.id} · {order.customer}
              </h2>
              <p className="muted">
                {new Date(order.date).toLocaleDateString('fr-FR')} ·{' '}
                {euros(total(order.lines))}
                {order.postalCode && ' · ' + order.postalCode}
              </p>
              {order.lines.map((line) => (
                <div key={line.key}>
                  <strong>
                    {line.quantity} × {line.name}
                  </strong>
                  <p className="muted">
                    Taille {line.size}
                    {line.printing && ' · ' + line.printing}
                    {config.features.suppliers &&
                      ' · ' +
                        (suppliers.find((item) => item.id === line.supplier)
                          ?.name ?? 'Fournisseur non associé')}
                  </p>
                </div>
              ))}
              <label>
                Statut
                <select
                  value={order.status}
                  onChange={(event) => {
                    const status = event.target.value as OrderStatus;
                    update([order.id], (item) => ({ ...item, status }));
                  }}
                >
                  {orderStatuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              {config.features.tracking && (
                <ShipmentTracking key={order.id} order={order} />
              )}
              {config.features.tracking && (
                <Link
                  className="text-link"
                  href={'/admin/expeditions?id=' + order.id}
                >
                  Renseigner une expédition
                </Link>
              )}
            </article>
            {config.features.whatsapp && config.features.suppliers && (
              <article className="panel stack">
                <h2>Message fournisseur</h2>
                <p className="muted">
                  {selected.length
                    ? selected.length + ' commande(s) sélectionnée(s)'
                    : 'Commande ' + order.id}
                </p>
                <label>
                  Fournisseur
                  <select
                    value={chosen}
                    onChange={(event) => {
                      setSupplier(event.target.value);
                      setPrepared(undefined);
                    }}
                  >
                    {!chosen && (
                      <option value="">Aucun fournisseur associé</option>
                    )}
                    {supplierIds.map((id) => (
                      <option key={id} value={id}>
                        {suppliers.find((item) => item.id === id)?.name ?? id}
                        {suppliers.find((item) => item.id === id)?.archived &&
                          ' (supprimé)'}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedSupplier?.whatsapp && (
                  <p className="muted">
                    WhatsApp fictif · {selectedSupplier.whatsapp}
                  </p>
                )}
                <Button disabled={!chosen} onClick={prepare}>
                  Préparer le message
                </Button>
                {prepared && (
                  <>
                    <label>
                      Message WhatsApp
                      <textarea
                        rows={6}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                      />
                    </label>
                    <div className="admin-actions">
                      <Button variant="outline" onClick={() => void copy()}>
                        Copier
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() =>
                          setStatus(
                            'Ouverture WhatsApp simulée. ' +
                              (selectedSupplier?.whatsapp
                                ? 'Destinataire ' +
                                  selectedSupplier.whatsapp +
                                  '. '
                                : '') +
                              'Message prérempli : ' +
                              draft.length +
                              ' caractères.',
                          )
                        }
                      >
                        Simuler WhatsApp
                      </Button>
                      <Button onClick={confirm}>
                        Confirmer la transmission
                      </Button>
                    </div>
                  </>
                )}
                {status && (
                  <p className="notice" role="status">
                    {status}
                  </p>
                )}
              </article>
            )}
          </div>
        )}
      </div>
    </>
  );
}
