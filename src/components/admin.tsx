'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Boxes,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Home as HomeIcon,
  Images,
  LayoutDashboard,
  Settings,
  Truck,
  Users,
} from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import {
  defaultConfig,
  featureLabels,
  type StoreConfig,
} from '@/commerce/config';
import {
  euros,
  orderStatuses,
  products,
  suppliers,
  total,
  type Order,
  type OrderStatus,
} from '@/commerce/data';
import {
  demoShipment,
  estimateMatches,
  readShippingPdf,
  type Shipment,
} from '@/commerce/shipping';
import { Logo, ProductImage, theme, useLocalShop } from './shared';
import { Home } from './storefront';
import { Button } from './ui/button';

const links = [
  ['/admin', 'Tableau de bord', LayoutDashboard],
  ['/admin/commandes', 'Commandes', ClipboardList],
  ['/admin/produits', 'Produits', Boxes],
  ['/admin/fournisseurs', 'Fournisseurs', Users],
  ['/admin/expeditions', 'Expéditions', Truck],
  ['/admin/catalog-assistant', 'Assistant catalogue', Images],
  ['/admin/settings/storefront', 'Configuration boutique', Settings],
  ['/', 'Voir la boutique', HomeIcon],
] as const;

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="admin-head">
      <h1>{title}</h1>
      <p>{children}</p>
    </header>
  );
}

function Dashboard() {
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

function supplierMessage(orders: Order[], supplier: string) {
  return [
    'Bonjour, merci de préparer les articles suivants :',
    ...orders.flatMap((order) => [
      order.id,
      ...order.lines
        .filter((line) => line.supplier === supplier)
        .map(
          (line) =>
            `• ${line.quantity} × ${line.name} | taille ${line.size}${line.printing ? ' | flocage ' + line.printing : ''}`,
        ),
    ]),
    'Merci !',
  ].join('\n');
}

function Orders({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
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
      group.flatMap((item) => item.lines.map((line) => line.supplier)),
    ),
  ];
  const chosen = supplierIds.includes(supplier)
    ? supplier
    : (supplierIds[0] ?? '');

  function prepare() {
    const relevant = group.filter((item) =>
      item.lines.some((line) => line.supplier === chosen),
    );
    setDraft(supplierMessage(relevant, chosen));
    setPrepared({ ids: relevant.map((item) => item.id), supplier: chosen });
    setStatus('');
  }
  function confirm() {
    if (!prepared) return;
    update(prepared.ids, (item) => {
      const transmissions = [
        ...new Set([...item.transmissions, prepared.supplier]),
      ];
      const complete = item.lines.every((line) =>
        transmissions.includes(line.supplier),
      );
      return {
        ...item,
        transmissions,
        status:
          complete && item.status === 'À transmettre'
            ? 'Transmise'
            : item.status,
      };
    });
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
                      aria-label={'Sélectionner ' + item.id}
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
                          ?.name ?? line.supplier)}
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
              {config.features.tracking && order.tracking && (
                <p>
                  {order.carrier} · {order.tracking}
                </p>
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
                    {supplierIds.map((id) => (
                      <option key={id} value={id}>
                        {suppliers.find((item) => item.id === id)?.name ?? id}
                      </option>
                    ))}
                  </select>
                </label>
                <Button onClick={prepare}>Préparer le message</Button>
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
                            'Ouverture WhatsApp simulée. Message prérempli : ' +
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

function Suppliers({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  return (
    <>
      <Heading title="Fournisseurs">Répertoire de démonstration.</Heading>
      {config.features.suppliers ? (
        <div className="admin-grid">
          {suppliers.map((supplier) => (
            <article className="panel stack" key={supplier.id}>
              <h2>{supplier.name}</h2>
              <p>{supplier.scope}</p>
              <p className="muted">
                {
                  orders.filter((order) =>
                    order.lines.some((line) => line.supplier === supplier.id),
                  ).length
                }{' '}
                commande(s)
              </p>
              <Link className="text-link" href="/admin/commandes">
                Voir les commandes
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p>La gestion des fournisseurs est désactivée.</p>
      )}
    </>
  );
}

function Products() {
  const overrides = useShop((state) => state.overrides);
  const save = useShop((state) => state.updateProducts);
  const [selected, setSelected] = useState(products[0].id);
  const [message, setMessage] = useState('');
  const product = catalog(overrides).find((item) => item.id === selected)!;
  return (
    <>
      <Heading title="Produits">
        Modifier les données de démonstration du catalogue.
      </Heading>
      <div className="order-layout">
        <div className="panel order-list">
          {catalog(overrides).map((item) => (
            <button
              key={item.id}
              className={'order-row ' + (item.id === selected ? 'active' : '')}
              onClick={() => {
                setSelected(item.id);
                setMessage('');
              }}
            >
              <strong>{item.name}</strong>
              <span>{euros(item.price)}</span>
            </button>
          ))}
        </div>
        <form
          key={selected}
          className="panel stack"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const name = String(data.get('name')).trim();
            if (!name) return;
            save({
              [selected]: {
                name,
                price: Number(String(data.get('price')).replace(',', '.')),
              },
            });
            setMessage('Produit enregistré.');
          }}
        >
          <h2>Modifier le produit</h2>
          <div className="assistant-image">
            <ProductImage product={product} />
          </div>
          <label>
            Nom du produit
            <input name="name" defaultValue={product.name} required />
          </label>
          <label>
            Prix en euros
            <input
              name="price"
              type="number"
              step=".01"
              min="0"
              defaultValue={product.price}
              required
            />
          </label>
          <button className="button dark">Enregistrer le produit</button>
          <Link className="text-link" href={'/produit/' + selected}>
            Voir la fiche produit
          </Link>
          {message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
        </form>
      </div>
    </>
  );
}

const emptyShipment: Shipment = { tracking: '', carrier: '', orderId: '' };
function Shipping({ config }: { config: StoreConfig }) {
  const orders = useShop((state) => state.orders);
  const update = useShop((state) => state.updateOrders);
  const [draft, setDraft] = useState(emptyShipment);
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const [shipped, setShipped] = useState('');
  const [reading, setReading] = useState(false);
  const uploadVersion = useRef(0);
  const matches = estimateMatches(orders, draft);
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('id');
    if (id)
      queueMicrotask(() => setDraft((item) => ({ ...item, orderId: id })));
  }, []);
  useEffect(
    () => () => {
      if (url.startsWith('blob:')) URL.revokeObjectURL(url);
    },
    [url],
  );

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
    setReading(true);
    setShipped('');
    setMessage('Lecture du PDF…');
    try {
      const result = await readShippingPdf(file);
      if (version !== uploadVersion.current) return;
      setDraft((previous) => ({
        ...result,
        orderId: result.orderId || previous.orderId,
      }));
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
    const tracking = draft.tracking.trim().toUpperCase();
    const carrier = draft.carrier.trim();
    const id = draft.orderId.trim().toUpperCase();
    const current = useShop.getState().orders;
    if (!tracking || !carrier) {
      setMessage('Renseigne le numéro et le transporteur.');
      return;
    }
    if (!current.some((order) => order.id === id)) {
      setMessage(
        matches.length > 1
          ? 'Plusieurs commandes correspondent. Sélectionne la référence exacte.'
          : 'Sélectionne une commande existante.',
      );
      return;
    }
    if (
      current.some(
        (order) =>
          order.id !== id && order.tracking?.toUpperCase() === tracking,
      )
    ) {
      setMessage('Ce numéro est déjà associé à une autre commande.');
      return;
    }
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
      <Heading title="Expéditions">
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
                onChange={(event) =>
                  setDraft({ ...draft, carrier: event.target.value })
                }
              />
            </label>
            <label>
              Référence commande
              <input
                value={draft.orderId}
                required
                onChange={(event) =>
                  setDraft({ ...draft, orderId: event.target.value })
                }
              />
            </label>
            {matches.length > 1 && (
              <div className="stack muted">
                Correspondances multiples
                {matches.map((order) => (
                  <button
                    key={order.id}
                    type="button"
                    className="button outline"
                    onClick={() => setDraft({ ...draft, orderId: order.id })}
                  >
                    {order.id} · {order.customer}
                  </button>
                ))}
              </div>
            )}
            {matches.length === 1 && (
              <p className="muted">
                {matches[0].id} · {matches[0].customer}
              </p>
            )}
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
        </div>
      ) : (
        <p>La gestion du suivi est désactivée.</p>
      )}
    </>
  );
}

const sources = [
  {
    id: 'domicile',
    title: 'PSG domicile, deux étoiles',
    image: '/images/psg-domicile.jpeg',
    source: 'Photo transmise par JLSHOP',
    product: 'psg-domicile',
  },
  {
    id: 'jordan',
    title: 'PSG Édition Jordan',
    image: '/images/psg-jordan.jpeg',
    source: 'Photo transmise par JLSHOP',
    product: 'psg-jordan',
  },
];

async function normalizeImage(imageUrl: string) {
  const image = new window.Image();
  image.src = imageUrl;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 800;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas indisponible.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, 800, 800);
  const ratio = Math.min(752 / image.naturalWidth, 752 / image.naturalHeight);
  const width = image.naturalWidth * ratio;
  const height = image.naturalHeight * ratio;
  context.drawImage(
    image,
    (800 - width) / 2,
    (800 - height) / 2,
    width,
    height,
  );
  return canvas.toDataURL('image/webp', 0.88);
}

function CatalogAssistant({ config }: { config: StoreConfig }) {
  const save = useShop((state) => state.updateProducts);
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [processed, setProcessed] = useState<Record<string, string>>({});
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const results = sources
    .filter((source) => {
      const words = searched
        .toLowerCase()
        .split(/[^\p{L}]+/u)
        .filter(
          (word) =>
            word.length > 2 &&
            !['maillot', 'edition', 'étoiles'].includes(word),
        );
      return (
        searched &&
        (words.every((word) => source.title.toLowerCase().includes(word)) ||
          searched.toLowerCase().includes('psg'))
      );
    })
    .toSorted(
      (a, b) =>
        Number(searched.toLowerCase().includes(b.id)) -
        Number(searched.toLowerCase().includes(a.id)),
    );
  async function process() {
    setBusy(true);
    setMessage('');
    try {
      const entries = await Promise.all(
        sources
          .filter((source) => selected.includes(source.id))
          .map(
            async (source) =>
              [source.id, await normalizeImage(source.image)] as const,
          ),
      );
      setProcessed(Object.fromEntries(entries));
    } catch {
      setMessage('Le traitement a échoué. Réessaie avec un visuel.');
    } finally {
      setBusy(false);
    }
  }
  function importImages() {
    if (!rights) return;
    const destinations = Object.keys(processed).map(
      (id) =>
        targets[id] ?? sources.find((source) => source.id === id)!.product,
    );
    if (new Set(destinations).size !== destinations.length) {
      setMessage('Choisis une fiche différente pour chaque image de ce lot.');
      return;
    }
    save(
      Object.fromEntries(
        Object.values(processed).map((image, index) => [
          destinations[index],
          { image },
        ]),
      ),
    );
    setMessage('Import Shopify simulé. Le catalogue local a été mis à jour.');
  }
  return (
    <>
      <Heading title="Assistant catalogue">
        Rechercher parmi les visuels de démonstration et uniformiser leur
        format.
      </Heading>
      {config.features.assistant ? (
        <div className="stack">
          <form
            className="panel stack"
            onSubmit={(event) => {
              event.preventDefault();
              setSearched(query.trim());
              setSelected([]);
              setProcessed({});
              setMessage('');
              setRights(false);
            }}
          >
            <label>
              Nom du maillot
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="PSG domicile 2026/2027"
                required
              />
            </label>
            <button className="button dark" disabled={busy}>
              Simuler la recherche
            </button>
          </form>
          {searched && (
            <div className="panel stack">
              <h2>Résultats pour « {searched} »</h2>
              {!results.length && (
                <p>
                  Essaie « PSG domicile » ou « PSG Jordan » pour consulter les
                  photos disponibles.
                </p>
              )}
              <div className="assistant-results">
                {results.map((source) => (
                  <article key={source.id} className="stack">
                    <div className="assistant-image">
                      <Image
                        fill
                        unoptimized
                        sizes="280px"
                        src={source.image}
                        alt={source.title}
                      />
                    </div>
                    <label className="check">
                      <input
                        type={config.features.batch ? 'checkbox' : 'radio'}
                        name="source"
                        disabled={busy}
                        checked={selected.includes(source.id)}
                        onChange={(event) => {
                          setSelected(
                            config.features.batch
                              ? event.target.checked
                                ? [...selected, source.id]
                                : selected.filter((id) => id !== source.id)
                              : [source.id],
                          );
                          setProcessed({});
                          setRights(false);
                          setMessage('');
                        }}
                      />
                      {source.title}
                    </label>
                    <small className="muted">{source.source}</small>
                  </article>
                ))}
              </div>
              <button
                className="button dark"
                disabled={busy || !selected.length}
                onClick={() => void process()}
              >
                {busy ? 'Traitement…' : 'Uniformiser les visuels'}
              </button>
            </div>
          )}
          {Object.keys(processed).length > 0 && (
            <div className="panel stack">
              <h2>Avant / après</h2>
              {sources
                .filter((source) => processed[source.id])
                .map((source) => (
                  <article className="stack" key={source.id}>
                    <h3>{source.title}</h3>
                    <div className="assistant-compare">
                      <div className="assistant-image">
                        <Image
                          fill
                          unoptimized
                          sizes="280px"
                          src={source.image}
                          alt="Avant traitement"
                        />
                      </div>
                      <div className="assistant-image">
                        <Image
                          fill
                          unoptimized
                          sizes="280px"
                          src={processed[source.id]}
                          alt="Après traitement sur fond blanc"
                        />
                      </div>
                    </div>
                    <label>
                      Fiche produit
                      <select
                        value={targets[source.id] ?? source.product}
                        onChange={(event) =>
                          setTargets({
                            ...targets,
                            [source.id]: event.target.value,
                          })
                        }
                      >
                        {products.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </article>
                ))}
              <label className="check">
                <input
                  type="checkbox"
                  checked={rights}
                  onChange={(event) => setRights(event.target.checked)}
                />{' '}
                Je confirme les droits d’utilisation des visuels sélectionnés.
              </label>
              <button
                className="button dark"
                disabled={!rights}
                onClick={importImages}
              >
                Simuler l’import Shopify
              </button>
            </div>
          )}
          {message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
        </div>
      ) : (
        <p>L’assistant catalogue est désactivé.</p>
      )}
    </>
  );
}

function SettingsPage({ config }: { config: StoreConfig }) {
  const save = useShop((state) => state.saveConfig);
  const overrides = useShop((state) => state.overrides);
  const [edits, setEdits] = useState<Partial<StoreConfig>>({});
  const [message, setMessage] = useState('');
  const draft = useMemo(() => ({ ...config, ...edits }), [config, edits]);
  function change<K extends keyof StoreConfig>(key: K, value: StoreConfig[K]) {
    setEdits((previous) => ({ ...previous, [key]: value }));
    setMessage('');
  }
  function move(index: number, offset: number) {
    const next = [...draft.sections];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    change(
      'sections',
      next.map((section, position) => ({ ...section, position })),
    );
  }
  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      save(draft);
      setEdits({});
      setMessage('Configuration enregistrée.');
    } catch {
      setMessage('Vérifie le nom, les chemins d’images et les couleurs.');
    }
  }
  return (
    <>
      <Heading title="Configuration boutique">
        Personnaliser la boutique et prévisualiser les changements.
      </Heading>
      <div className="settings-layout">
        <form className="stack" onSubmit={saveSettings}>
          <article className="panel stack">
            <h2>Identité visuelle</h2>
            <label>
              Nom de la boutique
              <input
                value={draft.name}
                onChange={(event) => change('name', event.target.value)}
                required
              />
            </label>
            <label>
              Logo (chemin ou URL)
              <input
                value={draft.logo}
                onChange={(event) => change('logo', event.target.value)}
                required
              />
            </label>
            <label>
              Favicon (chemin ou URL)
              <input
                value={draft.favicon}
                onChange={(event) => change('favicon', event.target.value)}
                required
              />
            </label>
            <div className="two-fields">
              <label>
                Couleur principale
                <input
                  type="color"
                  value={draft.primary}
                  onChange={(event) => change('primary', event.target.value)}
                />
              </label>
              <label>
                Couleur d’accent
                <input
                  type="color"
                  value={draft.accent}
                  onChange={(event) => change('accent', event.target.value)}
                />
              </label>
            </div>
            <label>
              Typographie
              <select
                value={draft.typography}
                onChange={(event) =>
                  change(
                    'typography',
                    event.target.value as StoreConfig['typography'],
                  )
                }
              >
                <option>Barlow Condensed</option>
                <option>Inter Variable</option>
              </select>
            </label>
            <label>
              Arrondi des blocs
              <input
                type="range"
                min="0"
                max="24"
                value={draft.corners}
                onChange={(event) =>
                  change('corners', Number(event.target.value))
                }
              />
            </label>
            <label>
              Texte de la promotion
              <input
                value={draft.promotion}
                onChange={(event) => change('promotion', event.target.value)}
              />
            </label>
          </article>
          <article className="panel stack">
            <h2>Fonctionnalités</h2>
            <div className="feature-list">
              {(
                Object.keys(featureLabels) as Array<keyof typeof featureLabels>
              ).map((key) => (
                <label key={key} className="check">
                  <input
                    type="checkbox"
                    checked={draft.features[key]}
                    onChange={(event) =>
                      change('features', {
                        ...draft.features,
                        [key]: event.target.checked,
                      })
                    }
                  />
                  {featureLabels[key]}
                </label>
              ))}
            </div>
          </article>
          <article className="panel stack">
            <h2>Sections d’accueil</h2>
            {draft.sections.map((section, index) => (
              <div key={section.id} className="config-section stack">
                <div className="spread">
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={section.enabled}
                      onChange={(event) =>
                        change(
                          'sections',
                          draft.sections.map((item, i) =>
                            i === index
                              ? { ...item, enabled: event.target.checked }
                              : item,
                          ),
                        )
                      }
                    />
                    {section.id}
                  </label>
                  <div>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === 0}
                      aria-label={'Monter ' + section.id}
                      onClick={() => move(index, -1)}
                    >
                      <ChevronUp />
                    </button>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === draft.sections.length - 1}
                      aria-label={'Descendre ' + section.id}
                      onClick={() => move(index, 1)}
                    >
                      <ChevronDown />
                    </button>
                  </div>
                </div>
                <label>
                  Titre
                  <textarea
                    rows={section.type === 'hero' ? 2 : 1}
                    value={section.title}
                    onChange={(event) =>
                      change(
                        'sections',
                        draft.sections.map((item, i) =>
                          i === index
                            ? { ...item, title: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Sous-titre
                  <input
                    value={section.subtitle}
                    onChange={(event) =>
                      change(
                        'sections',
                        draft.sections.map((item, i) =>
                          i === index
                            ? { ...item, subtitle: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Présentation
                  <select
                    value={section.variant}
                    onChange={(event) =>
                      change(
                        'sections',
                        draft.sections.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                variant: event.target
                                  .value as typeof section.variant,
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="compact">Compacte</option>
                  </select>
                </label>
              </div>
            ))}
          </article>
          <div className="admin-actions">
            <button className="button dark">
              Enregistrer la configuration
            </button>
            <button
              type="button"
              className="button outline"
              onClick={() => {
                save(defaultConfig);
                setEdits({});
                setMessage('Configuration réinitialisée.');
              }}
            >
              Réinitialiser la configuration
            </button>
          </div>
          {message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
        </form>
        <aside className="panel stack">
          <h2>Aperçu de la boutique</h2>
          <div style={theme(draft)} className="panel mini-preview">
            <div className="panel">
              <Logo
                config={
                  draft.logo.startsWith('/') ||
                  /^https?:\/\//i.test(draft.logo) ||
                  draft.logo.startsWith('data:image/')
                    ? draft
                    : { ...draft, logo: defaultConfig.logo }
                }
              />
            </div>
            <Home config={draft} items={catalog(overrides)} />
          </div>
        </aside>
      </div>
    </>
  );
}

export function Admin({ path }: { path: string }) {
  useLocalShop();
  const config = useShop((state) => state.config);
  const pages: Record<string, ReactNode> = {
    admin: <Dashboard />,
    'admin/commandes': <Orders config={config} />,
    'admin/produits': <Products />,
    'admin/fournisseurs': <Suppliers config={config} />,
    'admin/expeditions': <Shipping config={config} />,
    'admin/catalog-assistant': <CatalogAssistant config={config} />,
    'admin/settings/storefront': <SettingsPage config={config} />,
  };
  return (
    <div className="admin">
      <aside className="admin-sidebar">
        <Logo config={defaultConfig} />
        <nav aria-label="Administration">
          {links
            .filter(
              ([href]) =>
                (href !== '/admin/fournisseurs' || config.features.suppliers) &&
                (href !== '/admin/expeditions' || config.features.tracking) &&
                (href !== '/admin/catalog-assistant' ||
                  config.features.assistant),
            )
            .map(([href, label, Icon]) => (
              <Link
                key={href}
                href={href}
                aria-current={href === '/' + path ? 'page' : undefined}
              >
                <Icon size={17} />
                {label}
              </Link>
            ))}
        </nav>
      </aside>
      <main className="admin-main">{pages[path]}</main>
    </div>
  );
}
