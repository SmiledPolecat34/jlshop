'use client';

import { type ReactNode } from 'react';

/** En-tête commun des pages d'administration : titre, repères chiffrés et actions. */
export function Heading({
  title,
  eyebrow = 'Administration',
  metrics,
  actions,
  children,
}: {
  title: string;
  eyebrow?: string;
  metrics?: Array<{ label: string; value: string | number }>;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <header className="dash-hero">
      <div className="dash-hero-title">
        <p className="dash-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="dash-lead">{children}</p>
      </div>
      {actions && <div className="dash-actions">{actions}</div>}
      {metrics && (
        <dl className="dash-metrics">
          {metrics.map((metric) => (
            <div key={metric.label}>
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

/** Filtres rapides : un seul choix actif, avec son nombre d'éléments. */
export function FilterChips<Value extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: Value;
  options: Array<{ value: Value; label: string; count: number }>;
  onChange: (value: Value) => void;
}) {
  return (
    <div className="admin-chips" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
        >
          {option.label} <b>{option.count}</b>
        </button>
      ))}
    </div>
  );
}
