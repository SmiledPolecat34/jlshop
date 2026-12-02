'use client';

import { useState } from 'react';
import { Check, TriangleAlert, Undo2, Wand2 } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { accessibleLabel } from '@/commerce/accessibility';
import {
  contrastChecks,
  fixThemeColors,
  pickThemeColors,
  themeColorKeys,
  type ContrastLevel,
  type ThemeColors,
} from '@/commerce/contrast';

const levelText: Record<ContrastLevel, string> = {
  AAA: 'AAA',
  AA: 'AA',
  large: 'Gros texte seul',
  fail: 'Échec',
};

const keyLabels: Record<keyof ThemeColors, string> = {
  primary: 'Couleur principale',
  accent: 'Couleur d’accent',
  text: 'Texte principal',
  muted: 'Texte secondaire',
  onPrimary: 'Texte sur couleur principale',
  onAccent: 'Texte sur couleur d’accent',
};

function ColorBlock({
  label,
  value,
  editable,
  onChange,
}: {
  label: string;
  value: string;
  editable?: boolean;
  onChange?: (hex: string) => void;
}) {
  return (
    <label className={'contrast-block' + (editable ? '' : ' is-fixed')}>
      <span>{label}</span>
      {editable ? (
        <input
          type="color"
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
        />
      ) : (
        <span
          className="contrast-fixed"
          style={{ background: value }}
          title="Valeur fixe"
        />
      )}
    </label>
  );
}

/**
 * Indicateur de conformité WCAG 2.x AA du thème. Chaque ligne est une paire
 * texte / fond réellement utilisée par la boutique : on règle les couleurs
 * directement dans la ligne et le ratio se met à jour tout de suite. Le bouton
 * de correction répare toutes les paires non conformes d'un coup et mémorise
 * les couleurs d'origine pour pouvoir y revenir.
 */
export function ContrastReport({
  colors,
  previewIssues = 0,
  onChange,
}: {
  colors: ThemeColors;
  /** Textes non conformes réellement repérés dans l'aperçu de la boutique. */
  previewIssues?: number;
  onChange: (key: keyof ThemeColors, hex: string) => void;
}) {
  const config = useShop((state) => state.config);
  const checks = contrastChecks(colors);
  const failing = checks.filter((check) => !check.passes);
  const ok = failing.length === 0 && previewIssues === 0;
  const fix = fixThemeColors(colors);
  const [backup, setBackup] = useState<ThemeColors | null>(null);

  function applyFix() {
    setBackup((current) => current ?? pickThemeColors(colors));
    for (const key of fix.changed) onChange(key, fix.colors[key]);
  }
  function restore() {
    if (!backup) return;
    for (const key of themeColorKeys)
      if (backup[key] !== colors[key]) onChange(key, backup[key]);
    setBackup(null);
  }
  return (
    <section
      className={'contrast-report ' + (ok ? 'is-ok' : 'is-fail')}
      aria-label={accessibleLabel(config, 'contrastReport')}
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
              ? 'Conforme WCAG AA'
              : 'Non conforme WCAG AA · ' +
                (failing.length
                  ? failing.length +
                    ' contraste' +
                    (failing.length > 1 ? 's' : '') +
                    ' à corriger'
                  : previewIssues +
                    ' texte' +
                    (previewIssues > 1 ? 's' : '') +
                    ' de l’aperçu à corriger')}
          </strong>
          <small>
            {ok
              ? 'Toutes les paires de couleurs et tous les textes de l’aperçu atteignent 4,5:1.'
              : failing.length
                ? 'Le texte courant doit atteindre un ratio de 4,5:1.'
                : 'Les couleurs choisies sont bonnes, mais certains textes de l’aperçu restent illisibles : cliquez sur le compteur rouge de l’aperçu pour les trouver.'}
          </small>
        </div>
      </div>
      <ul>
        {checks.map((check) => (
          <li key={check.id} className={check.passes ? 'pass' : 'fail'}>
            <div className="contrast-head">
              <span
                className="contrast-sample"
                style={{
                  color: check.foreground,
                  background: check.background,
                }}
                aria-hidden="true"
              >
                Aa
              </span>
              <span className="contrast-text">
                <strong>{check.label}</strong>
                <small>{check.detail}</small>
              </span>
              <span className="contrast-score">
                <span className="contrast-ratio">
                  {check.ratio.toFixed(2).replace('.', ',')}:1
                </span>
                <span className={'contrast-level level-' + check.level}>
                  {levelText[check.level]}
                </span>
              </span>
            </div>
            <div className="contrast-blocks">
              <ColorBlock
                label="Texte"
                value={check.foreground}
                editable={!!check.foregroundKey}
                onChange={(hex) =>
                  check.foregroundKey && onChange(check.foregroundKey, hex)
                }
              />
              <ColorBlock
                label="Fond"
                value={check.background}
                editable={!!check.backgroundKey}
                onChange={(hex) =>
                  check.backgroundKey && onChange(check.backgroundKey, hex)
                }
              />
            </div>
          </li>
        ))}
      </ul>
      {!ok && fix.changed.length > 0 && (
        <div className="contrast-actions">
          <button type="button" className="contrast-fix" onClick={applyFix}>
            <Wand2 size={15} aria-hidden="true" />
            Corriger automatiquement
          </button>
          <p className="contrast-fix-note">
            Modifie le minimum :{' '}
            {fix.changed.map((key) => keyLabels[key]).join(', ')}.
          </p>
        </div>
      )}
      {backup && (
        <button type="button" className="contrast-undo" onClick={restore}>
          <Undo2 size={15} aria-hidden="true" />
          Revenir à mes couleurs d’origine
        </button>
      )}
    </section>
  );
}
