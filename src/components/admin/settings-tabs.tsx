'use client';

/** Les quatre onglets de la configuration ; l'onglet ouvert reste dans l'adresse. */
import { useSyncExternalStore } from 'react';
import { Blocks, LayoutPanelTop, Palette, Store } from 'lucide-react';

const tabs = [
  ['dispositions', 'Dispositions', LayoutPanelTop],
  ['presets', 'Presets', Palette],
  ['identite', 'Identité', Store],
  ['fonctionnalites', 'Fonctionnalités', Blocks],
] as const;

export type SettingsTab = (typeof tabs)[number][0];

const event = 'jlshop:onglet';
const subscribe = (notify: () => void) => {
  window.addEventListener(event, notify);
  window.addEventListener('popstate', notify);
  return () => {
    window.removeEventListener(event, notify);
    window.removeEventListener('popstate', notify);
  };
};
const read = (): SettingsTab => {
  const asked = new URLSearchParams(location.search).get('onglet');
  return tabs.find(([key]) => key === asked)?.[0] ?? 'dispositions';
};

export function useSettingsTab() {
  const tab = useSyncExternalStore(subscribe, read, (): SettingsTab => 'dispositions');
  const setTab = (next: SettingsTab) => {
    const url = new URL(location.href);
    url.searchParams.set('onglet', next);
    history.replaceState(history.state, '', url);
    window.dispatchEvent(new Event(event));
  };
  return [tab, setTab] as const;
}

/** Onglet qui contient un champ. */
export const tabOf = (element: HTMLElement) =>
  element.closest<HTMLElement>('[data-tab]')?.dataset.tab as SettingsTab | undefined;

export function SettingsTabs({
  tab,
  onChange,
}: {
  tab: SettingsTab;
  onChange: (tab: SettingsTab) => void;
}) {
  return (
    <div className="settings-tabs" role="group" aria-label="Rubriques de la configuration">
      {tabs.map(([key, label, Icon]) => (
        <button key={key} type="button" aria-pressed={tab === key} onClick={() => onChange(key)}>
          <Icon size={17} aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
