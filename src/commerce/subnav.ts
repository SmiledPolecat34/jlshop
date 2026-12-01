import { euros, type Product } from './data';
import { nationRegions, productSelections } from './store-content';

export type SubNavRow = {
  label: string;
  detail: string;
  href: string;
  product: Product;
};

export type SubNavEntry = {
  label: string;
  href: string;
  active: boolean;
  rows: SubNavRow[];
};

export type SubNav = { label: string; entries: SubNavEntry[] };

export type SubNavContext = {
  path: string;
  collection: string;
  league: string;
  team: string;
  region: string;
  sort: string;
};

type Link = { label: string; href: string };

const unique = <T>(values: T[]) => [...new Set(values)];
const catalogue = (params: Record<string, string>) =>
  '/catalogue?' + new URLSearchParams(params).toString();
const isNation = (item: Product) => item.league === 'Sélections';

function teamRows(items: Product[]): SubNavRow[] {
  return unique(items.map((item) => item.team)).map((team) => {
    const kits = items.filter((item) => item.team === team);
    return {
      label: team,
      detail: kits.length + (kits.length > 1 ? ' maillots' : ' maillot'),
      href: catalogue({ team }),
      product: kits.find((kit) => kit.image) ?? kits[0],
    };
  });
}

function productRows(items: Product[]): SubNavRow[] {
  return items.map((item) => ({
    label: item.name,
    detail: euros(item.price),
    href: '/produit/' + item.id,
    product: item,
  }));
}

function leagueEntries(
  items: Product[],
  links: Link[],
  context: SubNavContext,
): SubNavEntry[] {
  return links.map(({ label, href }) => ({
    label,
    href,
    active: context.path === 'catalogue' && context.league === label,
    rows: teamRows(items.filter((item) => item.league === label)),
  }));
}

/**
 * La sous-barre suit la navigation principale : championnats par défaut ou
 * pour « Clubs », régions pour « Nations », équipes pour les autres
 * collections.
 */
export function buildSubNav(
  items: Product[],
  defaults: Link[],
  context: SubNavContext,
): SubNav {
  const { path, collection, team, region, sort } = context;
  const fallback = {
    label: 'Championnats',
    entries: leagueEntries(items, defaults, context),
  };
  if (path !== 'catalogue') return fallback;

  if (collection === 'Clubs') {
    const clubs = items.filter((item) => item.collection === 'Clubs');
    const known = defaults.map((entry) => entry.label);
    const leagues = unique(clubs.map((item) => item.league)).sort(
      (a, b) =>
        (known.indexOf(a) + 1 || 99) - (known.indexOf(b) + 1 || 99),
    );
    return {
      label: 'Championnats',
      entries: leagues.map((league) => ({
        label: league,
        href: catalogue({ collection, league }),
        active: context.league === league,
        rows: teamRows(clubs.filter((item) => item.league === league)),
      })),
    };
  }

  if (collection === 'Nations' || context.league === 'Sélections') {
    const nations = items.filter(isNation);
    return {
      label: 'Régions',
      entries: Object.entries(nationRegions)
        .map(([name, teams]) => ({
          label: name,
          href: catalogue({ collection: 'Nations', region: name }),
          active: region === name,
          rows: teamRows(nations.filter((item) => teams.includes(item.team))),
        }))
        .filter((entry) => entry.rows.length),
    };
  }

  if (collection) {
    const own = items.filter((item) => item.collection === collection);
    return {
      label: 'Équipes',
      entries: unique(own.map((item) => item.team)).map((name) => ({
        label: name,
        href: catalogue({ collection, team: name }),
        active: team === name,
        rows: productRows(own.filter((item) => item.team === name)),
      })),
    };
  }

  if (sort === 'nouveau') {
    return {
      label: 'Collections',
      entries: unique(items.map((item) => item.collection)).map((name) => ({
        label: name,
        href: catalogue({ collection: name }),
        active: false,
        rows: teamRows(items.filter((item) => item.collection === name)),
      })),
    };
  }

  return fallback;
}

export type MegaMenu = {
  label: string;
  allLabel: string;
  allHref: string;
  groups: SubNavEntry[];
};

const blank: SubNavContext = {
  path: 'catalogue',
  collection: '',
  league: '',
  team: '',
  region: '',
  sort: '',
};

/** Type de méga-menu associé à un lien de la navigation principale. */
export function megaKind(href: string) {
  const params = new URL(href, 'https://store.invalid').searchParams;
  if (params.get('collection') === 'Clubs') return 'Clubs';
  if (params.get('collection') === 'Nations') return 'Nations';
  if (params.get('tri') === 'nouveau') return 'Nouveautés';
  return '';
}

export function buildMegaMenu(kind: string, items: Product[]): MegaMenu | null {
  let menu: MegaMenu | null = null;
  if (kind === 'Clubs' || kind === 'Nations') {
    menu = {
      label: kind,
      allLabel: kind === 'Clubs' ? 'Tous les clubs' : 'Toutes les nations',
      allHref: catalogue({ collection: kind }),
      groups: buildSubNav(items, [], { ...blank, collection: kind }).entries,
    };
  }
  if (kind === 'Nouveautés') {
    const fresh = productSelections.new.flatMap((id) =>
      items.filter((item) => item.id === id),
    );
    menu = {
      label: kind,
      allLabel: 'Toutes les nouveautés',
      allHref: catalogue({ tri: 'nouveau' }),
      groups: unique(fresh.map((item) => item.collection)).map(
        (collection) => ({
          label: collection,
          href: catalogue({ collection, tri: 'nouveau' }),
          active: false,
          rows: productRows(
            fresh.filter((item) => item.collection === collection),
          ),
        }),
      ),
    };
  }
  return menu && menu.groups.length ? menu : null;
}
