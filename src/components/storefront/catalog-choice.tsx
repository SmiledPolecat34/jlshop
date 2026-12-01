'use client';

import { useRef } from 'react';
import { ArrowDownUp, Check, ChevronDown } from 'lucide-react';

type Option = { value: string; label: string };

export function CatalogChoice({
  label,
  value,
  options,
  onChange,
  sort = false,
}: {
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  sort?: boolean;
}) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const current =
    options.find((option) => option.value === value) ?? options[0];

  function close() {
    if (disclosure.current) disclosure.current.open = false;
    summary.current?.focus({ preventScroll: true });
  }

  return (
    <details
      className={'catalog-choice' + (sort ? ' catalog-sort' : '')}
      name="catalogue-choix"
      ref={disclosure}
      onBlur={(event) => {
        if (sort && !event.currentTarget.contains(event.relatedTarget))
          event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.preventDefault();
          close();
        }
      }}
    >
      <summary ref={summary}>
        {sort && <ArrowDownUp size={15} aria-hidden="true" />}
        <span className="choice-label">{label}</span>
        <span className="choice-value">{current.label}</span>
        <ChevronDown className="choice-chevron" size={15} aria-hidden="true" />
      </summary>
      <div className="catalog-options" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === current.value}
            onClick={() => {
              close();
              onChange(option.value);
            }}
          >
            <span>{option.label}</span>
            {option.value === current.value && (
              <Check size={16} aria-hidden="true" />
            )}
          </button>
        ))}
      </div>
    </details>
  );
}
