'use client';

/** Dispositions de l'accueil : choisir, composer, appliquer. */
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { layouts, type Layout } from '@/commerce/layouts';
import { useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';
import { LayoutBuilder, blockLabels } from './layout-builder';

export function LayoutsPanel({
  draft,
  onPreviewLayout,
  onApplyLayout,
  notify,
}: {
  draft: StoreConfig;
  /** Montre une disposition dans l'aperçu sans l'appliquer ; null l'efface. */
  onPreviewLayout: (layout: Layout | null) => void;
  onApplyLayout: (layout: Layout) => void;
  notify: (message: string) => void;
}) {
  const [layout, setLayout] = useState(layouts[0].id);
  /** Composition ouverte : null = fermée, sinon la disposition de départ. */
  const [building, setBuilding] = useState<Layout | 'new' | null>(null);
  const customLayouts = useShop((state) => state.customLayouts);
  const removeLayout = useShop((state) => state.removeLayout);
  const allLayouts = [...layouts, ...customLayouts];
  const chosen = allLayouts.find((entry) => entry.id === layout) ?? layouts[0];
  const mine = customLayouts.find((entry) => entry.id === chosen.id);

  return (
    <article className="panel stack cms-layouts">
      <h2>Dispositions</h2>
      <p className="muted">
        Une disposition règle l’ordre et la visibilité des sections. Elle ne touche pas aux
        couleurs.
      </p>
      <fieldset className="layout-cards">
        <legend className="sr-only">Disposition de départ</legend>
        {allLayouts.map((entry) => (
          <label key={entry.id} className="layout-card">
            <input
              type="radio"
              name="disposition"
              value={entry.id}
              checked={layout === entry.id}
              aria-label={entry.label}
              onChange={() => {
                setLayout(entry.id);
                setBuilding(null);
                onPreviewLayout(entry);
              }}
            />
            <span className="layout-wire" aria-hidden="true">
              {entry.order.map((type) => (
                <span
                  key={type}
                  className={
                    'wire-' + type + (type === 'hero' && entry.hero === 'compact' ? ' is-short' : '')
                  }
                >
                  {blockLabels[type]}
                </span>
              ))}
            </span>
            <strong>{entry.label}</strong>
            <small>{entry.description}</small>
          </label>
        ))}
      </fieldset>
      <button type="button" className="button dark" onClick={() => onApplyLayout(chosen)}>
        Appliquer la disposition
      </button>
      {building ? (
        <LayoutBuilder
          key={building === 'new' ? 'new' : building.id}
          source={building === 'new' ? null : building}
          sections={draft.sections}
          onPreview={onPreviewLayout}
          onCancel={() => {
            setBuilding(null);
            onPreviewLayout(null);
          }}
          onSaved={(saved) => {
            setBuilding(null);
            setLayout(saved.id);
            onPreviewLayout(saved);
            notify('Disposition « ' + saved.label + ' » enregistrée.');
          }}
        />
      ) : (
        <button type="button" className="button outline" onClick={() => setBuilding('new')}>
          <Plus size={16} aria-hidden="true" />
          Créer ma disposition
        </button>
      )}
      {mine && !building && (
        <div className="admin-actions">
          <button type="button" className="button outline" onClick={() => setBuilding(mine)}>
            Modifier
          </button>
          <button
            type="button"
            className="button outline"
            onClick={() => {
              removeLayout(mine.id);
              setLayout(layouts[0].id);
              onPreviewLayout(null);
              notify('Disposition supprimée.');
            }}
          >
            Supprimer la disposition
          </button>
        </div>
      )}
    </article>
  );
}
