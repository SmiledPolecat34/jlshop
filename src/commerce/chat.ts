/**
 * Messagerie de démonstration entre un client et la boutique. Tout est local :
 * les conversations vivent dans le store, la boutique et l'administration
 * lisent les mêmes données. Aucun message n'est réellement envoyé.
 */

export type ChatAuthor = 'customer' | 'shop';

export type ChatMessage = {
  id: string;
  author: ChatAuthor;
  text: string;
  /** Date ISO d'envoi. */
  at: string;
  /** Réponse automatique de démonstration (non rédigée par la boutique). */
  auto?: boolean;
  /** Message transmis depuis l'assistant (réponse jugée insuffisante). */
  fromAssistant?: boolean;
  /** Réponse de l'assistant qui n'a pas satisfait le client. */
  context?: string;
};

export type ChatThread = {
  id: string;
  customer: string;
  email?: string;
  messages: ChatMessage[];
  /** Messages du client que l'administration n'a pas encore lus. */
  unreadAdmin: number;
  /** Messages de la boutique que le client n'a pas encore lus. */
  unreadCustomer: number;
};

let counter = 0;
export function chatId(prefix: string) {
  counter += 1;
  return prefix + '-' + Date.now().toString(36) + counter.toString(36);
}

export function makeMessage(
  author: ChatAuthor,
  text: string,
  auto = false,
  at = new Date().toISOString(),
  extra: { fromAssistant?: boolean; context?: string } = {},
): ChatMessage {
  return { id: chatId('msg'), author, text: text.trim(), at, auto, ...extra };
}

const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 3_600_000).toISOString();

/** Conversations d'exemple pour que la messagerie admin ne soit pas vide. */
export function demoChats(): ChatThread[] {
  return [
    {
      id: 'chat-demo-camille',
      customer: 'Camille',
      email: 'camille@example.com',
      unreadAdmin: 1,
      unreadCustomer: 0,
      messages: [
        {
          id: 'demo-1',
          author: 'customer',
          text: 'Bonjour, je hésite entre un M et un L pour le maillot PSG domicile.',
          at: hoursAgo(5),
        },
        {
          id: 'demo-2',
          author: 'shop',
          text: 'Bonjour Camille ! Le guide des tailles vous donne un conseil selon votre taille et votre carrure. Vous mesurez combien ?',
          at: hoursAgo(4.8),
        },
        {
          id: 'demo-3',
          author: 'customer',
          text: '1m78 pour 72 kg, je préfère une coupe ample.',
          at: hoursAgo(0.4),
        },
      ],
    },
    {
      id: 'chat-demo-alex',
      customer: 'Alex',
      email: 'alex@example.com',
      unreadAdmin: 1,
      unreadCustomer: 0,
      messages: [
        {
          id: 'demo-4',
          author: 'customer',
          text: 'Est-ce que je peux modifier le nom du flocage après avoir commandé ?',
          at: hoursAgo(26),
        },
      ],
    },
  ];
}

const customers: Array<[string, string, string]> = [
  ['Inès', 'ines@example.com', 'Quel est le délai de livraison pour Lyon ?'],
  ['Hugo', 'hugo@example.com', 'Ma commande n’est pas encore partie, c’est normal ?'],
  ['Lou', 'lou@example.com', 'Avez-vous le maillot Retro Brésil en taille XL ?'],
  ['Maxime', 'maxime@example.com', 'Je voudrais ajouter un numéro 10, c’est possible ?'],
];

/** Un client fictif pioché dans la liste, pour simuler un nouveau message. */
export function sampleCustomerMessage(seed: number) {
  const [customer, email, text] = customers[seed % customers.length];
  return { customer, email, text };
}

export const quickQuestions = [
  'Où en est ma commande ?',
  'Quelle taille choisir ?',
  'Quels sont les délais de livraison ?',
  'Comment ajouter un flocage ?',
];

export const quickReplies = [
  'Bonjour, merci pour votre message, je regarde ça tout de suite.',
  'Votre colis part demain, vous recevrez le suivi par e-mail.',
  'Oui, c’est possible tant que la commande n’est pas expédiée.',
  'Pouvez-vous m’indiquer votre numéro de commande ?',
];

/** Réponse automatique simple, par mots-clés, pour animer la démonstration. */
export function autoReply(text: string) {
  const t = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (/commande|colis|suivi/.test(t))
    return 'Vous pouvez suivre votre commande depuis la page « Suivi de commande » avec votre numéro. Un conseiller peut aussi vérifier pour vous.';
  if (/taille|size|ample|carrure|mesure/.test(t))
    return 'Le guide des tailles vous conseille selon votre taille et votre poids. Dites-moi votre taille et je vous aide à choisir.';
  if (/delai|livraison|expedi/.test(t))
    return 'La livraison standard prend 7 à 14 jours, Colissimo 3 à 5 jours et Chronopost 24 à 48 h. La livraison standard est offerte dès 60 €.';
  if (/flocage|nom|numero|impression/.test(t))
    return 'Le flocage nom et le flocage numéro sont deux options à 2,50 € chacune, avec un aperçu en direct sur la photo du dos du maillot. Il est offert dès 3 maillots dans le panier.';
  if (/retour|rembours|echange/.test(t))
    return 'Les retours sont possibles selon les conditions de la page « Livraison et retours ». Un conseiller reviendra vers vous.';
  return 'Merci pour votre message ! Un conseiller de la boutique vous répond dès que possible. (Réponse automatique de démonstration.)';
}
