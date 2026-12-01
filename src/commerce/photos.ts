import { products } from './data';
import { jlshopPages } from './jlshop-catalog';
import { normalizeSearch } from './catalog-query';
import catalogCredits from '../../public/images/catalog/credits.json';

type CatalogCredit = {
  id: string;
  productId?: string;
  image: string;
  original: string;
  title: string;
  credit: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  notes?: string;
};

export type CatalogPhoto = CatalogCredit & {
  productId: string;
  team: string;
  illustrative: boolean;
};

const productsById = new Map(products.map((product) => [product.id, product]));

const userPhotos: CatalogPhoto[] = [
  {
    id: 'domicile',
    title: 'PSG domicile, deux étoiles',
    image: '/images/catalog/psg-domicile-jlshop.webp',
    original: '/images/psg-domicile.jpeg',
    credit: 'Photo transmise par JLSHOP',
    license: '',
    licenseUrl: '',
    sourceUrl: '',
    productId: 'psg-domicile',
    team: 'Paris Saint-Germain',
    illustrative: false,
  },
  {
    id: 'jordan',
    title: 'PSG Édition Jordan',
    image: '/images/catalog/psg-jordan-jlshop.webp',
    original: '/images/psg-jordan.jpeg',
    credit: 'Photo transmise par JLSHOP',
    license: '',
    licenseUrl: '',
    sourceUrl: '',
    productId: 'psg-jordan',
    team: 'Paris Saint-Germain',
    illustrative: false,
  },
];

const sheetProducts = [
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
];

const suppliedSheet = sheetProducts.flatMap((id): CatalogPhoto[] => {
  const product = productsById.get(id);
  if (!product) return [];
  const image = '/images/collection-fournie/' + id + '.webp';
  return [
    {
      id: 'planche-' + id,
      title: product.name + ' · planche JLSHOP',
      image,
      original: image,
      credit: 'Planche fournie par JLSHOP, recadrée sur fond blanc',
      license: '',
      licenseUrl: '',
      sourceUrl: '',
      productId: id,
      team: product.team,
      illustrative: true,
    },
  ];
});

/** Photos de la boutique JLSHOP, reprises pour la maquette avec l'accord du propriétaire. */
const jlshopSite = Object.entries(jlshopPages).flatMap(
  ([id, page]): CatalogPhoto[] => {
    const product = productsById.get(id);
    const image = product?.gallery?.[0];
    if (!product || !image) return [];
    return [
      {
        id: 'jlshop-' + id,
        title: product.name + ' · photo JLSHOP',
        image,
        original: image,
        credit:
          'Photo de la boutique JLSHOP, reprise avec l’accord du propriétaire pour la maquette',
        license: '',
        licenseUrl: '',
        sourceUrl: page,
        productId: id,
        team: product.team,
        illustrative: false,
      },
    ];
  },
);

export const catalogPhotos: CatalogPhoto[] = [
  ...jlshopSite,
  ...userPhotos,
  ...suppliedSheet,
  ...(catalogCredits as CatalogCredit[]).map((photo) => {
    const productId = photo.productId ?? photo.id;
    return {
      ...photo,
      productId,
      team: productsById.get(productId)?.team ?? '',
      illustrative: true,
    };
  }),
];

export function searchPhotos(query: string, team: string) {
  const search = normalizeSearch(query)
    .replace(/\bpsg\b/g, 'paris saint germain')
    .replace(/[’'-]/g, ' ');
  const tokens = search
    .split(/[^\p{L}\d]+/u)
    .filter(
      (word) =>
        word.length >= 3 &&
        !['maillot', 'edition', 'etoiles'].includes(word) &&
        !/^\d+$/.test(word),
    );
  const requestedTeam =
    team ||
    catalogPhotos.find(
      (photo) =>
        photo.team &&
        (' ' + search + ' ').includes(
          ' ' + normalizeSearch(photo.team).replace(/[’'-]/g, ' ') + ' ',
        ),
    )?.team;
  const candidates = catalogPhotos.filter(
    (photo) => !requestedTeam || photo.team === requestedTeam,
  );
  if (!tokens.length) return candidates;
  return candidates
    .map((photo) => {
      const product = productsById.get(photo.productId);
      const text = normalizeSearch(
        [photo.title, photo.team, product?.name, product?.league].join(' '),
      ).replace(/-/g, ' ');
      const score = tokens.filter((token) => text.includes(token)).length;
      return { photo, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ photo }) => photo);
}
