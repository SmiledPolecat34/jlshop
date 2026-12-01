'use client';

import { useState } from 'react';
import Image from 'next/image';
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
  const [message, setMessage] = useState('');
  const results = searchPhotos(searched.query, searched.team);
  const finished = catalogPhotos.filter((source) => processed[source.id]);
  const items = catalog(overrides);

  function resetComparison() {
    setProcessed({});
    setTargets({});
    setRights(false);
    setMessage('');
  }

  async function process() {
    setBusy(true);
    setMessage('');
    try {
      const entries = await Promise.all(
        catalogPhotos
          .filter((source) => selected.includes(source.id))
          .map(
            async (source) =>
              [source.id, await normalizeCatalogImage(source.image)] as const,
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
      setMessage('Import Shopify simulé. Le catalogue local a été mis à jour.');
    } catch {
      setMessage(
        'Le navigateur n’a pas pu enregistrer les images. Essaie un lot plus petit.',
      );
    }
  }

  return (
    <>
      <Heading title="Assistant catalogue">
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
              <button
                className="button dark"
                disabled={busy || !selected.length}
                onClick={() => void process()}
              >
                {busy ? 'Traitement…' : 'Uniformiser les visuels'}
                {selected.length > 0 && ' (' + selected.length + ')'}
              </button>
            )}
          </section>

          {!!finished.length && (
            <section className="panel stack">
              <h2>Avant / après</h2>
              {finished.map((source) => (
                <article className="stack assistant-result" key={source.id}>
                  <h3>{source.title}</h3>
                  <ImageComparison
                    original={source.original}
                    processed={processed[source.id]}
                  />
                  <label>
                    Fiche produit
                    <select
                      value={targets[source.id] ?? source.productId}
                      onChange={(event) => {
                        setTargets({
                          ...targets,
                          [source.id]: event.target.value,
                        });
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
                  {((targets[source.id] ?? source.productId) !==
                    source.productId ||
                    source.illustrative) && (
                    <p className="muted">
                      Cette photo sera signalée comme illustration sur la fiche.
                    </p>
                  )}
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
            </section>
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
