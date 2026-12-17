import type { StoreConfig } from './config';
import type { Product } from './data';
import { defaultDeliveryOption, deliveryOptions, freeDeliveryFrom } from './delivery-options';
import { underNumberFee } from './flocking';
import { faqs, flockFaq } from './store-content';

/**
 * Assistant de la boutique. Il répond à partir du contenu réel du site
 * (livraison, flocage, tailles, FAQ, catalogue, pages légales…) par recherche
 * de mots-clés : aucune IA externe n'est appelée et rien ne quitte le
 * navigateur. Quand il n'est pas sûr, il le dit et propose le chat avec la
 * boutique.
 */

export type AssistantLink = { label: string; href: string };

export type AssistantAnswer = {
  text: string;
  links: AssistantLink[];
  /** Faux quand aucune réponse fiable n'a été trouvée. */
  confident: boolean;
};

type Entry = {
  id: string;
  /** Radicaux de mots (sans accent) qui déclenchent cette réponse. */
  keywords: string[];
  text: string;
  links: AssistantLink[];
};

const stopwords = new Set([
  'le', 'la', 'les', 'un', 'une', 'des', 'du', 'de', 'et', 'ou', 'en', 'au',
  'aux', 'je', 'tu', 'il', 'on', 'nous', 'vous', 'ce', 'ca', 'cette', 'ces',
  'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'son', 'sa', 'ses', 'est', 'sont',
  'pour', 'par', 'sur', 'dans', 'que', 'qui', 'quoi', 'quel', 'quelle',
  'quels', 'quelles', 'comment', 'avec', 'sans', 'pas', 'plus', 'peut',
  'peux', 'puis', 'veux', 'voudrais', 'avez', 'avoir', 'faire', 'fait',
  'y', 'a', 'ai', 'me', 'te', 'se', 'si', 'ne', 'n', 'd', 'l', 'j', 'c', 's',
  'm', 't', 'qu', 'bonjour', 'salut', 'merci', 'svp', 'stp', 'maillot', 'maillots', 'produit', 'produits',
]);

export function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokens(text: string) {
  return normalize(text)
    .split(' ')
    .filter((word) => word.length > 1 && !stopwords.has(word));
}

const euros = (value: number) =>
  value.toLocaleString('fr-FR', { minimumFractionDigits: 2 }) + ' €';

function knowledge(config: StoreConfig): Entry[] {
  const faq = (title: string) =>
    faqs.find(([question]) => question === title)?.[1] ?? '';
  const shipping = deliveryOptions
    .map(
      (option) =>
        `${option.carrier} (${option.label.toLowerCase()}) : ${option.days}, ${euros(option.price)}`,
    )
    .join(' · ');
  const standard = deliveryOptions.find(
    (option) => option.id === defaultDeliveryOption,
  );
  const entries: Entry[] = [
    {
      id: 'livraison',
      keywords: ['livr*', 'delai', 'expedi*', 'transporteur', 'colissimo', 'chronopost', 'mondial', 'gofo', 'relais', 'frais'],
      text:
        `Quatre modes de livraison de démonstration : ${shipping}.` +
        (config.features.promotions && standard
          ? ` La livraison ${standard.carrier} est offerte dès ${freeDeliveryFrom} € d’achat.`
          : '') +
        ' Tu choisis le mode au moment de la commande.',
      links: [
        { label: 'Livraison et retours', href: '/livraison-retours' },
        { label: 'Passer commande', href: '/commande' },
      ],
    },
    {
      id: 'suivi',
      keywords: ['suivi', 'suivre', 'colis', 'ou', 'numero', 'statut', 'avancement'],
      text: 'Pour suivre une commande, ouvre la page « Suivi de commande » et saisis le numéro affiché à la confirmation. Si tu es connecté, tes commandes sont aussi dans ton compte.',
      links: [
        { label: 'Suivi de commande', href: '/suivi' },
        { label: 'Mes commandes', href: '/compte/commandes' },
      ],
    },
    {
      id: 'flocage',
      keywords: ['flocage', 'floquer', 'personnalis*', 'prenom', 'nom', 'numero', 'impression', 'dos', 'lettre'],
      text: `Sur les fiches produit, tu peux ajouter un flocage : le nom (${euros(2.5)}), le numéro (${euros(2.5)}) et un texte sous le numéro (${euros(underNumberFee)}). Ce sont des options séparées, avec un aperçu en direct sur la photo du dos du maillot. Trois tailles de texte : petit, standard et grand.${config.features.flockOffer ? ' Le flocage est offert dès 3 maillots dans le panier.' : ''}`,
      links: [{ label: 'Voir les maillots', href: '/catalogue' }],
    },
    {
      id: 'tailles',
      keywords: ['taille', 'tailles', 'size', 'mesure', 'carrure', 'guide', 'xl', 'grand', 'petit', 'conseil', 'enfant'],
      text: `${faq('Guide des tailles')} Le guide propose aussi un conseil selon ta taille, ton poids et la coupe que tu préfères.`,
      links: [{ label: 'Guide des tailles', href: '/guide-des-tailles' }],
    },
    {
      id: 'retours',
      keywords: ['retour', 'retourner', 'echange', 'echanger', 'rembours*', 'annul*'],
      text: faq('Retours et échanges'),
      links: [{ label: 'Livraison et retours', href: '/livraison-retours' }],
    },
    {
      id: 'entretien',
      keywords: ['entretien', 'laver', 'lavage', 'machine', 'repasser', 'secher', 'nettoy*'],
      text: faq('Entretien des maillots'),
      links: [],
    },
    {
      id: 'qualite',
      keywords: ['qualite', 'photo', 'illustration', 'authentique', 'officiel', 'copie', 'matiere'],
      text: faq('Qualité des produits'),
      links: [{ label: 'Crédits photos', href: '/credits-photos' }],
    },
    {
      id: 'paiement',
      keywords: ['paiement', 'payer', 'carte', 'paypal', 'cb', 'prix', 'cout', 'argent'],
      text: 'La boutique est une maquette : la commande est fictive et aucun paiement n’est demandé ni débité. Les prix affichés sont ceux de la démonstration.',
      links: [{ label: 'Commande de démonstration', href: '/commande' }],
    },
    {
      id: 'promo',
      keywords: ['promo', 'promotion', 'reduction', 'code', 'offre', 'offerte', 'solde', 'remise', 'gratuit'],
      text: `${config.promotion}. Les prix barrés sur les fiches produit indiquent le prix avant remise.`,
      links: [{ label: 'Voir les offres', href: '/catalogue?tri=nouveau' }],
    },
    {
      id: 'compte',
      keywords: ['compte', 'connexion', 'connecter', 'inscrire', 'inscription', 'google', 'apple', 'mot', 'passe', 'adresse', 'profil'],
      text: 'Tu peux créer un compte ou te connecter avec Google, Apple ou ton e-mail (connexion simulée). Ton compte garde tes coordonnées, ton adresse de livraison et tes commandes.',
      links: [
        { label: 'Mon compte', href: '/compte' },
        { label: 'Mes adresses', href: '/compte/adresses' },
      ],
    },
    {
      id: 'favoris',
      keywords: ['favori', 'favoris', 'coeur', 'liste', 'envie', 'sauvegarder'],
      text: 'Clique sur le cœur d’un maillot pour l’ajouter à tes favoris. Tu les retrouves à tout moment dans la page Favoris.',
      links: [{ label: 'Mes favoris', href: '/favoris' }],
    },
    {
      id: 'contact',
      keywords: ['contact', 'contacter', 'joindre', 'telephone', 'mail', 'email', 'service', 'client', 'conseiller', 'humain', 'parler'],
      text: 'Tu peux écrire à la boutique depuis le chat : un conseiller te répond depuis l’administration.',
      links: [
        { label: 'Chat avec la boutique', href: '/chat' },
        { label: 'Contactez-nous', href: '/contact' },
      ],
    },
    {
      id: 'legal',
      keywords: ['legal', 'legales', 'mention', 'cgv', 'conditions', 'rgpd', 'donnees', 'personnelles', 'cookie', 'cookies', 'confidentialite', 'vie', 'privee'],
      text: 'Les pages légales (mentions légales, conditions de vente, données personnelles, cookies) sont accessibles en bas de page. Ce sont des modèles à compléter avant toute mise en ligne.',
      links: [
        { label: 'Mentions légales', href: '/mentions-legales' },
        { label: 'Conditions de vente', href: '/cgv' },
        { label: 'Données personnelles', href: '/rgpd' },
        { label: 'Cookies', href: '/cookies' },
      ],
    },
    {
      id: 'collections',
      keywords: ['collection', 'collections', 'club', 'clubs', 'nation', 'nations', 'selection', 'selections', 'retro', 'enfant', 'enfants', 'haiti', 'ligue', 'liga', 'premier', 'bundesliga', 'serie', 'championnat', 'categorie'],
      text: 'Le catalogue est classé en Clubs, Nations, Rétro, Enfants et Haïti Collector, avec des filtres par championnat, équipe, catégorie, taille et prix.',
      links: [
        { label: 'Clubs', href: '/catalogue?collection=Clubs' },
        { label: 'Nations', href: '/catalogue?collection=Nations' },
        { label: 'Rétro', href: '/catalogue?collection=R%C3%A9tro' },
        { label: 'Enfants', href: '/catalogue?collection=Enfants' },
      ],
    },
    {
      id: 'recherche',
      keywords: ['recherche', 'rechercher', 'trouver', 'cherche', 'chercher', 'filtre', 'filtrer'],
      text: 'Utilise la loupe en haut de page pour chercher un maillot, ou les filtres du catalogue (collection, championnat, équipe, catégorie, taille, prix).',
      links: [{ label: 'Voir tout le catalogue', href: '/catalogue' }],
    },
  ];
  // Les questions de la FAQ de l'accueil complètent la base.
  for (const [question, answer] of faqs)
    if (config.features.flockOffer || question !== flockFaq)
    entries.push({
      id: 'faq-' + normalize(question),
      keywords: tokens(question),
      text: answer,
      links: [],
    });
  return entries;
}

/**
 * Un mot de la question correspond à un mot-clé s'il est identique (au pluriel
 * près) ; un mot-clé terminé par « * » est un radical (« livr* » : livraison,
 * livrer…). Pas de préfixe libre : « mail » ne doit pas attraper « maillot ».
 */
function matches(word: string, key: string) {
  if (key.endsWith('*')) return word.startsWith(key.slice(0, -1));
  return word === key || word === key + 's' || key === word + 's';
}

const productIntent = /maillot|kit|equipe|club|nation|selection|vend|dispo|acheter|prix|cout|combien|trouv|cherch|modele|collection/;

function matchProducts(question: string, items: Product[]) {
  const words = tokens(question).filter((word) => word.length > 2);
  if (!words.length) return [];
  const intent = productIntent.test(normalize(question));
  return items
    .map((item) => {
      const haystack = normalize(
        `${item.name} ${item.team} ${item.collection} ${item.league}`,
      );
      const hits = words.filter((word) => haystack.includes(word)).length;
      return { item, hits };
    })
    // Un seul mot en commun ne suffit pas sans intention d'achat (« météo à Paris »).
    .filter(({ hits }) => hits >= 2 || (intent && hits >= 1))
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .filter(({ hits }, _, all) => hits === all[0].hits);
}

export const assistantGreeting = (name: string) =>
  `Salut, moi c’est ${name} ! Je réponds aux questions sur la boutique : livraison, flocage, tailles, commande, catalogue… Pose ta question ou choisis une suggestion.`;

export const assistantSuggestions = [
  'Quels sont les délais de livraison ?',
  'Combien coûte le flocage ?',
  'Quelle taille choisir ?',
  'Comment suivre ma commande ?',
  'Avez-vous des maillots du PSG ?',
];

export const fallbackText =
  'Je n’ai pas trouvé de réponse fiable à cette question dans le site. Plutôt que de t’induire en erreur, je te propose d’écrire à la boutique : un conseiller te répondra.';

export function answerQuestion(
  question: string,
  config: StoreConfig,
  items: Product[],
): AssistantAnswer {
  const asked = tokens(question);
  if (!asked.length)
    return { text: fallbackText, links: [], confident: false };
  const scored = knowledge(config)
    .map((entry) => ({
      entry,
      score: asked.filter((word) =>
        entry.keywords.some((key) => matches(word, key)),
      ).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
  const products = matchProducts(question, items);
  const best = scored[0];

  // Question sur un produit précis (équipe, modèle) : on propose les fiches.
  if (products.length && (!best || best.score < 2 || products[0].hits >= 2)) {
    const lines = products.map(
      ({ item }) => `${item.name} (${euros(item.price)})`,
    );
    return {
      text:
        `J’ai trouvé ${products.length > 1 ? 'ces maillots' : 'ce maillot'} dans le catalogue : ${lines.join(' · ')}.` +
        (best ? ' ' + best.entry.text : ''),
      links: [
        ...products.map(({ item }) => ({
          label: item.name,
          href: '/produit/' + item.id,
        })),
        ...(best?.entry.links.slice(0, 1) ?? []),
      ],
      confident: true,
    };
  }
  if (!best) return { text: fallbackText, links: [], confident: false };
  return { text: best.entry.text, links: best.entry.links, confident: true };
}

/** Lien du chat avec la boutique, avec la question et la réponse jointes. */
export function escalationHref(question: string, answer: string) {
  const params = new URLSearchParams({
    from: 'assistant',
    q: question.slice(0, 300),
    a: answer.slice(0, 300),
  });
  return '/chat?' + params.toString();
}
