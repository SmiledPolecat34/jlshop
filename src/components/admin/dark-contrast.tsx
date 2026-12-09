'use client';

import { useState } from 'react';
import { Check, TriangleAlert, Undo2, Wand2 } from 'lucide-react';
import {
  darkPaletteLabels,
  type StoreConfig,
} from '@/commerce/config';
import { darkContrastChecks, fixDarkPalette } from '@/commerce/dark-palette';

type Palette = StoreConfig['darkPalette'];

/**
 * Contrôle RGAA (critère 3.2 : contraste de 4,5:1 pour le texte courant) des
 * couleurs du mode sombre, avec une correction proposée en un clic.
 */
export function DarkContrast({
  config,
  onChange,
}: {
  config: StoreConfig;
  onChange: (palette: Palette) => void;
}) {
  const checks = darkContrastChecks(config);
  const failing = checks.filter((check) => !check.passes);
  const fix = fixDarkPalette(config);
  const [backup, setBackup] = useState<Palette | null>(null);
  const ok = failing.length === 0;
  return (
    <section
      className={'contrast-report ' + (ok ? 'is-ok' : 'is-fail')}
      aria-label="Contraste du mode sombre (RGAA)"
    >
      <div className="contrast-summary" role="status">
        {ok ? (
          <Check size={18} aria-hidden="true" />
        ) : (
          <TriangleAlert size={18} aria-hidden="true" />
        )}
        <div>
          <strong>
            {ok
              ? 'Mode sombre conforme RGAA 3.2'
              : 'Mode sombre non conforme RGAA · ' +
                failing.length +
                ' contraste' +
                (failing.length > 1 ? 's' : '') +
                ' à corriger'}
          </strong>
          <p>Le texte courant doit atteindre un ratio de 4,5:1.</p>
        </div>
        {!ok && fix.changed.length > 0 && (
          <button
            type="button"
            className="button dark"
            onClick={() => {
              setBackup((current) => current ?? config.darkPalette);
              onChange(fix.palette);
            }}
          >
            <Wand2 size={15} aria-hidden="true" /> Appliquer la correction
          </button>
        )}
        {backup && (
          <button
            type="button"
            className="button outline"
            onClick={() => {
              onChange(backup);
              setBackup(null);
            }}
          >
            <Undo2 size={15} aria-hidden="true" /> Annuler
          </button>
        )}
      </div>
      {!ok && fix.changed.length > 0 && (
        <p className="muted">
          Proposition : éclaircir{' '}
          {fix.changed.map((key) => darkPaletteLabels[key].toLowerCase()).join(', ')}{' '}
          juste assez pour passer 4,5:1 sur le fond et sur les cartes.
        </p>
      )}
      <ul className="dark-contrast-list">
        {checks.map((check) => (
          <li key={check.id} className={check.passes ? 'is-ok' : 'is-fail'}>
            <span
              className="dark-contrast-sample"
              style={{ color: check.foreground, background: check.background }}
              aria-hidden="true"
            >
              Aa
            </span>
            <span>
              <strong>{check.label}</strong>
              <small> · {check.detail}</small>
            </span>
            <b>
              {check.ratio.toFixed(1).replace('.', ',')}:1{' '}
              <span className="sr-only">
                {check.passes ? 'conforme' : 'non conforme'}
              </span>
              <span aria-hidden="true">{check.passes ? '✓' : '✗'}</span>
            </b>
          </li>
        ))}
      </ul>
    </section>
  );
}
