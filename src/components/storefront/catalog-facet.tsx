'use client';

import { useSyncExternalStore, type SyntheticEvent } from 'react';
import { ChevronDown } from 'lucide-react';

const STORAGE_KEY = 'jlshop-facets';

const CHANGE_EVENT = 'jlshop-facets-change';

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

function readSaved(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export type FacetOption = { value: string; label: string; count: number; group?: string };

/**
 * Groupe de filtres repliable : liste à pastilles radio avec compteurs, ou
 * puces pour les valeurs courtes (tailles, prix).
 */
export function CatalogFacet({
  facetKey,
  defaultOpen = false,
  label,
  value,
  options,
  onChange,
  chips = false,
  scroll = false,
}: {
  /** Identifiant stable du groupe, pour mémoriser son état ouvert / fermé. */
  facetKey: string;
  /** État initial tant que le visiteur n'a rien choisi. */
  defaultOpen?: boolean;
  label: string;
  value: string;
  options: readonly FacetOption[];
  onChange: (value: string) => void;
  chips?: boolean;
  scroll?: boolean;
}) {
  // Ouvert par défaut pour les groupes principaux, ou si un filtre y est actif ;
  // ensuite on retient le choix du visiteur dans ce navigateur.
  const saved = useSyncExternalStore(
    subscribe,
    () => String(readSaved()[facetKey]),
    () => 'undefined',
  );
  const open = saved === 'undefined' ? defaultOpen || value !== '' : saved === 'true';
  function remember(event: SyntheticEvent<HTMLDetailsElement>) {
    const next = event.currentTarget.open;
    if (next === open) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...readSaved(), [facetKey]: next }),
      );
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      /* stockage indisponible : le choix ne sera pas mémorisé */
    }
  }
  const renderOption = (option: FacetOption) => {
    const selected = option.value === value;
    return (
      <button
        key={option.value || 'tout'}
        type="button"
        aria-pressed={selected}
        disabled={!option.count && !selected}
        onClick={() => onChange(selected && chips ? '' : option.value)}
      >
        {!chips && <span className="facet-radio" aria-hidden="true" />}
        <span className="facet-label">{option.label}</span>
        {!chips && <span className="facet-count">{option.count}</span>}
      </button>
    );
  };
  const groups = new Map<string, FacetOption[]>();
  const ungrouped: FacetOption[] = [];
  for (const option of options) {
    if (!option.group) {
      ungrouped.push(option);
      continue;
    }
    const group = groups.get(option.group) ?? [];
    group.push(option);
    groups.set(option.group, group);
  }
  return (
    <details className="facet" open={open} onToggle={remember}>
      <summary>
        <span>{label}</span>
        <ChevronDown className="facet-chevron" size={15} aria-hidden="true" />
      </summary>
      <div
        className={
          'facet-options' + (chips ? ' chips' : '') + (scroll ? ' scroll' : '')
        }
        role="group"
        aria-label={label}
      >
        {ungrouped.map(renderOption)}
        {[...groups].map(([group, entries]) => (
          <details className="facet-group" key={group} open={entries.some((entry) => entry.value === value) || undefined}>
            <summary className="facet-group-title">
              {group}
              <ChevronDown size={14} aria-hidden="true" />
            </summary>
            {entries.map(renderOption)}
          </details>
        ))}
      </div>
    </details>
  );
}
