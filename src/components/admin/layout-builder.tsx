'use client';

/** Composition d'une disposition : quelles sections, dans quel ordre. */
import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { describeLayout, type Layout, type SectionType } from '@/commerce/layouts';
import { useShop } from '@/commerce/store';
import type { Section } from '@/commerce/config';

export const blockLabels: Record<SectionType, string> = {
  hero: 'Bannière',
  bestsellers: 'Ventes',
  collections: 'Collections',
  new: 'Nouveautés',
  benefits: 'Atouts',
  reviews: 'Avis',
  faq: 'FAQ',
};

type Row = { type: SectionType; shown: boolean };

export function LayoutBuilder({
  source,
  sections,
  onPreview,
  onCancel,
  onSaved,
}: {
  /** Disposition à modifier ; null pour partir de la page actuelle. */
  source: Layout | null;
  sections: Section[];
  onPreview: (layout: Layout) => void;
  onCancel: () => void;
  onSaved: (layout: Layout) => void;
}) {
  const saveLayout = useShop((state) => state.saveLayout);
  const [name, setName] = useState(source?.label ?? '');
  const [short, setShort] = useState(
    source
      ? source.hero === 'compact'
      : sections.find((section) => section.type === 'hero')?.variant === 'compact',
  );
  const [rows, setRows] = useState<Row[]>(() => {
    const current = [...sections].sort((a, b) => a.position - b.position);
    if (!source) return current.map((section) => ({ type: section.type, shown: section.enabled }));
    return [
      ...source.order.map((type) => ({ type, shown: true })),
      ...current
        .filter((section) => !source.order.includes(section.type))
        .map((section) => ({ type: section.type, shown: false })),
    ];
  });
  const [error, setError] = useState('');

  const compose = (next: Row[], compact: boolean): Layout => {
    const order = next.filter((row) => row.shown).map((row) => row.type);
    const hero = compact ? 'compact' : 'standard';
    return {
      id: source?.id ?? 'brouillon',
      label: name.trim(),
      hero,
      order,
      description: describeLayout(order, hero),
    };
  };
  // Chaque changement se voit tout de suite dans l'aperçu.
  function update(next: Row[], compact = short) {
    setRows(next);
    setShort(compact);
    onPreview(compose(next, compact));
  }
  function move(index: number, offset: number) {
    const next = [...rows];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    update(next);
  }
  function save() {
    const layout = compose(rows, short);
    if (!layout.label) return setError('Donne un nom à ta disposition.');
    if (!layout.order.length) return setError('Affiche au moins une section.');
    const id = saveLayout(layout);
    onSaved({ ...layout, id });
  }

  return (
    <div className="layout-builder" role="group" aria-label="Ma disposition">
      <label>
        Nom de ma disposition
        <input
          value={name}
          maxLength={60}
          placeholder="Ex. Soldes d’été"
          onChange={(event) => {
            setName(event.target.value);
            setError('');
          }}
        />
      </label>
      <ol>
        {rows.map((row, index) => (
          <li key={row.type}>
            <label className="layout-check">
              <input
                type="checkbox"
                checked={row.shown}
                onChange={(event) =>
                  update(
                    rows.map((entry, at) =>
                      at === index ? { ...entry, shown: event.target.checked } : entry,
                    ),
                  )
                }
              />
              {blockLabels[row.type]}
            </label>
            <button
              type="button"
              aria-label={'Monter ' + blockLabels[row.type]}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              <ChevronUp size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={'Descendre ' + blockLabels[row.type]}
              disabled={index === rows.length - 1}
              onClick={() => move(index, 1)}
            >
              <ChevronDown size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ol>
      <label className="layout-check">
        <input type="checkbox" checked={short} onChange={(event) => update(rows, event.target.checked)} />
        Bannière courte
      </label>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="button dark" onClick={save}>
        Enregistrer ma disposition
      </button>
      <button type="button" className="button outline" onClick={onCancel}>
        Annuler
      </button>
    </div>
  );
}
