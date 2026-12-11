'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useShop } from '@/commerce/store';
import { type StoreConfig } from '@/commerce/config';
import { euros, orderStatuses, total, type OrderStatus } from '@/commerce/data';
import { mockOrders } from '@/commerce/services';
import { ShipmentTracking } from '../shipment-tracking';
import { LineOptions } from '../order-options';
import { Button } from '../ui/button';
import { Download } from 'lucide-react';
import { downloadCsv } from '@/commerce/csv';
import { FilterChips, Heading } from './heading';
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
  const [only, setOnly] = useState<'' | OrderStatus>('');
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const id = params.get('id');
    const asked = orderStatuses.find((item) => item === params.get('statut'));
    if (id) queueMicrotask(() => setActive(id));
    if (asked) queueMicrotask(() => setOnly(asked));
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

  const needle = filter.trim().toLowerCase();
  const shown = orders.filter(
    (item) =>
      (!only || item.status === only) &&
      (item.id + ' ' + item.customer + ' ' + item.email + ' ' + item.status)
        .toLowerCase()
        .includes(needle),
  );
  function exportOrders() {
    // La sélection prime sur le filtre.
    const rows = selected.length ? orders.filter((item) => selected.includes(item.id)) : shown;
    downloadCsv('commandes-jlshop.csv', [
      ['Référence', 'Date', 'Client', 'E-mail', 'Statut', 'Articles', 'Total (€)', 'Suivi'],
      ...rows.map((item) => [
        item.id,
        new Date(item.date).toLocaleDateString('fr-FR'),
        item.customer,
        item.email,
        item.status,
        item.lines.map((line) => line.quantity + ' × ' + line.name + ' (' + line.size + ')').join(', '),
        total(item.lines),
        item.tracking ?? '',
      ]),
    ]);
  }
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
      <Heading
        title="Commandes"
        eyebrow="Ventes"
        metrics={[
          { label: 'À transmettre', value: orders.filter((item) => item.status === 'À transmettre').length },
          { label: 'À vérifier', value: orders.filter((item) => item.status === 'À vérifier').length },
          { label: 'Chiffre total', value: euros(orders.reduce((sum, item) => sum + total(item.lines), 0)) },
        ]}
        actions={
          <button type="button" className="dash-button is-main" onClick={exportOrders}>
            <Download size={17} aria-hidden="true" />
            Exporter en CSV
          </button>
        }
      >
        Suivi des commandes fictives et préparation fournisseur.
      </Heading>
      <div className="order-layout">
        <div className="panel stack">
          <FilterChips
            label="Filtrer les commandes"
            value={only}
            onChange={setOnly}
            options={[
              { value: '', label: 'Toutes', count: orders.length },
              ...orderStatuses.map((item) => ({
                value: item,
                label: item,
                count: orders.filter((order) => order.status === item).length,
              })),
            ]}
          />
          <label>
            Filtrer les commandes
            <input
              type="search"
              value={filter}
              placeholder="Référence, nom, e-mail ou statut"
              onChange={(event) => setFilter(event.target.value)}
            />
          </label>
          {selected.length > 0 && (
            <div className="admin-bulk" role="group" aria-label="Actions sur la sélection">
              <strong>{selected.length} commande(s) sélectionnée(s)</strong>
              <label>
                Passer la sélection au statut
                <select
                  value=""
                  onChange={(event) => {
                    const next = event.target.value as OrderStatus;
                    update(selected, (item) => ({ ...item, status: next }));
                  }}
                >
                  <option value="" disabled>
                    Choisir un statut
                  </option>
                  {orderStatuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
              <button type="button" className="text-link" onClick={() => setSelected([])}>
                Tout désélectionner
              </button>
            </div>
          )}
          {!shown.length && <p className="muted">Aucune commande ne correspond.</p>}
          <div className="order-list">
            {shown.map((item) => (
                <div
                  key={item.id}
                  className={
                    'order-row ' + (order?.id === item.id ? 'active' : '')
                  }
                >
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
                    {config.features.suppliers &&
                      ' · ' +
                        (suppliers.find((item) => item.id === line.supplier)
                          ?.name ?? 'Fournisseur non associé')}
                  </p>
                  <LineOptions line={line} />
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
