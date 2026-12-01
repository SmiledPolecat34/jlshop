'use client';

import { ChevronDown } from 'lucide-react';

export type FacetOption = { value: string; label: string; count: number; group?: string };

/**
 * Groupe de filtres repliable : liste à pastilles radio avec compteurs, ou
 * puces pour les valeurs courtes (tailles, prix).
 */
export function CatalogFacet({
  label,
  value,
  options,
  onChange,
  chips = false,
  scroll = false,
}: {
  label: string;
  value: string;
  options: readonly FacetOption[];
  onChange: (value: string) => void;
  chips?: boolean;
  scroll?: boolean;
}) {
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
    <details className="facet" open>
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
