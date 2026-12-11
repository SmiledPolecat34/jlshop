'use client';

import { useCallback, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Link2,
  Moon,
  Sun,
  Unlink2,
} from 'lucide-react';
import { catalog, useShop } from '@/commerce/store';
import {
  darkModeDefaultLabels,
  darkPaletteLabels,
  darkModeDefaults,
  type DarkPaletteKey,
  defaultConfig,
  featureLabels,
  typographies,
  type StoreConfig,
} from '@/commerce/config';
import { theme } from '../shared';
import {
  autoDarkColors,
  effectiveDark,
  followLight,
  isSharedColor,
  sharedColorKeys,
  throughFilter,
} from '@/commerce/dark-palette';
import type { Scheme } from '@/commerce/color-scheme';
import { autoFixContrast } from '@/commerce/contrast-autofix';
import { pickThemeColors, type ThemeColors } from '@/commerce/contrast';
import { failing, type ContrastPair } from './contrast-scan';
import { Home } from '../storefront/home';
import { Heading } from './heading';
import { ColorField } from './color-field';
import { darkBackground, lightBackground, readableOn } from '@/commerce/color-bounds';
import { ContrastReport, keyLabels } from './contrast-report';
import { DarkContrast } from './dark-contrast';
import { ProductPicker } from './product-picker';
import { StorePreview } from './store-preview';
import { SectionProducts } from './section-products';
import { productSelections } from '@/commerce/store-content';
import { sectionAriaLabel } from '@/commerce/section-label';
import { accessibleLabel, accessibleLabels } from '@/commerce/accessibility';

const editablePages = [
  ['', 'Accueil', '/'],
  ['catalogue', 'Catalogue', '/catalogue'],
  ['produit', 'Fiches produit', '/produit'],
  ['panier', 'Panier', '/panier'],
  ['commande', 'Commande', '/commande'],
  ['suivi', 'Suivi de commande', '/suivi'],
  ['favoris', 'Favoris', '/favoris'],
  ['compte', 'Compte', '/compte'],
  ['compte/commandes', 'Mes commandes', '/compte/commandes'],
  ['compte/adresses', 'Mes adresses', '/compte/adresses'],
  ['compte/details', 'Mes coordonnées', '/compte/details'],
  ['guide-des-tailles', 'Guide des tailles', '/guide-des-tailles'],
  ['livraison-retours', 'Livraison et retours', '/livraison-retours'],
  ['mentions-legales', 'Mentions légales', '/mentions-legales'],
  ['rgpd', 'RGPD', '/rgpd'],
  ['cgv', 'Conditions de vente', '/cgv'],
  ['cookies', 'Cookies', '/cookies'],
  ['contact', 'Contact', '/contact'],
  ['credits-photos', 'Crédits photos', '/credits-photos'],
] as const;

/** Teinte très claire de l'accent (5 %) : fond de conversation par défaut. */
function tintOf(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  const mix = (shift: number) =>
    Math.round(((n >> shift) & 255) * 0.05 + 255 * 0.95)
      .toString(16)
      .padStart(2, '0');
  return '#' + mix(16) + mix(8) + mix(0);
}

const sectionLabels: Record<StoreConfig['sections'][number]['type'], string> = {
  hero: 'Bannière principale',
  collections: 'Collections',
  bestsellers: 'Meilleures ventes',
  new: 'Nouveautés',
  reviews: 'Avis clients',
  benefits: 'Avantages de la boutique',
  faq: 'Questions fréquentes',
};

const layouts: Array<{
  id: string;
  label: string;
  primary: string;
  accent: string;
  order: StoreConfig['sections'][number]['type'][];
}> = [
  {
    id: 'classique',
    label: 'Classique JLSHOP',
    primary: '#0a0f1a',
    accent: '#3d7fad',
    order: ['hero', 'bestsellers', 'collections', 'new', 'benefits', 'reviews', 'faq'],
  },
  {
    id: 'collections',
    label: 'Collections en avant',
    primary: '#101a32',
    accent: '#2775a8',
    order: ['hero', 'collections', 'new', 'bestsellers', 'benefits', 'reviews', 'faq'],
  },
  {
    id: 'nouveautes',
    label: 'Nouveautés en avant',
    primary: '#151515',
    accent: '#a43e3e',
    order: ['hero', 'new', 'bestsellers', 'collections', 'reviews', 'benefits', 'faq'],
  },
];

/** Réglages enregistrés dès leur modification, sans passer par « Enregistrer ». */
const savedAtOnce = [
  'primary',
  'accent',
  'text',
  'muted',
  'onPrimary',
  'onAccent',
  'pageColor',
  'surfaceColor',
  'darkPalette',
  'linkColors',
  'darkModeEnabled',
  'darkModeDefault',
  'assistantColor',
  'assistantBubble',
  'assistantBackground',
] as const satisfies readonly (keyof StoreConfig)[];

/** Champs de couleur, communs aux deux modes : seules les valeurs changent. */
const colorFields = [
  ['primary', 'Couleur principale'],
  ['accent', 'Couleur d’accent'],
  ['text', 'Texte principal'],
  ['muted', 'Texte secondaire'],
  ['background', 'Fond de la page'],
  ['surface', 'Cartes, menus et fenêtres'],
] as const;
/** Réglage clair des deux fonds, propres à chaque mode. */
const lightBackgroundKeys = { background: 'pageColor', surface: 'surfaceColor' } as const;

function layoutChanges(config: StoreConfig, id: string) {
  const chosen = layouts.find((entry) => entry.id === id)!;
  return {
    // Couleurs liées : le mode sombre suit la nouvelle disposition.
    ...(config.linkColors && {
      darkPalette: followLight(config.darkPalette, ['primary', 'accent']),
    }),
    primary: chosen.primary,
    accent: chosen.accent,
    sections: [...config.sections]
      .sort((a, b) => chosen.order.indexOf(a.type) - chosen.order.indexOf(b.type))
      .map((section, position) => ({ ...section, position })),
  };
}

type StorePreset = { name: string; config: StoreConfig };

function downloadPresets(presets: StorePreset[]) {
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

export function SettingsPage({ config }: { config: StoreConfig }) {
  const save = useShop((state) => state.saveConfig);
  const overrides = useShop((state) => state.overrides);
  const presets = useShop((state) => state.presets);
  const savePreset = useShop((state) => state.savePreset);
  const removePreset = useShop((state) => state.removePreset);
  const edits = useShop((state) => state.settingsDraft);
  const setEdits = useShop((state) => state.editSettings);
  const [previewIssues, setPreviewIssues] = useState({ light: 0, dark: 0 });
  type Measure = () => Promise<{ light: ContrastPair[]; dark: ContrastPair[] }>;
  const measure = useRef<Measure | null>(null);
  const onMeasure = useCallback((next: Measure | null) => {
    measure.current = next;
  }, []);
  const [fixing, setFixing] = useState(false);
  const [fixBackup, setFixBackup] = useState<{
    colors: ThemeColors;
    darkPalette: StoreConfig['darkPalette'];
  } | null>(null);
  const [fixNote, setFixNote] = useState('');
  const [message, setMessage] = useState('');
  // Mode dont on règle les couleurs ; l'aperçu affiche le même.
  const [mode, setMode] = useState<Scheme>('light');
  const [sectionType, setSectionType] = useState<StoreConfig['sections'][number]['type']>('hero');
  const [editingPage, setEditingPage] = useState('');
  const [editingCollection, setEditingCollection] = useState('');
  const [layout, setLayout] = useState(layouts[0].id);
  const [previewLayout, setPreviewLayout] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const draft = useMemo(() => ({ ...config, ...edits }), [config, edits]);
  const autoDark = useMemo(() => autoDarkColors(draft), [draft]);
  const editing: Scheme = draft.darkModeEnabled ? mode : 'light';
  const previewConfig = useMemo(() => previewLayout
    ? { ...draft, ...layoutChanges(draft, previewLayout) }
    : draft, [draft, previewLayout]);
  const form = useRef<HTMLFormElement>(null);
  const dirty = Object.entries(edits).some(([key, value]) =>
    JSON.stringify(value) !== JSON.stringify(config[key as keyof StoreConfig]),
  );
  const customColors = savedAtOnce.some(
    (key) => JSON.stringify(config[key]) !== JSON.stringify(defaultConfig[key]),
  );
  const items = useMemo(() => catalog(overrides), [overrides]);
  function change<K extends keyof StoreConfig>(key: K, value: StoreConfig[K]) {
    if (key === 'primary' || key === 'accent' || key === 'sections') setPreviewLayout(null);
    if (isSharedColor(key)) {
      const current = useShop.getState().config;
      if (current.linkColors) {
        save({
          ...current,
          [key]: value,
          darkPalette: followLight(current.darkPalette, [key]),
        });
        setEdits((previous) =>
          Object.fromEntries(
            Object.entries(previous).filter(([name]) => name !== key && name !== 'darkPalette'),
          ),
        );
        setMessage('Couleurs et thème enregistrés.');
        return;
      }
    }
    // Couleurs et thème : enregistrés tout de suite, rien à perdre si la page se
    // recharge ou si le site se verrouille.
    if ((savedAtOnce as readonly string[]).includes(key)) {
      save({ ...useShop.getState().config, [key]: value });
      setEdits((previous) =>
        Object.fromEntries(Object.entries(previous).filter(([name]) => name !== key)),
      );
      setMessage('Couleurs et thème enregistrés.');
      return;
    }
    setEdits((previous) => ({ ...previous, [key]: value }));
    setMessage('');
  }
  // Correction automatique : mesure chaque texte de l'aperçu (thèmes clair et
  // sombre), puis ajuste les couleurs concernées jusqu'à 4,5:1 partout.
  async function autoFix() {
    if (fixing) return;
    setFixing(true);
    setFixBackup(
      (current) =>
        current ?? {
          colors: pickThemeColors(draft),
          darkPalette: draft.darkPalette,
        },
    );
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    const touchedLight = new Set<keyof ThemeColors>();
    const touchedDark = new Set<DarkPaletteKey>();
    let working: StoreConfig = draft;
    let residual = 0;
    try {
      // Plusieurs passes : mesurer toutes les pages, corriger, puis vérifier
      // à l'écran que plus rien ne reste sous 4,5:1.
      for (let pass = 0; pass < 3; pass++) {
        setFixNote(
          pass === 0
            ? 'Analyse de toutes les pages de la boutique…'
            : 'Vérification à l’écran…',
        );
        const both = (await measure.current?.()) ?? { light: [], dark: [] };
        const pairs = [...both.light, ...both.dark];
        residual = pairs.filter(failing).length;
        if (!residual) break;
        const fix = autoFixContrast(
          working,
          pairs.map(({ fg, bg, min, zone }) => ({ fg, bg, min, zone })),
        );
        if (!fix.changed.light.length && !fix.changed.dark.length) break;
        for (const key of fix.changed.light) {
          change(key, fix.colors[key]);
          touchedLight.add(key);
        }
        if (fix.changed.dark.length) {
          change('darkPalette', { ...working.darkPalette, ...fix.darkPalette });
          fix.changed.dark.forEach((key) => touchedDark.add(key));
        }
        working = {
          ...working,
          ...Object.fromEntries(fix.changed.light.map((key) => [key, fix.colors[key]])),
          darkPalette: { ...working.darkPalette, ...fix.darkPalette },
        };
        // Laisse l'aperçu se redessiner avec les nouvelles couleurs.
        await wait(700);
        if (pass === 2) {
          const check = (await measure.current?.()) ?? { light: [], dark: [] };
          residual = [...check.light, ...check.dark].filter(failing).length;
        }
      }
    } finally {
      setFixing(false);
    }
    const names = [
      ...[...touchedLight].map((key) => keyLabels[key].toLowerCase()),
      ...[...touchedDark].map(
        (key) => darkPaletteLabels[key].toLowerCase() + ' (mode sombre)',
      ),
    ];
    setFixNote(
      (names.length ? 'Modifié : ' + names.join(', ') + '. ' : 'Aucune couleur à modifier. ') +
        (residual
          ? residual +
            (residual > 1 ? ' textes restent' : ' texte reste') +
            ' sous 4,5:1 : ' +
            (residual > 1 ? 'ils dépendent' : 'il dépend') +
            ' d’une couleur fixe de la boutique.'
          : 'Tous les textes atteignent 4,5:1, thèmes clair et sombre.'),
    );
  }
  function restoreFix() {
    if (!fixBackup) return;
    for (const key of Object.keys(fixBackup.colors) as (keyof ThemeColors)[])
      change(key, fixBackup.colors[key]);
    change('darkPalette', fixBackup.darkPalette);
    setFixBackup(null);
    setFixNote('');
  }
  function toggleLink() {
    const current = useShop.getState().config;
    const linkColors = !current.linkColors;
    // Délier fige les couleurs sombres affichées ; lier les fait suivre le clair.
    const shown = effectiveDark(current);
    const darkPalette = linkColors
      ? followLight(current.darkPalette)
      : {
          ...current.darkPalette,
          ...Object.fromEntries(sharedColorKeys.map((key) => [key, shown[key]])),
        };
    save({ ...current, linkColors, darkPalette });
    setEdits((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([name]) => name !== 'darkPalette'),
      ),
    );
    setPreviewLayout(null);
    setMessage(
      linkColors
        ? 'Couleurs liées : le mode sombre suit le mode clair.'
        : 'Couleurs distinctes : chaque mode garde les siennes.',
    );
  }
  function move(index: number, offset: number) {
    const next = [...draft.sections];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    change(
      'sections',
      next.map((section, position) => ({ ...section, position })),
    );
  }
  async function importPresets(file: File) {
    try {
      const entries: unknown = JSON.parse(await file.text());
      if (!Array.isArray(entries) || !entries.length) throw new Error('vide');
      for (const { name, config: saved } of entries as StorePreset[]) {
        // Un preset déjà présent n'est pas ajouté une seconde fois.
        if (!useShop.getState().presets.some((preset) => preset.name === name.trim()))
          savePreset(name, saved);
      }
      setMessage('Presets importés.');
    } catch {
      setMessage('Ce fichier ne contient pas de presets valides.');
    }
  }
  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      save(draft);
      setEdits(() => ({}));
      setPreviewLayout(null);
      setMessage('Configuration enregistrée.');
    } catch {
      setMessage('Vérifie le nom, les chemins d’images et les couleurs.');
    }
  }
  const featuredPickers = (
    <>
      <ProductPicker
        label="Maillot de gauche (principal)"
        value={draft.editorial.mainProduct}
        items={items}
        exclude={draft.editorial.secondProduct}
        onChange={(id) =>
          change('editorial', { ...draft.editorial, mainProduct: id })
        }
      />
      <button
        type="button"
        className="picker-swap"
        disabled={!draft.editorial.secondProduct}
        onClick={() =>
          change('editorial', {
            ...draft.editorial,
            mainProduct: draft.editorial.secondProduct,
            secondProduct: draft.editorial.mainProduct,
          })
        }
      >
        <ArrowUpDown size={16} aria-hidden="true" />
        Inverser les deux maillots
      </button>
      <ProductPicker
        label="Maillot de droite (secondaire)"
        value={draft.editorial.secondProduct}
        items={items}
        exclude={draft.editorial.mainProduct}
        emptyLabel="Aucun"
        onChange={(id) =>
          change('editorial', { ...draft.editorial, secondProduct: id })
        }
      />
      <p className="picker-hint">
        Le lien vers la fiche produit est ajouté automatiquement et l’aperçu se
        met à jour tout de suite.
      </p>
    </>
  );
  return (
    <>
      <Heading title="Configuration boutique">
        Personnaliser la boutique et prévisualiser les changements.
      </Heading>
      <div className="settings-layout">
        <form ref={form} className="stack" onSubmit={saveSettings}>
          <article className="panel stack cms-presets">
            <h2>Dispositions et presets</h2>
            <p className="muted">Choisis une base pour l’ordre des sections et les couleurs, ou retrouve tes réglages sauvegardés.</p>
            <label>
              Disposition de départ
              <select value={layout} onChange={(event) => {
                setLayout(event.target.value);
                setPreviewLayout(event.target.value);
                setMessage('');
              }}>
                {layouts.map((entry) => <option key={entry.id} value={entry.id}>{entry.label}</option>)}
              </select>
            </label>
            {previewLayout && <p className="muted">Aperçu temporaire : cliquez sur « Appliquer la disposition » pour conserver ce choix dans le brouillon.</p>}
            <button type="button" className="button outline" onClick={() => {
              setEdits((previous) => ({ ...previous, ...layoutChanges(draft, layout) }));
              setPreviewLayout(null);
              setMessage('Disposition appliquée à l’aperçu. Enregistre pour publier dans la maquette.');
            }}>Appliquer la disposition</button>
            <label>
              Nom du preset
              <input value={presetName} maxLength={60} placeholder="Ex. Collection été" onChange={(event) => setPresetName(event.target.value)} />
            </label>
            <button type="button" className="button outline" onClick={() => {
              if (!presetName.trim()) {
                setMessage('Saisis un nom pour le preset.');
                return;
              }
              try {
                savePreset(presetName, draft);
                setPresetName('');
                setMessage('Preset enregistré sur cet appareil.');
              } catch {
                setMessage('Vérifie les champs de la configuration avant d’enregistrer le preset.');
              }
            }}>Enregistrer ce preset</button>
            <div className="admin-actions">
              <button type="button" className="button outline" disabled={!presets.length} onClick={() => downloadPresets(presets)}>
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
              Les presets sont conservés dans ce navigateur. Exporte-les pour les
              retrouver sur un autre appareil ou une autre adresse du site.
            </p>
            {presets.length > 0 && (
              <>
                <label>
                  Preset enregistré
                  <select value={selectedPreset} onChange={(event) => setSelectedPreset(event.target.value)}>
                    <option value="">Choisir un preset</option>
                    {presets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
                  </select>
                </label>
                <div className="admin-actions">
                  <button type="button" className="button outline" disabled={!selectedPreset} onClick={() => {
                    const preset = presets.find((entry) => entry.id === selectedPreset);
                    if (!preset) return;
                    setEdits(() => structuredClone(preset.config));
                    setPreviewLayout(null);
                    setMessage('Preset appliqué à l’aperçu. Enregistre pour publier dans la maquette.');
                  }}>Appliquer le preset</button>
                  <button type="button" className="button outline" disabled={!selectedPreset} onClick={() => {
                    removePreset(selectedPreset);
                    setSelectedPreset('');
                    setMessage('Preset supprimé.');
                  }}>Supprimer le preset</button>
                </div>
              </>
            )}
          </article>
          <article className="panel stack cms-identity">
            <h2>Identité visuelle</h2>
            <label>
              Nom de la boutique
              <input
                value={draft.name}
                onChange={(event) => change('name', event.target.value)}
                required
              />
            </label>
            <label>
              Logo (chemin ou URL)
              <input
                value={draft.logo}
                onChange={(event) => change('logo', event.target.value)}
                required
              />
            </label>
            <label>
              Favicon (chemin ou URL)
              <input
                value={draft.favicon}
                onChange={(event) => change('favicon', event.target.value)}
                required
              />
            </label>
            <h3>Couleurs</h3>
            <div className="mode-switch" role="group" aria-label="Mode dont régler les couleurs">
              {(
                [
                  ['light', 'Clair', Sun],
                  ['dark', 'Sombre', Moon],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={editing === value}
                  disabled={value === 'dark' && !draft.darkModeEnabled}
                  onClick={() => setMode(value)}
                >
                  <Icon size={15} aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={'button link-colors ' + (draft.linkColors ? 'dark' : 'outline')}
              aria-pressed={draft.linkColors}
              onClick={toggleLink}
            >
              {draft.linkColors ? (
                <Link2 size={16} aria-hidden="true" />
              ) : (
                <Unlink2 size={16} aria-hidden="true" />
              )}
              Lier les couleurs clair et sombre
            </button>
            <p className="muted">
              {draft.linkColors
                ? 'Liées : une couleur modifiée dans un mode est reportée dans l’autre. Les deux fonds se règlent toujours mode par mode.'
                : 'Distinctes : chaque mode garde ses propres couleurs.'}
            </p>
            <div className="two-fields">
              {colorFields.map(([key, label]) => {
                const shared = isSharedColor(key);
                const lightKey = shared ? key : lightBackgroundKeys[key];
                const dark = editing === 'dark';
                const value = dark ? draft.darkPalette[key] || autoDark[key] : draft[lightKey];
                const bound = !shared
                  ? dark
                    ? darkBackground
                    : lightBackground
                  : key === 'text' || key === 'muted'
                    ? readableOn(
                        dark
                          ? [
                              draft.darkPalette.background || autoDark.background,
                              draft.darkPalette.surface || autoDark.surface,
                            ]
                          : [draft.pageColor, draft.surfaceColor],
                      )
                    : undefined;
                return (
                  <div className="color-field" key={key}>
                    <ColorField
                      label={label}
                      value={value}
                      bound={bound}
                      onChange={(hex) => {
                        if (editing === 'light') {
                          change(lightKey, hex);
                        } else if (shared && draft.linkColors) {
                          change(key, throughFilter(hex));
                        } else {
                          change('darkPalette', { ...draft.darkPalette, [key]: hex });
                        }
                      }}
                    />
                    {editing === 'dark' && draft.darkPalette[key] ? (
                      <button
                        type="button"
                        className="text-link"
                        onClick={() =>
                          change('darkPalette', { ...draft.darkPalette, [key]: '' })
                        }
                      >
                        Revenir à l’automatique
                      </button>
                    ) : editing === 'dark' ? (
                      <small className="muted">Automatique</small>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {editing === 'light' ? (
              <ContrastReport
                colors={draft}
                surface={draft.surfaceColor}
                previewIssues={previewIssues.light}
                onChange={(key, hex) => change(key, hex)}
                onAutoFix={autoFix}
                busy={fixing}
                onRestore={fixBackup ? restoreFix : undefined}
                fixNote={fixNote}
              />
            ) : (
              <DarkContrast
                config={draft}
                previewIssues={previewIssues.dark}
                onAutoFix={autoFix}
                busy={fixing}
                onRestore={fixBackup ? restoreFix : undefined}
                fixNote={fixNote}
              />
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={draft.darkModeEnabled}
                onChange={(event) =>
                  change('darkModeEnabled', event.target.checked)
                }
              />{' '}
              Afficher le bouton lune / soleil dans l’en-tête
            </label>
            <label>
              Thème à la première visite
              <select
                value={draft.darkModeDefault}
                disabled={!draft.darkModeEnabled}
                onChange={(event) =>
                  change(
                    'darkModeDefault',
                    event.target.value as StoreConfig['darkModeDefault'],
                  )
                }
              >
                {darkModeDefaults.map((value) => (
                  <option key={value} value={value}>
                    {darkModeDefaultLabels[value]}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">
              Le choix du visiteur est conservé sur son appareil et prime sur ce
              réglage. Les photos, le hero et les cartes de collection gardent
              leurs couleurs d’origine.
            </p>
            <label>
              Typographie
              <select
                value={draft.typography}
                onChange={(event) =>
                  change(
                    'typography',
                    event.target.value as StoreConfig['typography'],
                  )
                }
              >
                {typographies.map((font) => (
                  <option key={font} value={font} style={{ fontFamily: `"${font}", sans-serif` }}>
                    {font.replace(' Variable', '')}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="range-label">
                Arrondi des blocs
                <output className="range-value">{draft.corners} px</output>
              </span>
              <input
                type="range"
                min="0"
                max="24"
                value={draft.corners}
                onChange={(event) =>
                  change('corners', Number(event.target.value))
                }
              />
            </label>
            <label>
              Texte de la promotion
              <input
                value={draft.promotion}
                onChange={(event) => change('promotion', event.target.value)}
              />
            </label>
          </article>
          <article className="panel stack">
            <h2>Mise en avant d’accueil</h2>
            <label>
              Libellé de la collection
              <input
                maxLength={48}
                value={draft.editorial.kicker}
                onChange={(event) =>
                  change('editorial', {
                    ...draft.editorial,
                    kicker: event.target.value,
                  })
                }
              />
            </label>
            <label>
              Mot en arrière-plan
              <input
                maxLength={14}
                value={draft.editorial.backdrop}
                onChange={(event) =>
                  change('editorial', {
                    ...draft.editorial,
                    backdrop: event.target.value,
                  })
                }
              />
            </label>
            {featuredPickers}
          </article>
          <article className="panel stack assistant-settings">
            <h2>Assistant IA</h2>
            <label className="check">
              <input
                type="checkbox"
                checked={draft.assistantEnabled}
                onChange={(event) =>
                  change('assistantEnabled', event.target.checked)
                }
              />{' '}
              Afficher l’assistant sur la boutique
            </label>
            <label>
              Nom de l’assistant
              <input
                value={draft.assistantName}
                maxLength={24}
                disabled={!draft.assistantEnabled}
                onChange={(event) =>
                  change('assistantName', event.target.value)
                }
              />
            </label>
            <div className="two-fields">
              {(
                [
                  ['assistantColor', 'Couleur du bouton et de l’en-tête', draft.primary],
                  ['assistantBubble', 'Couleur des bulles du chat', draft.accent],
                  ['assistantBackground', 'Couleur de fond de la conversation', tintOf(draft.accent)],
                ] as const
              ).map(([key, label, fallback]) => (
                <div className="color-field" key={key}>
                  <ColorField
                    label={label}
                    disabled={!draft.assistantEnabled}
                    value={draft[key] || fallback}
                    onChange={(hex) => change(key, hex)}
                  />
                  {draft[key] ? (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => change(key, '')}
                    >
                      Suivre les couleurs du thème
                    </button>
                  ) : (
                    <small className="muted">Suit les couleurs du thème</small>
                  )}
                </div>
              ))}
            </div>
            <p className="muted">
              Le texte s’adapte automatiquement (noir ou blanc) pour rester
              lisible. L’aperçu à droite montre l’assistant en direct.
            </p>
          </article>
          <article className="panel stack">
            <h2>Fonctionnalités</h2>
            <label>
              Produits par page du catalogue
              <input type="number" min="1" max="100" value={draft.catalogPageSize} onChange={(event) => change('catalogPageSize', Number(event.target.value))} />
            </label>
            <details className="cms-related">
              <summary>Configurer les produits par collection</summary>
              <label>
                Page catalogue
                <select value={editingCollection} onChange={(event) => setEditingCollection(event.target.value)}>
                  <option value="">Tous les maillots</option>
                  {[...new Set(items.map((item) => item.collection))].map((collection) => (
                    <option key={collection} value={collection}>{collection}</option>
                  ))}
                </select>
              </label>
              <label>
                Nombre affiché pour cette page
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={draft.catalogSelections[editingCollection]?.pageSize ?? draft.catalogPageSize}
                  onChange={(event) => change('catalogSelections', {
                    ...draft.catalogSelections,
                    [editingCollection]: {
                      ...draft.catalogSelections[editingCollection],
                      pageSize: Number(event.target.value),
                    },
                  })}
                />
              </label>
              <p className="muted">
                {draft.catalogSelections[editingCollection]?.productIds
                  ? 'Sélection personnalisée'
                  : 'Tous les produits de cette page sont affichés.'}
              </p>
              <SectionProducts
                products={editingCollection === 'Nations'
                  ? items.filter((item) => item.league === 'Sélections')
                  : editingCollection
                    ? items.filter((item) => item.collection === editingCollection)
                    : items}
                selected={draft.catalogSelections[editingCollection]?.productIds ?? []}
                onChange={(productIds) => change('catalogSelections', {
                  ...draft.catalogSelections,
                  [editingCollection]: { ...draft.catalogSelections[editingCollection], productIds },
                })}
              />
              {draft.catalogSelections[editingCollection]?.productIds && (
                <button type="button" className="button outline" onClick={() => change('catalogSelections', {
                  ...draft.catalogSelections,
                  [editingCollection]: { ...draft.catalogSelections[editingCollection], productIds: undefined },
                })}>Afficher tous les produits</button>
              )}
            </details>
            <label>
              Nombre de suggestions sur les fiches produit
              <input type="number" min="1" max="100" value={draft.relatedProductCount} onChange={(event) => change('relatedProductCount', Number(event.target.value))} />
            </label>
            <details className="cms-related">
              <summary>Choisir les suggestions des fiches produit</summary>
              <p className="muted">{draft.relatedProductIds ? 'Sélection personnalisée' : 'Suggestions automatiques selon le produit'}</p>
              <SectionProducts products={items} selected={draft.relatedProductIds ?? []} onChange={(ids) => change('relatedProductIds', ids)} />
              {draft.relatedProductIds && (
                <button type="button" className="button outline" onClick={() => change('relatedProductIds', undefined)}>
                  Utiliser les suggestions automatiques
                </button>
              )}
            </details>
            <div className="feature-list">
              {(
                Object.keys(featureLabels) as Array<keyof typeof featureLabels>
              ).map((key) => (
                <label key={key} className="check">
                  <input
                    type="checkbox"
                    checked={draft.features[key]}
                    onChange={(event) =>
                      change('features', {
                        ...draft.features,
                        [key]: event.target.checked,
                      })
                    }
                  />
                  {featureLabels[key]}
                </label>
              ))}
            </div>
          </article>
          <article className="panel stack cms-sections">
            <h2>Sections d’accueil</h2>
            <label>
              Ajouter une section
              <select value={sectionType} onChange={(event) => setSectionType(event.target.value as typeof sectionType)}>
                {defaultConfig.sections.map((section) => (
                  <option key={section.type} value={section.type}>{sectionLabels[section.type]}</option>
                ))}
              </select>
            </label>
            <button type="button" className="button outline" onClick={() => {
              const template = defaultConfig.sections.find((section) => section.type === sectionType);
              if (!template) return;
              change('sections', [...draft.sections, { ...template, id: crypto.randomUUID(), position: draft.sections.length }]);
            }}>Ajouter la section</button>
            {draft.sections.map((section, index) => (
              <div key={section.id} className="config-section stack">
                <div className="spread">
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={section.enabled}
                      onChange={(event) =>
                        change(
                          'sections',
                          draft.sections.map((item, i) =>
                            i === index
                              ? { ...item, enabled: event.target.checked }
                              : item,
                          ),
                        )
                      }
                    />
                    {sectionLabels[section.type]}
                  </label>
                  <div>
                    <button type="button" className="button outline" onClick={() => change('sections', draft.sections.filter((_, i) => i !== index).map((item, position) => ({ ...item, position })))}>
                      Supprimer
                    </button>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === 0}
                      aria-label={accessibleLabel(draft, 'sectionMoveUp') + ' ' + sectionLabels[section.type]}
                      onClick={() => move(index, -1)}
                    >
                      <ChevronUp />
                    </button>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === draft.sections.length - 1}
                      aria-label={accessibleLabel(draft, 'sectionMoveDown') + ' ' + sectionLabels[section.type]}
                      onClick={() => move(index, 1)}
                    >
                      <ChevronDown />
                    </button>
                  </div>
                </div>
                <label>
                  Titre
                  <textarea
                    rows={section.type === 'hero' ? 2 : 1}
                    value={section.title}
                    onChange={(event) =>
                      change(
                        'sections',
                        draft.sections.map((item, i) =>
                          i === index
                            ? { ...item, title: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Sous-titre
                  <input
                    value={section.subtitle}
                    onChange={(event) =>
                      change(
                        'sections',
                        draft.sections.map((item, i) =>
                          i === index
                            ? { ...item, subtitle: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  Libellé accessible de la section (lecteurs d’écran)
                  <input
                    value={section.ariaLabel ?? ''}
                    placeholder={sectionAriaLabel({ ...section, ariaLabel: undefined })}
                    onChange={(event) => change('sections', draft.sections.map((item, i) =>
                      i === index ? { ...item, ariaLabel: event.target.value || undefined } : item,
                    ))}
                  />
                </label>
                <label>
                  Présentation
                  <select
                    value={section.variant}
                    onChange={(event) =>
                      change(
                        'sections',
                        draft.sections.map((item, i) =>
                          i === index
                            ? {
                                ...item,
                                variant: event.target
                                  .value as typeof section.variant,
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="compact">Compacte</option>
                  </select>
                </label>
                <label>
                  Lien du bouton de la section
                  <input
                    value={section.href ?? ''}
                    placeholder={section.type === 'new' ? '/catalogue?tri=nouveau' : '/catalogue'}
                    onChange={(event) =>
                      change('sections', draft.sections.map((item, i) =>
                        i === index ? { ...item, href: event.target.value || undefined } : item,
                      ))
                    }
                  />
                </label>
                {section.type === 'hero' && featuredPickers}
                {(section.type === 'bestsellers' || section.type === 'new') && (
                  <SectionProducts
                    products={items}
                    selected={section.productIds ?? productSelections[section.type]}
                    onChange={(productIds) =>
                      change('sections', draft.sections.map((item, i) =>
                        i === index ? { ...item, productIds } : item,
                      ))
                    }
                  />
                )}
                <details>
                  <summary>Aperçu de cette section</summary>
                  <div style={theme(draft)} className="mini-preview">
                    <Home config={{ ...draft, sections: [{ ...section, enabled: true }] }} items={items} />
                  </div>
                </details>
              </div>
            ))}
          </article>
          <article className="panel stack cms-page-links">
            <h2>Liens des pages</h2>
            <p className="muted">Ajoute un bouton de redirection à la page choisie.</p>
            <label>
              Page
              <select value={editingPage} onChange={(event) => setEditingPage(event.target.value)}>
                {editablePages.map(([key, title, route]) => (
                  <option value={key} key={key}>{title} · {route}</option>
                ))}
              </select>
            </label>
            <label>
              Texte du bouton
              <input
                value={draft.pageLinks[editingPage]?.label ?? ''}
                placeholder="Ex. Découvrir les nouveautés"
                onChange={(event) => change('pageLinks', {
                  ...draft.pageLinks,
                  [editingPage]: { ...draft.pageLinks[editingPage], label: event.target.value, href: draft.pageLinks[editingPage]?.href ?? '' },
                })}
              />
            </label>
            <label>
              Destination
              <input
                value={draft.pageLinks[editingPage]?.href ?? ''}
                placeholder="/catalogue ou https://..."
                onChange={(event) => change('pageLinks', {
                  ...draft.pageLinks,
                  [editingPage]: { ...draft.pageLinks[editingPage], label: draft.pageLinks[editingPage]?.label ?? '', href: event.target.value },
                })}
              />
            </label>
            {draft.pageLinks[editingPage] && (
              <label>
                Libellé accessible du bouton
                <input
                  value={draft.pageLinks[editingPage].ariaLabel ?? ''}
                  placeholder={draft.pageLinks[editingPage].label || 'Identique au texte du bouton'}
                  onChange={(event) => change('pageLinks', {
                    ...draft.pageLinks,
                    [editingPage]: { ...draft.pageLinks[editingPage], ariaLabel: event.target.value || undefined },
                  })}
                />
              </label>
            )}
            {draft.pageLinks[editingPage] && (
              <button type="button" className="button outline" onClick={() => {
                const next = { ...draft.pageLinks };
                delete next[editingPage];
                change('pageLinks', next);
              }}>Supprimer le lien</button>
            )}
          </article>
          <article className="panel stack">
            <h2>Liens du menu principal</h2>
            <p className="muted">Ces liens apparaissent dans la navigation et le pied de page.</p>
            {draft.navigation.map((link, index) => (
              <div className="two-fields" key={index}>
                <label>
                  Libellé
                  <input value={link.label} onChange={(event) => change('navigation', draft.navigation.map((item, i) => i === index ? { ...item, label: event.target.value } : item))} />
                </label>
                <label>
                  Destination
                  <input value={link.href} onChange={(event) => change('navigation', draft.navigation.map((item, i) => i === index ? { ...item, href: event.target.value } : item))} />
                </label>
                <label>
                  Libellé accessible
                  <input value={link.ariaLabel ?? ''} placeholder={link.label} onChange={(event) => change('navigation', draft.navigation.map((item, i) => i === index ? { ...item, ariaLabel: event.target.value || undefined } : item))} />
                </label>
              </div>
            ))}
          </article>
          <article className="panel stack">
            <h2>Libellés d’accessibilité</h2>
            <p className="muted">Ces descriptions sont lues par les lecteurs d’écran. Laisse un champ vide pour utiliser le libellé proposé.</p>
            <details className="cms-accessibility">
              <summary>Modifier les libellés proposés</summary>
            <div className="two-fields">
              {Object.entries(accessibleLabels).map(([key, [title, fallback]]) => (
                <label key={key}>
                  {title}
                  <input
                    value={draft.accessibility[key] ?? fallback}
                    onChange={(event) => {
                      change('accessibility', { ...draft.accessibility, [key]: event.target.value });
                    }}
                    onBlur={(event) => {
                      if (event.target.value.trim()) return;
                      const next = { ...draft.accessibility };
                      delete next[key];
                      change('accessibility', next);
                    }}
                  />
                </label>
              ))}
            </div>
            </details>
          </article>
        </form>
        <StorePreview
          config={previewConfig}
          scheme={mode}
          onScheme={setMode}
          items={items}
          onIssues={setPreviewIssues}
          onMeasure={onMeasure}
          actions={dirty || customColors ? (
            <>
              {dirty && (
                <button type="button" className="button dark" aria-label="Enregistrer la configuration" onClick={() => form.current?.requestSubmit()}>
                  Enregistrer
                </button>
              )}
              <button type="button" className="button outline" aria-label="Réinitialiser la configuration" onClick={() => {
                save(defaultConfig);
                setEdits(() => ({}));
                setPreviewLayout(null);
                setMessage('Configuration réinitialisée.');
              }}>
                Réinitialiser
              </button>
            </>
          ) : undefined}
        />
      </div>
      {message && <p className="notice settings-feedback" role="status">{message}</p>}
    </>
  );
}
