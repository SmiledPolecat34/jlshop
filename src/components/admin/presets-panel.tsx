'use client';

/** Palettes de couleurs et de thème : choisir, créer, agir sur plusieurs. */
import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  colorStyles,
  paletteOf,
  samePalette,
  stylePalette,
  type Palette,
  type Preset,
} from '@/commerce/color-styles';
import { useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';

function downloadPresets(presets: Array<Pick<Preset, 'name' | 'config'>>) {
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
  onApplyPalette,
  notify,
}: {
  draft: StoreConfig;
  onApplyPalette: (presetId: string, palette: Palette, message: string) => void;
  notify: (message: string) => void;
}) {
  const presets = useShop((state) => state.presets);
  const activeId = useShop((state) => state.activePresetId);
  const savePreset = useShop((state) => state.savePreset);
  const removePreset = useShop((state) => state.removePreset);
  const setActivePreset = useShop((state) => state.setActivePreset);

  /** Nom saisi ; null = celui du preset actif. */
  const [typed, setTyped] = useState<string | null>(null);
  /** Couleurs d'avant le premier preset choisi, pour pouvoir y revenir. */
  const [before, setBefore] = useState<Palette | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);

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
  const selection = palettes.filter((entry) => checked.includes(entry.id));
  // Seuls les presets personnels et les palettes JL modifiées ont des données à retirer.
  const removable = selection.filter((entry) => presets.some((preset) => preset.id === entry.id));

  function choose(entry: (typeof palettes)[number]) {
    if (!activeId && !before) setBefore(paletteOf(draft));
    setTyped(null);
    onApplyPalette(
      entry.id,
      entry.palette,
      'Preset « ' + entry.name + ' » appliqué. Tes changements y sont enregistrés.',
    );
  }
  function configOf(entry: (typeof palettes)[number]) {
    return { ...draft, ...entry.palette };
  }
  function duplicate() {
    const keep = useShop.getState().activePresetId;
    for (const entry of selection) {
      const taken = new Set(useShop.getState().presets.map((preset) => preset.name));
      let copy = (entry.name + ' (copie)').slice(0, 60);
      for (let index = 2; taken.has(copy); index++) copy = entry.name + ' (copie ' + index + ')';
      savePreset(copy, configOf(entry));
    }
    setActivePreset(keep);
    setChecked([]);
    notify(selection.length > 1 ? 'Palettes dupliquées.' : 'Palette dupliquée.');
  }
  function removeSelection() {
    for (const entry of removable) {
      // La palette JL affichée retrouve ses couleurs d'origine.
      const style = colorStyles.find((item) => item.id === entry.id);
      removePreset(entry.id);
      if (style && entry.id === activeId)
        onApplyPalette(style.id, stylePalette(style), 'Palette réinitialisée.');
    }
    setChecked([]);
    setConfirming(false);
    setTyped(null);
    notify('Sélection supprimée.');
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
      <h2>Presets</h2>
      <p className="muted">
        {active
          ? 'Preset actif : « ' + active.name + ' ». Chaque changement de couleur ou de thème y est enregistré automatiquement.'
          : 'Choisis une palette : tes changements de couleur et de thème y seront enregistrés automatiquement.'}
      </p>
      <div className="color-styles" role="group" aria-label="Palettes">
        {palettes.map((entry) => (
          <div key={entry.id} className="palette-card">
            <button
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
            <input
              type="checkbox"
              aria-label={'Sélectionner ' + entry.name}
              checked={checked.includes(entry.id)}
              onChange={(event) => {
                setConfirming(false);
                setChecked(
                  event.target.checked
                    ? [...checked, entry.id]
                    : checked.filter((id) => id !== entry.id),
                );
              }}
            />
          </div>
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
      {selection.length > 0 && (
        <div className="palette-actions" role="group" aria-label="Actions sur la sélection">
          <strong>
            {selection.length} palette{selection.length > 1 ? 's' : ''} sélectionnée
            {selection.length > 1 ? 's' : ''}
          </strong>
          <button type="button" className="button outline" onClick={duplicate}>
            Dupliquer
          </button>
          <button
            type="button"
            className="button outline"
            onClick={() =>
              downloadPresets(selection.map((entry) => ({ name: entry.name, config: configOf(entry) })))
            }
          >
            Exporter la sélection
          </button>
          {confirming ? (
            <button type="button" className="button dark" onClick={removeSelection}>
              Confirmer la suppression
            </button>
          ) : (
            <button
              type="button"
              className="button outline"
              disabled={!removable.length}
              onClick={() => setConfirming(true)}
            >
              Supprimer la sélection
            </button>
          )}
          <button
            type="button"
            className="text-link"
            onClick={() => {
              setChecked([]);
              setConfirming(false);
            }}
          >
            Tout désélectionner
          </button>
        </div>
      )}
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
    </article>
  );
}
