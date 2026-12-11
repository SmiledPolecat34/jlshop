'use client';

import { Check, TriangleAlert, Undo2, Wand2 } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { accessibleLabel } from '@/commerce/accessibility';
import {
  contrastChecks,
  type ContrastLevel,
  type ThemeColors,
} from '@/commerce/contrast';
import { ColorField } from './color-field';

const levelText: Record<ContrastLevel, string> = {
  AAA: 'AAA',
  AA: 'AA',
  large: 'Gros texte seul',
  fail: 'Échec',
};

export const keyLabels: Record<keyof ThemeColors, string> = {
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
  elsewhere,
  onChange,
}: {
  label: string;
  value: string;
  editable?: boolean;
  /** Couleur réglée dans le bloc « Couleurs » : ni modifiable ici, ni fixe. */
  elsewhere?: boolean;
  onChange?: (hex: string) => void;
}) {
  if (editable)
    return (
      <div className="contrast-block">
        <ColorField label={label} value={value} onChange={(hex) => onChange?.(hex)} />
      </div>
    );
  return (
    <div className={'contrast-block' + (elsewhere ? '' : ' is-fixed')}>
      <span>{label}</span>
      <span className="contrast-fixed" style={{ background: value }} title={elsewhere ? 'Réglé par « Cartes, menus et fenêtres »' : 'Valeur fixe'} />
    </div>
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
  surface,
  previewIssues = 0,
  onChange,
  onAutoFix,
  busy = false,
  onRestore,
  fixNote = '',
}: {
  colors: ThemeColors;
  /** Fond des cartes du thème clair, sur lequel les textes sont contrôlés. */
  surface?: string;
  /** Textes non conformes réellement repérés dans l'aperçu (thème clair). */
  previewIssues?: number;
  onChange: (key: keyof ThemeColors, hex: string) => void;
  /** Corrige d'un coup tous les contrastes, thème clair et thème sombre. */
  onAutoFix: () => void;
  /** Analyse en cours : le bouton de correction est désactivé. */
  busy?: boolean;
  /** Rétablit les couleurs d'avant la correction (absent : rien à rétablir). */
  onRestore?: () => void;
  /** Résumé de la dernière correction. */
  fixNote?: string;
}) {
  const config = useShop((state) => state.config);
  const checks = contrastChecks(colors, surface);
  const failing = checks.filter((check) => !check.passes);
  const ok = failing.length === 0 && previewIssues === 0;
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
                : 'Certains textes de l’aperçu restent illisibles : la correction automatique ajuste les couleurs concernées.'}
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
                elsewhere={!check.backgroundKey && check.background === surface}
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
        <p className="contrast-fix-note">
          Corrige tous les textes des thèmes clair et sombre en modifiant le
          minimum de couleurs.
        </p>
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
    </section>
  );
}
