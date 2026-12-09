'use client';

import { Check, TriangleAlert, Undo2, Wand2 } from 'lucide-react';
import type { StoreConfig } from '@/commerce/config';
import { darkContrastChecks } from '@/commerce/dark-palette';

/**
 * Contrôle RGAA (critère 3.2 : contraste de 4,5:1 pour le texte courant) des
 * couleurs du mode sombre, avec une correction automatique en un clic.
 */
export function DarkContrast({
  config,
  previewIssues = 0,
  onAutoFix,
  busy = false,
  onRestore,
  fixNote = '',
}: {
  config: StoreConfig;
  /** Textes non conformes repérés dans l'aperçu en mode sombre. */
  previewIssues?: number;
  onAutoFix: () => void;
  busy?: boolean;
  onRestore?: () => void;
  fixNote?: string;
}) {
  const checks = darkContrastChecks(config);
  const failing = checks.filter((check) => !check.passes);
  const ok = failing.length === 0 && previewIssues === 0;
  const count = failing.length + previewIssues;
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
                count +
                ' contraste' +
                (count > 1 ? 's' : '') +
                ' à corriger'}
          </strong>
          <small>
            Le texte courant doit atteindre un ratio de 4,5:1, partout dans la
            boutique.
          </small>
        </div>
      </div>
      <div className="contrast-actions">
        <button
          type="button"
          className="contrast-fix"
          onClick={onAutoFix}
          disabled={busy}
        >
          <Wand2 size={15} aria-hidden="true" />
          {busy
            ? 'Analyse en cours…'
            : ok
              ? 'Vérifier toutes les pages'
              : 'Corriger automatiquement'}
        </button>
      </div>
      {fixNote && (
        <p className="contrast-fix-note" role="status">
          {fixNote}
        </p>
      )}
      {onRestore && (
        <button type="button" className="contrast-undo" onClick={onRestore}>
          <Undo2 size={15} aria-hidden="true" />
          Revenir à mes couleurs d’origine
        </button>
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
