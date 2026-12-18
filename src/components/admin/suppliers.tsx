'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { catalog, useShop } from '@/commerce/store';
import type { Product, Supplier } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import type { SupplierInput } from '@/commerce/services';
import { Heading } from './heading';

function SupplierForm({
  supplier,
  products,
  onSave,
}: {
  supplier?: Supplier;
  products: Product[];
  onSave: (input: SupplierInput, productIds: string[]) => void;
}) {
  const [selected, setSelected] = useState(
    products
      .filter((product) => product.supplier === supplier?.id)
      .map((product) => product.id),
  );
  const groups = Object.entries(
    products.reduce<Record<string, Product[]>>((acc, product) => {
      (acc[product.category || 'Autres'] ??= []).push(product);
      return acc;
    }, {}),
  ).sort(([a], [b]) => a.localeCompare(b, 'fr'));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave(
      {
        name: String(data.get('name')),
        scope: String(data.get('scope')),
        whatsapp: String(data.get('whatsapp')),
      },
      selected,
    );
  }
  return (
    <form className="stack" onSubmit={submit}>
      <h2>{supplier ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}</h2>
      <label>
        Nom du fournisseur
        <input
          name="name"
          defaultValue={supplier?.name}
          required
          maxLength={80}
        />
      </label>
      <label>
        Spécialité
        <input name="scope" defaultValue={supplier?.scope} maxLength={120} />
      </label>
      <label>
        Numéro WhatsApp
        <input
          name="whatsapp"
          type="tel"
          defaultValue={supplier?.whatsapp}
          placeholder="+33 …"
          autoComplete="off"
        />
      </label>
      <p className="muted">Utilise uniquement des coordonnées fictives.</p>
      <fieldset className="supplier-products">
        <legend>Produits associés</legend>
        <p className="muted">
          Coche une catégorie pour lui attribuer d’un coup tous ses produits,
          ou déplie-la pour faire des exceptions produit par produit.
        </p>
        {groups.map(([category, items]) => {
          const ids = items.map((item) => item.id);
          const count = ids.filter((id) => selected.includes(id)).length;
          return (
            <details key={category} className="supplier-category">
              <summary className="spread">
                <label className="check" onClick={(event) => event.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={'Toute la catégorie ' + category}
                    checked={count === ids.length}
                    ref={(node) => {
                      if (node) node.indeterminate = count > 0 && count < ids.length;
                    }}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setSelected((previous) => {
                        const rest = previous.filter((id) => !ids.includes(id));
                        return checked ? [...rest, ...ids] : rest;
                      });
                    }}
                  />
                  {category}
                </label>
                <span className="muted">
                  {count} / {ids.length}
                </span>
              </summary>
              <div className="stack">
                {items.map((product) => (
                  <label key={product.id} className="check">
                    <input
                      type="checkbox"
                      checked={selected.includes(product.id)}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        setSelected((previous) =>
                          checked
                            ? [...previous, product.id]
                            : previous.filter((id) => id !== product.id),
                        );
                      }}
                    />
                    {product.name}
                  </label>
                ))}
              </div>
            </details>
          );
        })}
      </fieldset>
      <p className="muted">
        Les produits cochés sont attribués à ce fournisseur pour les prochaines
        commandes.
      </p>
      <button className="button dark">Enregistrer le fournisseur</button>
    </form>
  );
}

export function Suppliers({ config }: { config: StoreConfig }) {
  const entries = useShop((state) => state.suppliers);
  const orders = useShop((state) => state.orders);
  const overrides = useShop((state) => state.overrides);
  const save = useShop((state) => state.saveSupplier);
  const remove = useShop((state) => state.removeSupplier);
  const [editing, setEditing] = useState<string>();
  const [confirm, setConfirm] = useState<string>();
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const suppliers = entries.filter((supplier) => !supplier.archived);
  const supplier = suppliers.find((item) => item.id === editing);
  const products = catalog(overrides);
  const pending = (id: string) =>
    orders.filter(
      (order) => order.status === 'À transmettre' && order.lines.some((line) => line.supplier === id),
    ).length;
  const visible = suppliers.filter((entry) =>
    (entry.name + ' ' + entry.scope).toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <Heading
        title="Fournisseurs"
        eyebrow="Approvisionnement"
        metrics={[
          { label: 'Actifs', value: suppliers.length },
          { label: 'Sans numéro WhatsApp', value: suppliers.filter((entry) => !entry.whatsapp).length },
          { label: 'Produits sans fournisseur', value: products.filter((item) => !item.supplier).length },
        ]}
      >
        Répertoire fictif, coordonnées et associations au catalogue.
      </Heading>
      {config.features.suppliers ? (
        <div className="order-layout">
          <section className="panel stack">
            <div className="spread">
              <h2>Répertoire</h2>
              <button
                className="button outline"
                onClick={() => {
                  setEditing('new');
                  setConfirm(undefined);
                  setMessage('');
                }}
              >
                Ajouter un fournisseur
              </button>
            </div>
            {suppliers.length > 1 && (
              <label>
                Rechercher un fournisseur
                <input
                  type="search"
                  value={query}
                  placeholder="Nom ou spécialité"
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            )}
            {!suppliers.length && <p>Aucun fournisseur actif.</p>}
            {visible.map((entry) => (
              <article className="supplier-row stack" key={entry.id}>
                <div className="spread">
                  <div>
                    <h3>{entry.name}</h3>
                    <p className="muted">
                      {entry.scope || 'Spécialité non renseignée'}
                    </p>
                  </div>
                  <button
                    className="text-link"
                    onClick={() => {
                      setEditing(entry.id);
                      setMessage('');
                      setConfirm(undefined);
                    }}
                  >
                    Modifier <span className="sr-only">{entry.name}</span>
                  </button>
                </div>
                <p>{entry.whatsapp || 'Numéro WhatsApp non renseigné'}</p>
                <p className="muted">
                  {products.filter((item) => item.supplier === entry.id).length}{' '}
                  produit(s) ·{' '}
                  {
                    orders.filter((order) =>
                      order.lines.some((line) => line.supplier === entry.id),
                    ).length
                  }{' '}
                  commande(s)
                </p>
                {pending(entry.id) > 0 && (
                  <Link
                    className="text-link"
                    href={'/admin/commandes?statut=' + encodeURIComponent('À transmettre')}
                  >
                    {pending(entry.id)} commande(s) à lui transmettre
                  </Link>
                )}
                {confirm === entry.id ? (
                  <div className="stack">
                    <p className="muted">
                      Les produits sont désassociés. Les commandes existantes
                      conservent leur historique.
                    </p>
                    <div className="admin-actions">
                      <button
                        className="button dark"
                        onClick={() => {
                          remove(entry.id);
                          if (editing === entry.id) setEditing(undefined);
                          setConfirm(undefined);
                          setMessage('Fournisseur supprimé.');
                        }}
                      >
                        Confirmer la suppression
                      </button>
                      <button
                        className="button outline"
                        onClick={() => setConfirm(undefined)}
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    className="text-link"
                    onClick={() => {
                      setConfirm(entry.id);
                      setMessage('');
                    }}
                  >
                    Supprimer <span className="sr-only">{entry.name}</span>
                  </button>
                )}
              </article>
            ))}
          </section>
          <section className="panel stack">
            {editing && (
              <SupplierForm
                key={editing}
                supplier={supplier}
                products={products}
                onSave={(input, ids) => {
                  try {
                    save(supplier?.id, input, ids);
                    setEditing(undefined);
                    setMessage('Fournisseur enregistré.');
                  } catch (error) {
                    setMessage(
                      error instanceof Error
                        ? error.message
                        : 'Le fournisseur n’a pas pu être enregistré.',
                    );
                  }
                }}
              />
            )}
            {!editing && !message && (
              <p>
                Sélectionne un fournisseur pour modifier ses coordonnées et ses
                produits.
              </p>
            )}
            {message && (
              <p className="notice" role="status">
                {message}
              </p>
            )}
          </section>
        </div>
      ) : (
        <p>La gestion des fournisseurs est désactivée.</p>
      )}
    </>
  );
}
