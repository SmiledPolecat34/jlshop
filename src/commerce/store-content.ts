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

export const nationRegions: Record<string, string[]> = {
  Europe: [
    'France',
    'Portugal',
    'Espagne',
    'Allemagne',
    'Angleterre',
    'Belgique',
    'Suisse',
    'Norvège',
    'Croatie',
    'Pays-Bas',
    'Italie',
    'Écosse',
    'Suède',
    'Danemark',
    'Grèce',
    'Turquie',
    'Ukraine',
    'Autriche',
    'Pologne',
    'Hongrie',
    'Pays de Galles',
    'Irlande',
    'Serbie',
    'Tchéquie',
  ],
  Afrique: [
    'Algérie',
    'Maroc',
    'Sénégal',
    'Côte d’Ivoire',
    'Cameroun',
    'RD Congo',
    'Cap-Vert',
    'Afrique du Sud',
    'Nigeria',
    'Égypte',
    'Ghana',
    'Tunisie',
    'Mali',
    'Burkina Faso',
    'Guinée',
  ],
  Amériques: [
    'Argentine',
    'Brésil',
    'Haïti',
    'Mexique',
    'États-Unis',
    'Colombie',
    'Uruguay',
    'Jamaïque',
    'Curaçao',
    'Costa Rica',
    'Chili',
    'Pérou',
    'Équateur',
    'Canada',
    'Panama',
    'Paraguay',
    'Bolivie',
    'Venezuela',
  ],
  Asie: [
    'Japon',
    'Corée du Sud',
    'Arabie saoudite',
    'Iran',
    'Qatar',
    'Irak',
    'Ouzbékistan',
    'Australie',
  ],
};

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
    'Qualité des produits',
    'Les photos du catalogue sont des visuels de démonstration. Une mention « Photo d’illustration » signale ceux qui peuvent différer du modèle indiqué.',
  ],
  [
    'Retours et échanges',
    'Les retours et échanges sont simulés pour la maquette. Les éventuels frais sont indiqués dans le panier. Le flocage nom ou numéro est une option personnalisée ajoutée à la commande.',
  ],
];

export const reviews = [
  ['Camille', 'Le guide m’a aidé à choisir ma taille.'],
  ['Alex', 'Le flocage rend très bien sur le maillot.'],
  ['Lou', 'J’ai trouvé facilement le modèle que je cherchais.'],
];
