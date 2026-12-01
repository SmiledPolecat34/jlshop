'use client';

import { ChevronDown } from 'lucide-react';

export type FacetOption = { value: string; label: string; count: number };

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
        {options.map((option) => {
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
        })}
      </div>
    </details>
  );
}
