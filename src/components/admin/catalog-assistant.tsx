'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { catalog, useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';
import { catalogPhotos, searchPhotos } from '@/commerce/photos';
import {
  normalizeCatalogImage,
  type NormalizedImage,
} from '@/commerce/image-processing';
import { Heading } from './heading';
import { ImageComparison } from './image-comparison';

const teams = [
  ...new Set(catalogPhotos.map((source) => source.team).filter(Boolean)),
].sort((a, b) => a.localeCompare(b, 'fr'));

export function CatalogAssistant({ config }: { config: StoreConfig }) {
  const save = useShop((state) => state.updateProducts);
  const overrides = useShop((state) => state.overrides);
  const [query, setQuery] = useState('');
  const [team, setTeam] = useState('');
  const [searched, setSearched] = useState<{ query: string; team: string }>({
    query: '',
    team: '',
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [processed, setProcessed] = useState<Record<string, NormalizedImage>>(
    {},
  );
  const [targets, setTargets] = useState<Record<string, string>>({});
  const [rights, setRights] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [message, setMessage] = useState('');
  const [imported, setImported] = useState<Array<{ id: string; name: string }>>(
    [],
  );
  const results = searchPhotos(searched.query, searched.team);
  const finished = catalogPhotos.filter((source) => processed[source.id]);
  const items = catalog(overrides);
  const resultIds = results.map((source) => source.id);
  const selectedHere = resultIds.filter((id) => selected.includes(id)).length;
  const allSelected = !!resultIds.length && selectedHere === resultIds.length;

  function resetComparison() {
    setProcessed({});
    setTargets({});
    setRights(false);
    setMessage('');
    setImported([]);
  }

  async function process() {
    setBusy(true);
    setMessage('');
    setImported([]);
    try {
      const queue = catalogPhotos.filter((source) =>
        selected.includes(source.id),
      );
      const entries: Array<readonly [string, NormalizedImage]> = [];
      setProgress({ done: 0, total: queue.length });
      // Par lots : l'interface reste réactive même avec toute la bibliothèque.
      for (let start = 0; start < queue.length; start += 6) {
        const batch = await Promise.all(
          queue
            .slice(start, start + 6)
            .map(
              async (source) =>
                [source.id, await normalizeCatalogImage(source.image)] as const,
            ),
        );
        entries.push(...batch);
        setProgress({ done: entries.length, total: queue.length });
      }
      setProcessed(Object.fromEntries(entries));
    } catch {
      setMessage('Le traitement a échoué. Réessaie avec un visuel.');
    } finally {
      setBusy(false);
    }
  }

  function importImages() {
    if (!rights) return;
    setImported([]);
    const destinations = finished.map(
      (source) => targets[source.id] ?? source.productId,
    );
    if (destinations.some((id) => !items.some((item) => item.id === id))) {
      setMessage('Choisis une fiche du catalogue pour chaque image.');
      return;
    }
    if (new Set(destinations).size !== destinations.length) {
      setMessage('Choisis une fiche différente pour chaque image de ce lot.');
      return;
    }
    try {
      save(
        Object.fromEntries(
          finished.map((source, index) => [
            destinations[index],
            { image: processed[source.id].image, imageSourceId: source.id },
          ]),
        ),
      );
      setImported(
        destinations.map((id) => ({
          id,
          name: items.find((item) => item.id === id)?.name ?? id,
        })),
      );
      setMessage('Import Shopify simulé. Le catalogue local a été mis à jour.');
    } catch {
      setMessage(
        'Le navigateur n’a pas pu enregistrer les images. Essaie un lot plus petit.',
      );
    }
  }

  return (
    <>
      <Heading
        eyebrow="Catalogue"
        metrics={[
          { label: 'Photos disponibles', value: catalogPhotos.length },
          { label: 'Sélectionnées', value: selected.length },
          { label: 'Traitées', value: finished.length },
        ]}
        title="Assistant catalogue">
        Rechercher, comparer et préparer les photos de démonstration.
      </Heading>
      {config.features.assistant ? (
        <div className="stack">
          <form
            className="panel stack"
            onSubmit={(event) => {
              event.preventDefault();
              setSearched({ query: query.trim(), team });
              setSelected([]);
              resetComparison();
            }}
          >
            <div className="two-fields assistant-search">
              <label>
                Nom du maillot
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="PSG, Bayern, Brésil…"
                />
              </label>
              <label>
                Club ou sélection
                <select
                  value={team}
                  onChange={(event) => setTeam(event.target.value)}
                >
                  <option value="">Tous les clubs et sélections</option>
                  {teams.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </label>
            </div>
            <button className="button dark" disabled={busy}>
              Simuler la recherche
            </button>
          </form>

          <section className="panel stack">
            <div className="spread">
              <h2>
                {searched.query
                  ? 'Résultats pour « ' + searched.query + ' »'
                  : 'Bibliothèque de photos'}
              </h2>
              <p className="muted" role="status">
                {results.length} photo(s)
              </p>
            </div>
            {config.features.batch && !!results.length && (
              <div className="assistant-bulk" role="group" aria-label="Sélection des photos">
                <button
                  type="button"
                  className="button outline"
                  disabled={busy || allSelected}
                  onClick={() => {
                    setSelected((previous) => [
                      ...new Set([...previous, ...resultIds]),
                    ]);
                    resetComparison();
                  }}
                >
                  Tout sélectionner ({results.length})
                </button>
                <button
                  type="button"
                  className="button outline"
                  disabled={busy || !selectedHere}
                  onClick={() => {
                    setSelected((previous) =>
                      previous.filter((id) => !resultIds.includes(id)),
                    );
                    resetComparison();
                  }}
                >
                  Tout désélectionner
                </button>
                <span className="muted" role="status">
                  {selectedHere} / {results.length} sélectionnée(s)
                </span>
              </div>
            )}
            {!results.length && (
              <p>Essaie le nom d’un club ou d’une sélection disponible.</p>
            )}
            <div className="assistant-library">
              {results.map((source) => (
                <article key={source.id} className="stack assistant-card">
                  <div className="assistant-image">
                    <Image
                      fill
                      unoptimized
                      sizes="(max-width: 760px) 42vw, 220px"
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
                        const checked = event.target.checked;
                        setSelected((previous) =>
                          config.features.batch
                            ? checked
                              ? [...previous, source.id]
                              : previous.filter((id) => id !== source.id)
                            : [source.id],
                        );
                        resetComparison();
                      }}
                    />
                    {source.title}
                  </label>
                  <small className="muted">
                    {source.team} · {source.license || source.credit}
                  </small>
                  {source.sourceUrl && (
                    <a
                      className="text-link"
                      href={source.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Voir la source
                    </a>
                  )}
                </article>
              ))}
            </div>
            {!!results.length && (
              <div className="assistant-process">
                <button
                  className="button dark"
                  disabled={busy || !selected.length}
                  onClick={() => void process()}
                >
                  {busy
                    ? 'Traitement… ' + progress.done + '/' + progress.total
                    : 'Uniformiser les visuels'}
                  {selected.length > 0 && ' (' + selected.length + ')'}
                </button>
              </div>
            )}
            {!finished.length && message && (
              <p className="notice" role="status">
                {message}
              </p>
            )}
          </section>

          {!!finished.length && (
            <section className="panel stack">
              <div className="spread">
                <h2>Avant / après</h2>
                <p className="muted" role="status">
                  {finished.length} visuel(s) uniformisé(s)
                </p>
              </div>
              {finished.map((source) => {
                const targetId = targets[source.id] ?? source.productId;
                const isIllustrative =
                  targetId !== source.productId || source.illustrative;
                return (
                  <article className="stack assistant-result" key={source.id}>
                    <div className="spread">
                      <h3>{source.title}</h3>
                      <span className="status-tag">Fond blanc · WebP</span>
                    </div>
                    <div className="assistant-result-body">
                      <ImageComparison
                        original={source.original}
                        processed={processed[source.id]}
                      />
                      <div className="stack assistant-result-meta">
                        <label>
                          Fiche produit
                          <select
                            value={targetId}
                            onChange={(event) => {
                              setTargets({
                                ...targets,
                                [source.id]: event.target.value,
                              });
                              setImported([]);
                              setMessage('');
                            }}
                          >
                            <option value="">Choisir un produit</option>
                            {items.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.name}
                              </option>
                            ))}
                          </select>
                        </label>
                        {isIllustrative && (
                          <p className="assistant-note">
                            Cette photo sera signalée comme illustration sur la
                            fiche.
                          </p>
                        )}
                        <p className="muted">
                          {source.team} · {source.license || source.credit}
                        </p>
                      </div>
                    </div>
                  </article>
                );
              })}
              <div className="stack assistant-import">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={rights}
                    onChange={(event) => {
                      setRights(event.target.checked);
                      setImported([]);
                    }}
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
                {!!imported.length && (
                  <div className="admin-actions">
                    {imported.map((item) => (
                      <Link
                        key={item.id}
                        className="text-link"
                        href={'/produit/' + item.id}
                      >
                        Voir la fiche · {item.name}
                      </Link>
                    ))}
                    <Link className="text-link" href="/admin/produits">
                      Gérer les produits
                    </Link>
                  </div>
                )}
                {message && (
                  <p className="notice" role="status">
                    {message}
                  </p>
                )}
              </div>
            </section>
          )}
        </div>
      ) : (
        <p>L’assistant catalogue est désactivé.</p>
      )}
    </>
  );
}
