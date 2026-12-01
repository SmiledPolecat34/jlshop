'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import {
  defaultConfig,
  featureLabels,
  type StoreConfig,
} from '@/commerce/config';
import { Logo, theme } from '../shared';
import { Home } from '../storefront/home';
import { Heading } from './heading';

const sectionLabels: Record<StoreConfig['sections'][number]['type'], string> = {
  hero: 'Bannière principale',
  collections: 'Collections',
  bestsellers: 'Meilleures ventes',
  new: 'Nouveautés',
  reviews: 'Avis clients',
  benefits: 'Avantages de la boutique',
  faq: 'Questions fréquentes',
};

export function SettingsPage({ config }: { config: StoreConfig }) {
  const save = useShop((state) => state.saveConfig);
  const overrides = useShop((state) => state.overrides);
  const [edits, setEdits] = useState<Partial<StoreConfig>>({});
  const [message, setMessage] = useState('');
  const [sectionType, setSectionType] = useState<StoreConfig['sections'][number]['type']>('hero');
  const draft = useMemo(() => ({ ...config, ...edits }), [config, edits]);
  const items = useMemo(() => catalog(overrides), [overrides]);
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
          <article className="panel stack cms-identity">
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
            <h2>Mise en avant d’accueil</h2>
            <label>
              Libellé de la collection
              <input
                maxLength={48}
                value={draft.editorial.kicker}
                onChange={(event) =>
                  change('editorial', {
                    ...draft.editorial,
                    kicker: event.target.value,
                  })
                }
              />
            </label>
            <label>
              Mot en arrière-plan
              <input
                maxLength={14}
                value={draft.editorial.backdrop}
                onChange={(event) =>
                  change('editorial', {
                    ...draft.editorial,
                    backdrop: event.target.value,
                  })
                }
              />
            </label>
            <label>
              Produit principal
              <select
                value={draft.editorial.mainProduct}
                onChange={(event) =>
                  change('editorial', {
                    ...draft.editorial,
                    mainProduct: event.target.value,
                  })
                }
              >
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Produit secondaire
              <select
                value={draft.editorial.secondProduct}
                onChange={(event) =>
                  change('editorial', {
                    ...draft.editorial,
                    secondProduct: event.target.value,
                  })
                }
              >
                <option value="">Aucun</option>
                {items
                  .filter((item) => item.id !== draft.editorial.mainProduct)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </select>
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
          <article className="panel stack cms-sections">
            <h2>Sections d’accueil</h2>
            <label>
              Ajouter une section
              <select value={sectionType} onChange={(event) => setSectionType(event.target.value as typeof sectionType)}>
                {defaultConfig.sections.map((section) => (
                  <option key={section.type} value={section.type}>{sectionLabels[section.type]}</option>
                ))}
              </select>
            </label>
            <button type="button" className="button outline" onClick={() => {
              const template = defaultConfig.sections.find((section) => section.type === sectionType);
              if (!template) return;
              change('sections', [...draft.sections, { ...template, id: crypto.randomUUID(), position: draft.sections.length }]);
            }}>Ajouter la section</button>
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
                    {sectionLabels[section.type]}
                  </label>
                  <div>
                    <button type="button" className="button outline" onClick={() => change('sections', draft.sections.filter((_, i) => i !== index).map((item, position) => ({ ...item, position })))}>
                      Supprimer
                    </button>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === 0}
                      aria-label={'Monter ' + sectionLabels[section.type]}
                      onClick={() => move(index, -1)}
                    >
                      <ChevronUp />
                    </button>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === draft.sections.length - 1}
                      aria-label={'Descendre ' + sectionLabels[section.type]}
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
                <details>
                  <summary>Aperçu de cette section</summary>
                  <div style={theme(draft)} className="mini-preview">
                    <Home config={{ ...draft, sections: [{ ...section, enabled: true }] }} items={items} />
                  </div>
                </details>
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
