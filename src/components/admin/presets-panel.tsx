'use client';

/** Panneau « Dispositions et presets » : la mise en page d'un côté, les couleurs de l'autre. */
import { useRef, useState } from 'react';
import { LayoutPanelTop, Palette as PaletteIcon, Plus } from 'lucide-react';
import {
  colorStyles,
  paletteOf,
  samePalette,
  stylePalette,
  type Palette,
  type Preset,
} from '@/commerce/color-styles';
import { layouts, type Layout } from '@/commerce/layouts';
import { LayoutBuilder, blockLabels } from './layout-builder';
import { useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';

function downloadPresets(presets: Preset[]) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(presets.map(({ name, config }) => ({ name, config })), null, 2)], {
      type: 'application/json',
    }),
  );
  link.download = 'presets-jlshop.json';
  link.click();
  URL.revokeObjectURL(link.href);
}

export function PresetsPanel({
  draft,
  onPreviewLayout,
  onApplyLayout,
  onApplyPalette,
  notify,
}: {
  draft: StoreConfig;
  /** Montre une disposition dans l'aperçu sans l'appliquer ; null l'efface. */
  onPreviewLayout: (layout: Layout | null) => void;
  onApplyLayout: (layout: Layout) => void;
  onApplyPalette: (presetId: string, palette: Palette, message: string) => void;
  notify: (message: string) => void;
}) {
  const presets = useShop((state) => state.presets);
  const activeId = useShop((state) => state.activePresetId);
  const savePreset = useShop((state) => state.savePreset);
  const removePreset = useShop((state) => state.removePreset);
  const setActivePreset = useShop((state) => state.setActivePreset);

  const [tab, setTab] = useState<'layouts' | 'presets'>('layouts');
  const [layout, setLayout] = useState(layouts[0].id);
  /** Composition ouverte : null = fermée, sinon la disposition de départ. */
  const [building, setBuilding] = useState<Layout | 'new' | null>(null);
  const customLayouts = useShop((state) => state.customLayouts);
  const removeLayout = useShop((state) => state.removeLayout);
  const allLayouts = [...layouts, ...customLayouts];
  const chosen = allLayouts.find((entry) => entry.id === layout) ?? layouts[0];
  const mine = customLayouts.find((entry) => entry.id === chosen.id);
  const nameInput = useRef<HTMLInputElement>(null);
  /** Nom saisi ; null = celui du preset actif. */
  const [typed, setTyped] = useState<string | null>(null);
  /** Couleurs d'avant le premier preset choisi, pour pouvoir y revenir. */
  const [before, setBefore] = useState<Palette | null>(null);

  const palettes = [
    ...colorStyles.map((style) => {
      const saved = presets.find((preset) => preset.id === style.id);
      return {
        id: style.id,
        name: style.name,
        mood: saved ? 'Modifié' : style.mood,
        palette: saved ? paletteOf(saved.config) : stylePalette(style),
      };
    }),
    ...presets
      .filter((preset) => !colorStyles.some((style) => style.id === preset.id))
      .map((preset) => ({
        id: preset.id,
        name: preset.name,
        mood: 'Mon preset',
        palette: paletteOf(preset.config),
      })),
  ];
  const active = palettes.find((entry) => entry.id === activeId);
  const activeStyle = colorStyles.find((style) => style.id === activeId);
  const name = typed ?? active?.name ?? '';

  function choose(entry: (typeof palettes)[number]) {
    if (!activeId && !before) setBefore(paletteOf(draft));
    setTyped(null);
    onApplyPalette(
      entry.id,
      entry.palette,
      'Preset « ' + entry.name + ' » appliqué. Tes changements de couleur y sont enregistrés.',
    );
  }
  async function importPresets(file: File) {
    try {
      const entries: unknown = JSON.parse(await file.text());
      if (!Array.isArray(entries) || !entries.length) throw new Error('vide');
      // Importer n'active rien : le preset en cours reste celui d'avant.
      const keep = useShop.getState().activePresetId;
      for (const { name: label, config } of entries as Preset[]) {
        // Un preset déjà présent n'est pas ajouté une seconde fois.
        if (!useShop.getState().presets.some((preset) => preset.name === label.trim()))
          savePreset(label, config);
      }
      setActivePreset(keep);
      notify('Presets importés.');
    } catch {
      notify('Ce fichier ne contient pas de presets valides.');
    }
  }

  return (
    <article className="panel stack cms-presets">
      <h2>Dispositions et presets</h2>
      <div className="mode-switch" role="group" aria-label="Dispositions ou presets">
        {(
          [
            ['layouts', 'Dispositions', LayoutPanelTop],
            ['presets', 'Presets', PaletteIcon],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            aria-pressed={tab === value}
            onClick={() => {
              setTab(value);
              setBuilding(null);
              onPreviewLayout(null);
            }}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {tab === 'layouts' ? (
        <>
          <p className="muted">
            Une disposition règle l’ordre et la visibilité des sections. Elle ne touche pas aux
            couleurs.
          </p>
          <fieldset className="layout-cards">
            <legend className="sr-only">Disposition de départ</legend>
            {allLayouts.map((entry) => (
              <label key={entry.id} className="layout-card">
                <input
                  type="radio"
                  name="disposition"
                  value={entry.id}
                  checked={layout === entry.id}
                  aria-label={entry.label}
                  onChange={() => {
                    setLayout(entry.id);
                    setBuilding(null);
                    onPreviewLayout(entry);
                  }}
                />
                <span className="layout-wire" aria-hidden="true">
                  {entry.order.map((type) => (
                    <span
                      key={type}
                      className={
                        'wire-' + type + (type === 'hero' && entry.hero === 'compact' ? ' is-short' : '')
                      }
                    >
                      {blockLabels[type]}
                    </span>
                  ))}
                </span>
                <strong>{entry.label}</strong>
                <small>{entry.description}</small>
              </label>
            ))}
          </fieldset>
          <button type="button" className="button dark" onClick={() => onApplyLayout(chosen)}>
            Appliquer la disposition
          </button>
          {building ? (
            <LayoutBuilder
              key={building === 'new' ? 'new' : building.id}
              source={building === 'new' ? null : building}
              sections={draft.sections}
              onPreview={onPreviewLayout}
              onCancel={() => {
                setBuilding(null);
                onPreviewLayout(null);
              }}
              onSaved={(saved) => {
                setBuilding(null);
                setLayout(saved.id);
                onPreviewLayout(saved);
                notify('Disposition « ' + saved.label + ' » enregistrée.');
              }}
            />
          ) : (
            <button type="button" className="button outline" onClick={() => setBuilding('new')}>
              <Plus size={16} aria-hidden="true" />
              Créer ma disposition
            </button>
          )}
          {mine && !building && (
            <div className="admin-actions">
              <button type="button" className="button outline" onClick={() => setBuilding(mine)}>
                Modifier
              </button>
              <button
                type="button"
                className="button outline"
                onClick={() => {
                  removeLayout(mine.id);
                  setLayout(layouts[0].id);
                  onPreviewLayout(null);
                  notify('Disposition supprimée.');
                }}
              >
                Supprimer la disposition
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="muted">
            {active
              ? 'Preset actif : « ' + active.name + ' ». Chaque changement de couleur y est enregistré automatiquement.'
              : 'Choisis une palette : tes changements de couleur y seront enregistrés automatiquement.'}
          </p>
          <div className="color-styles" role="group" aria-label="Palettes">
            {palettes.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={entry.id === activeId}
                onClick={() => choose(entry)}
              >
                <span className="color-styles-swatches" aria-hidden="true">
                  {[
                    entry.palette.primary,
                    entry.palette.accent,
                    entry.palette.pageColor,
                    entry.palette.darkPalette.surface || '#14181f',
                  ].map((value, index) => (
                    <i key={index} style={{ background: value }} />
                  ))}
                </span>
                <strong>{entry.name}</strong>
                <small>{entry.mood}</small>
              </button>
            ))}
            <button
              type="button"
              className="color-styles-new"
              onClick={() => {
                // Aucun preset actif : les essais ne modifient pas le précédent.
                setActivePreset('');
                setTyped('');
                requestAnimationFrame(() => nameInput.current?.focus());
                notify('Nomme ton preset, enregistre-le, puis choisis ses couleurs.');
              }}
            >
              <Plus size={20} aria-hidden="true" />
              <strong>Nouveau preset</strong>
            </button>
          </div>
          {activeStyle && active && !samePalette(active.palette, stylePalette(activeStyle)) && (
            <button
              type="button"
              className="button outline"
              onClick={() =>
                onApplyPalette(
                  activeStyle.id,
                  stylePalette(activeStyle),
                  'Couleurs d’origine de « ' + activeStyle.name + ' » rétablies.',
                )
              }
            >
              Rétablir les couleurs d’origine
            </button>
          )}
          {before && (
            <button
              type="button"
              className="button outline"
              onClick={() => {
                onApplyPalette('', before, 'Tes couleurs précédentes sont rétablies.');
                setBefore(null);
              }}
            >
              Revenir à mes couleurs
            </button>
          )}
          <label>
            Nom du preset
            <input
              ref={nameInput}
              value={name}
              maxLength={60}
              placeholder="Ex. Collection été"
              onChange={(event) => setTyped(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="button outline"
            onClick={() => {
              if (!name.trim()) {
                notify('Saisis un nom pour le preset.');
                return;
              }
              try {
                savePreset(name, draft);
                setTyped(null);
                notify('Preset enregistré sur cet appareil.');
              } catch {
                notify('Vérifie les champs de la configuration avant d’enregistrer le preset.');
              }
            }}
          >
            Enregistrer ce preset
          </button>
          {active && !activeStyle && (
            <button
              type="button"
              className="button outline"
              onClick={() => {
                removePreset(active.id);
                setTyped(null);
                notify('Preset supprimé.');
              }}
            >
              Supprimer le preset
            </button>
          )}
          <div className="admin-actions">
            <button
              type="button"
              className="button outline"
              disabled={!presets.length}
              onClick={() => downloadPresets(presets)}
            >
              Exporter les presets
            </button>
            <label className="button outline">
              Importer des presets
              <input
                type="file"
                accept="application/json,.json"
                className="visually-hidden"
                onChange={(event) => {
                  const input = event.target;
                  const file = input.files?.[0];
                  if (file) void importPresets(file);
                  input.value = '';
                }}
              />
            </label>
          </div>
          <p className="muted">
            Les presets sont conservés dans ce navigateur. Exporte-les pour les retrouver sur un
            autre appareil ou une autre adresse du site.
          </p>
        </>
      )}
    </article>
  );
}
