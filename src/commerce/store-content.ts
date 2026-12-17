export const collectionCards = [
  {
    title: 'Clubs',
    detail: 'Les couleurs du club',
    style: 'clubs',
    productId: 'psg-domicile',
  },
  {
    title: 'Nations',
    detail: 'Les sélections nationales',
    style: 'nations',
    productId: 'brazil-domicile',
  },
  {
    title: 'Rétro',
    detail: 'Les maillots cultes',
    style: 'retro',
    productId: 'bresil-retro',
  },
  {
    title: 'Enfants',
    detail: 'Pour les plus jeunes',
    style: 'kids',
    productId: 'paris-enfant',
  },
];

const nationFlagsByRegion = {
  Europe: {
    France: 'fr',
    Portugal: 'pt',
    Espagne: 'es',
    Allemagne: 'de',
    Angleterre: 'gb-eng',
    Belgique: 'be',
    Suisse: 'ch',
    'Norvège': 'no',
    Croatie: 'hr',
    'Pays-Bas': 'nl',
    Italie: 'it',
    'Écosse': 'gb-sct',
    'Suède': 'se',
    Danemark: 'dk',
    'Grèce': 'gr',
    Turquie: 'tr',
    Ukraine: 'ua',
    Autriche: 'at',
    Pologne: 'pl',
    Hongrie: 'hu',
    'Pays de Galles': 'gb-wls',
    Irlande: 'ie',
    Serbie: 'rs',
    'Tchéquie': 'cz',
  },
  Afrique: {
    'Algérie': 'dz',
    Maroc: 'ma',
    'Sénégal': 'sn',
    'Côte d’Ivoire': 'ci',
    Cameroun: 'cm',
    'RD Congo': 'cd',
    'Cap-Vert': 'cv',
    'Afrique du Sud': 'za',
    Nigeria: 'ng',
    'Égypte': 'eg',
    Ghana: 'gh',
    Tunisie: 'tn',
    Mali: 'ml',
    'Burkina Faso': 'bf',
    'Guinée': 'gn',
  },
  Amériques: {
    Argentine: 'ar',
    'Brésil': 'br',
    'Haïti': 'ht',
    Mexique: 'mx',
    'États-Unis': 'us',
    Colombie: 'co',
    Uruguay: 'uy',
    'Jamaïque': 'jm',
    'Curaçao': 'cw',
    'Costa Rica': 'cr',
    Chili: 'cl',
    'Pérou': 'pe',
    'Équateur': 'ec',
    Canada: 'ca',
    Panama: 'pa',
    Paraguay: 'py',
    Bolivie: 'bo',
    Venezuela: 've',
  },
  Asie: {
    Japon: 'jp',
    'Corée du Sud': 'kr',
    'Arabie saoudite': 'sa',
    Iran: 'ir',
    Qatar: 'qa',
    Irak: 'iq',
    'Ouzbékistan': 'uz',
    Australie: 'au',
  },
};

export const nationRegions: Record<string, string[]> = Object.fromEntries(
  Object.entries(nationFlagsByRegion).map(([region, flags]) => [region, Object.keys(flags)]),
);

export const nationFlags = new Map(
  Object.values(nationFlagsByRegion).flatMap((flags) => Object.entries(flags)),
);

export const sizeChart = [
  { size: 'S', height: '160-170 cm', chest: 100, fitted: 94 },
  { size: 'M', height: '165-175 cm', chest: 104, fitted: 98 },
  { size: 'L', height: '170-180 cm', chest: 108, fitted: 102 },
  { size: 'XL', height: '175-185 cm', chest: 112, fitted: 106 },
  { size: '2XL', height: '180-190 cm', chest: 116, fitted: 110 },
  { size: '3XL', height: '185-195 cm', chest: 120, fitted: 114 },
  { size: '4XL', height: '190-200 cm', chest: 124, fitted: 120 },
];

export const kidsSizeChart = [
  { size: '6 ans', height: '116 cm' },
  { size: '8 ans', height: '128 cm' },
  { size: '10 ans', height: '140 cm' },
  { size: '12 ans', height: '152 cm' },
  { size: '14 ans', height: '164 cm' },
];

export const defaultLeagues = [
  'Ligue 1',
  'Premier League',
  'La Liga',
  'Bundesliga',
  'Serie A',
  'Sélections',
].map((league) => ({
  label: league,
  href: '/catalogue?league=' + encodeURIComponent(league),
}));

export const defaultEditorial = {
  kicker: 'Collection football',
  backdrop: 'PARIS',
  mainProduct: 'psg-domicile',
  secondProduct: 'psg-jordan',
};

export const productSelections = {
  bestsellers: [
    'psg-domicile',
    'psg-jordan',
    'brazil-domicile',
    'madrid-domicile',
  ],
  new: [
    'psg-jordan',
    'portugal-enfant',
    'haiti-revolution',
    'manchester-retro',
  ],
};

/** Question de la FAQ liée à l'offre « flocage offert » (masquée si l'offre est coupée). */
export const flockFaq = 'Flocage offert';

export const faqs = [
  [
    'Délais de livraison',
    'La livraison est simulée dans cette maquette. Le suivi d’une commande de démonstration s’ouvre depuis la page Suivi de commande, avec le numéro affiché à la confirmation.',
  ],
  [
    'Guide des tailles',
    'Chaque fiche produit propose un guide avec un tour de poitrine indicatif, du S au 4XL pour les adultes. En cas de doute entre deux tailles, prends la plus grande.',
  ],
  [
    'Entretien des maillots',
    'Lave le maillot à l’envers à 30 °C maximum, laisse-le sécher à l’air libre et ne repasse jamais directement sur un flocage.',
  ],
  [
    'Version supporter ou joueur ?',
    'Sur les maillots, tu choisis ta version. Supporter : coupe plus ample et écussons brodés. Joueur : coupe plus ajustée, tissu plus léger et respirant, écussons thermocollés. Si tu hésites entre deux tailles, prends la plus grande.',
  ],
  [
    'Qualité des produits',
    'Les photos du catalogue sont des visuels de démonstration. Une mention « Photo d’illustration » signale ceux qui peuvent différer du modèle indiqué.',
  ],
  [
    flockFaq,
    'Le flocage (nom, numéro, texte sous le numéro) est offert dès 3 maillots dans le même panier. En dessous, le nom et le numéro sont à 2,50 € chacun.',
  ],
  [
    'Retours et échanges',
    'Les retours et échanges sont simulés pour la maquette. Les éventuels frais sont indiqués dans le panier. Le flocage nom ou numéro est une option personnalisée ajoutée à la commande.',
  ],
];

export const reviews: Array<[string, string, string, number]> = [
  ['Camille', 'Le guide m’a aidé à choisir ma taille, le maillot tombe parfaitement.', 'Taille M · PSG Domicile', 5],
  ['Alex', 'Le flocage rend très bien sur le maillot, l’aperçu en direct ne ment pas.', 'Flocage nom + numéro', 5],
  ['Lou', 'J’ai trouvé facilement le modèle que je cherchais, la recherche est rapide.', 'Maillot Retro', 5],
  ['Maxime', 'Choix de livraison clair, je savais exactement ce que je payais.', 'Livraison relais', 5],
  ['Inès', 'Le site est agréable sur mobile, tout se fait en quelques clics.', 'Commande mobile', 5],
  ['Hugo', 'Beaucoup de clubs et de sélections, on trouve vraiment son bonheur.', 'Maillot Nation', 5],
];
