import type { Product } from './data';
import { jlshopPages, jlshopProducts } from './jlshop-catalog';
import { nationRegions } from './store-content';
import wixCatalog from './wix-catalog.json';

type WixProduct = {
  slug: string;
  name: string;
  price: number;
  previousPrice?: number;
  images: string[];
  sourceUrl: string;
  categories: string[];
  sizes?: string[];
};

const pathname = (url: string) => decodeURI(new URL(url).pathname);
const normalized = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const previousIds = new Map(
  Object.entries(jlshopPages).map(([id, url]) => [pathname(url), id]),
);
const previousProducts = new Map(
  jlshopProducts.map((product) => [product.id, product]),
);
const oldIds = new Set([
  'psg-domicile',
  'psg-jordan',
  'france-domicile',
  'brazil-domicile',
  'madrid-domicile',
  'bresil-retro',
  'argentine-domicile',
  'paris-enfant',
  'portugal-enfant',
  'france-entrainement',
  'manchester-retro',
  'bayern-domicile',
  'haiti-revolution',
  'paris-survetement',
]);

const aliases: Record<string, string[]> = {
  'Paris Saint-Germain': ['psg', 'paris sg'],
  'FC Barcelone': ['barcelone', 'barcelona', 'barcelome', 'barca'],
  'Bayern Munich': ['bayern'],
  Monaco: ['monsco'],
  Tottenham: ['tottenahm'],
  'Côte d’Ivoire': ['cote ivoire'],
  'RD Congo': ['rdc', 'congo'],
  'États-Unis': ['usa'],
  'Pays-Bas': ['hollande'],
  'Corée du Sud': ['coree'],
  'Cap-Vert': ['cap vert'],
};

const categoriesToLeagues = [
  ['premierleague', 'Premier League'],
  ['maillots-liga', 'La Liga'],
  ['serie-a', 'Serie A'],
  ['bundesliga', 'Bundesliga'],
  ['ligue1', 'Ligue 1'],
] as const;

const knownTeams = new Map(
  jlshopProducts.map(({ team, league }) => [team, league]),
);
for (const team of Object.values(nationRegions).flat())
  knownTeams.set(team, 'Sélections');
for (const [team, league] of [
  ['Paris Saint-Germain', 'Ligue 1'],
  ['Bayern Munich', 'Bundesliga'],
  ['Eintracht Francfort', 'Bundesliga'],
  ['Athletic Bilbao', 'La Liga'],
  ['PSV Eindhoven', 'Autres championnats'],
  ['Al-Ahli', 'Autres championnats'],
])
  knownTeams.set(team, league);

const teamMatchers = [...knownTeams]
  .flatMap(([team, league]) =>
    [normalized(team), ...(aliases[team] ?? [])].map((alias) => ({
      team,
      league,
      alias,
    })),
  )
  .filter(
    ({ alias }) =>
      alias && !['autres clubs', 'autres selections'].includes(alias),
  )
  .sort((a, b) => b.alias.length - a.alias.length);

function classify(row: WixProduct, previous?: Product) {
  const name = normalized(row.name);
  const categories = row.categories.join(' ');
  const known = teamMatchers.find(({ alias }) =>
    (' ' + name + ' ').includes(' ' + alias + ' '),
  );
  const collector =
    /haiti-collector/.test(categories) ||
    /collector.*(haiti|revolution|kremas|toup pou yo)/.test(name);
  const national =
    /coupe-du-monde|coupe-d-afrique|uefa-euro|copa-america|retro-equipes-nationales/.test(
      categories,
    );
  const children =
    /\b(enfants?|bebes?|junior)\b/.test(name) ||
    /tenues-enfants|kit-bebes/.test(categories);
  const track =
    /\b(survetement|veste)\b/.test(name) ||
    categories.includes('survetement-de-football');
  const training =
    /\b(training|entrainement|avant match)\b/.test(name) ||
    categories.includes('ensemble-training');
  const retro = /\bretro\b/.test(name) || categories.includes('maillots-retro');
  const previousTeam =
    previous && !['Autres clubs', 'Autres sélections'].includes(previous.team)
      ? previous
      : undefined;
  const league =
    collector || national || known?.league === 'Sélections'
      ? 'Sélections'
      : (previousTeam?.league ??
        known?.league ??
        categoriesToLeagues.find(([fragment]) =>
          categories.includes(fragment),
        )?.[1] ??
        'Autres championnats');
  return {
    team: collector
      ? 'Haïti'
      : (previousTeam?.team ??
        known?.team ??
        (league === 'Sélections' ? 'Autres sélections' : 'Autres clubs')),
    league,
    category: children
      ? 'Kits enfant'
      : track
        ? 'Survêtements'
        : training
          ? 'Entraînement'
          : 'Maillots',
    collection: collector
      ? 'Haïti Collector'
      : children
        ? 'Enfants'
        : retro
          ? 'Rétro'
          : league === 'Sélections'
            ? 'Nations'
            : 'Clubs',
    supplier:
      children || track || training
        ? 'club'
        : league === 'Sélections' || retro
          ? 'surface'
          : 'atlas',
  };
}

const all = (wixCatalog as WixProduct[]).map((row): Product => {
  const previousId = previousIds.get(pathname(row.sourceUrl));
  const previous = previousId ? previousProducts.get(previousId) : undefined;
  const id =
    previousId === 'real-madrid-domicile-26-27'
      ? 'madrid-domicile'
      : (previousId ?? row.slug);
  const sizes = [...new Set(row.sizes?.filter(Boolean))];
  return {
    id,
    name: row.name,
    price: row.price,
    previousPrice: row.previousPrice,
    sourceUrl: row.sourceUrl,
    image: row.images[0],
    gallery: row.images,
    colors: previous?.colors ?? ['#142149', '#cc2038'],
    sizes: sizes.length ? sizes : ['Taille unique'],
    ...classify(row, previous),
  };
});

export const importedWixProducts = all.filter(({ id }) => !oldIds.has(id));
export const existingWixProducts = new Map(
  all
    .filter(({ id }) => oldIds.has(id))
    .map((product) => [product.id, product]),
);
