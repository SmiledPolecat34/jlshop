'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useShop } from '@/commerce/store';
import { type StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import {
  carriers,
  demoShipment,
  mockShipping,
  type Shipment,
} from '@/commerce/shipping';
import { Heading } from './heading';
import type { Order } from '@/commerce/data';

const emptyShipment: Shipment = {
  tracking: '',
  carrier: '',
  orderId: '',
  recipient: '',
  postalCode: '',
};

export function Shipping({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  const update = useShop((state) => state.updateOrders);
  const [draft, setDraft] = useState(emptyShipment);
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const [shipped, setShipped] = useState('');
  const [reading, setReading] = useState(false);
  const [picked, setPicked] = useState('');
  const uploadVersion = useRef(0);
  const contextOrder = useRef('');
  const { matches, suggested } = mockShipping.match(orders, draft);
  const orderId = picked || suggested;
  const hasClues = Boolean(
    draft.orderId.trim() || draft.recipient.trim() || draft.postalCode.trim(),
  );
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    if (id) {
      contextOrder.current = id;
      queueMicrotask(() => setDraft((item) => ({ ...item, orderId: id })));
    }
  }, []);
  useEffect(
    () => () => {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    },
    [url],
  );

  function editClue(
    key: 'orderId' | 'recipient' | 'postalCode',
    value: string,
  ) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setPicked('');
    setShipped('');
    setMessage('');
  }

  const waiting = orders.filter((order) => order.status !== 'Expédiée');
  const sent = orders.filter((order) => order.tracking);
  function prefill(order: Order) {
    setDraft({
      ...emptyShipment,
      orderId: order.id,
      recipient: order.customer,
      postalCode: order.postalCode ?? '',
    });
    setPicked(order.id);
    setShipped('');
    setMessage('Commande ' + order.id + ' reprise. Ajoute le numéro de suivi.');
  }
  async function copyTracking(order: Order) {
    try {
      await navigator.clipboard.writeText(order.tracking ?? '');
      setMessage('Numéro de suivi de ' + order.id + ' copié.');
    } catch {
      setMessage('Copie impossible : sélectionne le numéro à la main.');
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    if (
      file.type !== 'application/pdf' &&
      !file.name.toLowerCase().endsWith('.pdf')
    ) {
      setMessage('Choisis un fichier PDF.');
      return;
    }
    const version = ++uploadVersion.current;
    setUrl(URL.createObjectURL(file));
    setDraft({ ...emptyShipment, orderId: contextOrder.current });
    setReading(true);
    setShipped('');
    setPicked('');
    setMessage('Lecture du PDF…');
    try {
      const result = await mockShipping.readPdf(file);
      if (version !== uploadVersion.current) return;
      setDraft({
        ...result,
        orderId: result.orderId || contextOrder.current,
      });
      setMessage(
        result.tracking
          ? 'Numéro extrait. Vérifie les informations.'
          : 'Aucun numéro détecté. Renseigne les informations manuellement.',
      );
    } catch {
      if (version === uploadVersion.current)
        setMessage(
          'Lecture automatique indisponible. Renseigne les informations manuellement.',
        );
    } finally {
      if (version === uploadVersion.current) setReading(false);
    }
  }

  function validate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const assignment = mockShipping.prepareAssignment(
      useShop.getState().orders,
      draft,
      picked,
    );
    if ('error' in assignment) {
      setMessage(assignment.error);
      return;
    }
    const { id, tracking, carrier } = assignment;
    update([id], (order) => ({
      ...order,
      carrier,
      tracking,
      status: 'Expédiée',
    }));
    setShipped(id);
    setMessage('Expédition enregistrée pour ' + id + '.');
  }
  return (
    <>
      <Heading
        title="Expéditions"
        eyebrow="Logistique"
        metrics={[
          { label: 'À expédier', value: waiting.length },
          { label: 'Expédiées', value: orders.length - waiting.length },
          { label: 'Avec suivi', value: sent.length },
        ]}
      >
        Prévisualiser un bordereau et associer un suivi à une commande.
      </Heading>
      {config.features.tracking ? (
        <div className="order-layout">
          {config.features.pdf && (
            <div className="panel stack">
              <h2>Bordereau PDF</h2>
              <label>
                Importer un bordereau PDF
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={(event) => void upload(event.target.files?.[0])}
                />
              </label>
              <div className="admin-actions">
                <button
                  className="button outline"
                  onClick={() => {
                    uploadVersion.current++;
                    setReading(false);
                    setShipped('');
                    setPicked('');
                    setUrl('/bordereau-gofo-demo.pdf');
                    setDraft(demoShipment);
                    setMessage(
                      'Bordereau fictif chargé. Vérifie les informations.',
                    );
                  }}
                >
                  Charger l’exemple GOFO
                </button>
                <a
                  className="text-link"
                  href="/bordereau-gofo-demo.pdf"
                  download
                >
                  Télécharger l’exemple
                </a>
              </div>
              {url && (
                <iframe
                  className="pdf-preview"
                  src={url}
                  title="Prévisualisation du bordereau"
                />
              )}
            </div>
          )}
          <form className="panel stack" onSubmit={validate}>
            <h2>Vérifier et expédier</h2>
            <label>
              Numéro de suivi
              <input
                value={draft.tracking}
                required
                onChange={(event) =>
                  setDraft({ ...draft, tracking: event.target.value })
                }
              />
            </label>
            <label>
              Transporteur
              <input
                value={draft.carrier}
                required
                list="known-carriers"
                onChange={(event) =>
                  setDraft({ ...draft, carrier: event.target.value })
                }
              />
              <datalist id="known-carriers">
                {carriers.map((carrier) => (
                  <option key={carrier} value={carrier} />
                ))}
              </datalist>
            </label>
            <label>
              Référence commande
              <input
                value={draft.orderId}
                onChange={(event) => editClue('orderId', event.target.value)}
              />
            </label>
            <div className="two-fields">
              <label>
                Nom du destinataire
                <input
                  value={draft.recipient}
                  onChange={(event) =>
                    editClue('recipient', event.target.value)
                  }
                />
              </label>
              <label>
                Code postal
                <input
                  value={draft.postalCode}
                  inputMode="numeric"
                  pattern="[0-9]{5}"
                  maxLength={5}
                  onChange={(event) =>
                    editClue('postalCode', event.target.value)
                  }
                />
              </label>
            </div>
            {hasClues && (
              <section
                className="match-results stack"
                aria-label={accessibleLabel(config, 'shipmentMatching')}
              >
                {suggested ? (
                  <p className="muted">
                    Suggestion : <strong>{suggested}</strong>
                  </p>
                ) : (
                  <p className="muted">
                    {matches.length
                      ? 'Correspondance incertaine. Sélectionne la commande manuellement.'
                      : 'Aucune commande ne correspond aux indices saisis.'}
                  </p>
                )}
                {!!matches.length && (
                  <ul>
                    {matches
                      .slice(0, 5)
                      .map(({ order, evidence, conflict }) => (
                        <li key={order.id}>
                          <strong>
                            {order.id} · {order.customer}
                          </strong>{' '}
                          {order.postalCode && ' · ' + order.postalCode}
                          <small className="muted">
                            {evidence.join(' · ')}
                            {conflict && ' · Indices divergents'}
                          </small>
                        </li>
                      ))}
                  </ul>
                )}
              </section>
            )}
            <label>
              Commande à associer
              <select
                value={orderId}
                onChange={(event) => {
                  setPicked(event.target.value);
                  setShipped('');
                  setMessage('');
                }}
              >
                <option value="">Sélectionner manuellement</option>
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.id} · {order.customer}
                    {order.postalCode ? ' · ' + order.postalCode : ''}
                  </option>
                ))}
              </select>
            </label>
            <button className="button dark" disabled={reading}>
              Valider l’expédition
            </button>
            {shipped && (
              <div className="admin-actions">
                <button
                  className="button outline"
                  type="button"
                  onClick={() =>
                    setMessage('Notification simulée pour ' + shipped + '.')
                  }
                >
                  Simuler la notification
                </button>
                <Link className="text-link" href={'/suivi?id=' + shipped}>
                  Voir le suivi client
                </Link>
              </div>
            )}
            {message && (
              <p className="notice" role="status">
                {message}
              </p>
            )}
          </form>
          <section className="panel stack" aria-labelledby="queue-title">
            <h2 id="queue-title">File d’expédition</h2>
            {!waiting.length && <p className="muted">Toutes les commandes sont expédiées.</p>}
            <ul className="admin-queue" aria-label="Commandes à expédier">
              {waiting.map((order) => (
                <li key={order.id}>
                  <span>
                    <strong>{order.id}</strong> · {order.status}
                  </span>
                  <button type="button" className="text-link" onClick={() => prefill(order)}>
                    Préparer <span className="sr-only">{order.id}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {sent.length > 0 && (
            <section className="panel stack" aria-labelledby="sent-title">
              <h2 id="sent-title">Suivis enregistrés</h2>
              <ul className="admin-queue">
                {sent.map((order) => (
                  <li key={order.id}>
                    <span>
                      <strong>{order.id}</strong> · {order.carrier} · {order.tracking}
                    </span>
                    <button type="button" className="text-link" onClick={() => void copyTracking(order)}>
                      Copier <span className="sr-only">le suivi de {order.id}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <p>La gestion du suivi est désactivée.</p>
      )}
    </>
  );
}
