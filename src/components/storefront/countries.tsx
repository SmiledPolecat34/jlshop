'use client';

import { useState } from 'react';
import type { Product } from '@/commerce/data';
import { ProductImage } from '../shared';

import { nationRegions as regions } from '@/commerce/store-content';

export function CountryPicker({
  items,
  selected,
  onSelect,
}: {
  items: Product[];
  selected: string;
  onSelect: (team: string) => void;
}) {
  const [region, setRegion] = useState<keyof typeof regions | ''>('');
  const teams = [...new Set(items.map((item) => item.team))].filter(
    (team) => !region || regions[region].includes(team),
  );

  return (
    <section className="country-picker" aria-labelledby="country-title">
      <div>
        <h2 id="country-title">Explorer par pays</h2>
        <p>Maillots domicile, rétro, entraînement et kits enfant.</p>
      </div>
      <div className="country-regions" role="group" aria-label="Régions">
        {(
          ['', ...Object.keys(regions)] as Array<keyof typeof regions | ''>
        ).map((entry) => (
          <button
            key={entry}
            type="button"
            aria-pressed={region === entry}
            onClick={() => setRegion(entry)}
          >
            {entry || 'Toutes les régions'}
          </button>
        ))}
      </div>
      <div className="country-teams">
        {teams.map((team) => {
          const kits = items.filter((item) => item.team === team);
          return (
            <button
              key={team}
              type="button"
              aria-pressed={selected === team}
              onClick={() => onSelect(selected === team ? '' : team)}
            >
              <span className="country-kit" aria-hidden="true">
                <ProductImage product={kits[0]} />
              </span>
              <strong>{team}</strong>
              <small>
                {kits.length} {kits.length === 1 ? 'article' : 'articles'}
              </small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
