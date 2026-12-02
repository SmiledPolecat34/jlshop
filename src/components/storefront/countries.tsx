'use client';

import Image from 'next/image';
import { useState } from 'react';
import type { Product } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { nationFlags, nationRegions as regions } from '@/commerce/store-content';

export function CountryPicker({
  items,
  selected,
  onSelect,
  config,
}: {
  items: Product[];
  selected: string;
  onSelect: (team: string) => void;
  config: StoreConfig;
}) {
  const [region, setRegion] = useState<keyof typeof regions | ''>('');
  const counts = new Map<string, number>();
  for (const { team } of items) {
    if (nationFlags.has(team) && (!region || regions[region].includes(team))) {
      counts.set(team, (counts.get(team) ?? 0) + 1);
    }
  }

  return (
    <section className="country-picker" aria-labelledby="country-title">
      <div>
        <h2 id="country-title">Explorer par pays</h2>
        <p>Maillots domicile, rétro, entraînement et kits enfant.</p>
      </div>
      <div className="country-regions" role="group" aria-label={accessibleLabel(config, 'regions')}>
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
        {[...counts].map(([team, count]) => (
          <button
            key={team}
            type="button"
            aria-pressed={selected === team}
            onClick={() => onSelect(selected === team ? '' : team)}
          >
            <Image
              className="country-flag"
              src={`/images/flags/${nationFlags.get(team)}.svg`}
              alt=""
              width={52}
              height={52}
              unoptimized
            />
            <strong>{team}</strong>
            <small>
              {count} {count === 1 ? 'article' : 'articles'}
            </small>
          </button>
        ))}
      </div>
    </section>
  );
}
