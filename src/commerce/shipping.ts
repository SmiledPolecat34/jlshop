import type { Order } from './data';

export type Shipment = {
  tracking: string;
  carrier: string;
  orderId: string;
  recipient: string;
  postalCode: string;
};

const carrierPortals = {
  GOFO: 'https://www.gofo.com/fr/tracking-results/',
  Colissimo: 'https://www.laposte.fr/outils/suivre-vos-envois',
  Chronopost: 'https://www.chronopost.fr/fr/suivi-colis',
  'Mondial Relay': 'https://www.mondialrelay.fr/suivi-de-colis/',
  DHL: 'https://www.dhl.com/fr-fr/home/tracking.html',
  UPS: 'https://www.ups.com/track?loc=fr_FR',
};

const carrierAliases = {
  'la poste': 'Colissimo',
  'gofo express': 'GOFO',
} as const;
export const carriers = Object.keys(carrierPortals);

function normalized(value: string) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim();
}

export function trackingPortal(carrier: string) {
  const key = normalized(carrier);
  const alias = carrierAliases[key as keyof typeof carrierAliases];
  const name =
    alias ?? carriers.find((candidate) => normalized(candidate) === key);
  return name ? carrierPortals[name as keyof typeof carrierPortals] : undefined;
}

export const demoShipment: Shipment = {
  tracking: 'GOFOFR20261201',
  carrier: 'GOFO',
  orderId: 'JL-1001',
  recipient: 'Camille Martin',
  postalCode: '75011',
};

export function shipmentFromText(text: string): Shipment {
  const upper = text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase();
  const carrier = carriers.find((name) =>
    new RegExp(`\\b${name.toUpperCase()}\\b`).test(upper),
  );
  const recipient =
    text
      .match(
        /(?:^|\n)[ \t]*(?:nom du destinataire|destinataire|recipient|ship to|livr[ée] [àa])[ \t]*[:#]?[ \t]*(?:\n[ \t]*)?([\p{L}][\p{L} .’'\-]+)/iu,
      )?.[1]
      ?.trim() ?? '';
  return {
    tracking:
      upper.match(/\bGOFO[A-Z0-9]{6,24}\b/)?.[0] ??
      upper.match(/(?:SUIVI|TRACKING)\s*[:#]?\s*([A-Z0-9-]{8,30})/)?.[1] ??
      '',
    carrier:
      carrier?.toUpperCase() ??
      (/\bGOFO[A-Z0-9]{6,24}\b/.test(upper)
        ? 'GOFO'
        : /\bLA POSTE\b/.test(upper)
          ? 'Colissimo'
          : ''),
    orderId: upper.match(/\bJL-[A-Z0-9]{4,8}\b/)?.[0] ?? '',
    recipient,
    postalCode:
      upper.match(
        /\b(?:CODE POSTAL|ZIP(?: CODE)?|POSTAL CODE|CP)\s*[:#]?\s*(\d{5})\b/,
      )?.[1] ??
      (recipient
        ? upper.match(/(?:^|\n)[ \t]*(\d{5})[ \t]+[A-Z]/)?.[1]
        : undefined) ??
      '',
  };
}

export function estimateMatches(orders: Order[], draft: Shipment) {
  const reference = draft.orderId.trim().toUpperCase();
  const recipient = normalized(draft.recipient)
    .split(' ')
    .filter(Boolean)
    .sort()
    .join(' ');
  const postalCode = draft.postalCode.trim();
  const matches = orders
    .flatMap((order) => {
      const refMatch = !!reference && order.id === reference;
      const partial = reference.length >= 3 && order.id.includes(reference);
      const recipientMatch =
        !!recipient &&
        normalized(order.customer).split(' ').sort().join(' ') === recipient;
      const postalMatch = !!postalCode && order.postalCode === postalCode;
      const conflict =
        (!!reference && !partial) ||
        (!!recipient && !recipientMatch) ||
        (!!postalCode && !!order.postalCode && !postalMatch);
      const evidence = [
        refMatch ? 'Référence exacte' : partial ? 'Référence partielle' : '',
        recipientMatch ? 'Destinataire' : '',
        postalMatch ? 'Code postal' : '',
      ].filter(Boolean);
      const score =
        (refMatch ? 100 : partial ? 10 : 0) +
        (recipientMatch ? 30 : 0) +
        (postalMatch ? 20 : 0);
      if (!score) return [];
      return [
        {
          order,
          evidence,
          score,
          conflict,
          strong: refMatch || (recipientMatch && postalMatch),
        },
      ];
    })
    .sort((a, b) => b.score - a.score);
  const [first, second] = matches;
  const suggested =
    first?.strong && !first.conflict && first.score !== second?.score
      ? first.order.id
      : '';
  return { matches, suggested };
}

export interface ShippingService {
  readPdf(file: File): Promise<Shipment>;
  match(orders: Order[], draft: Shipment): ReturnType<typeof estimateMatches>;
  prepareAssignment(
    orders: Order[],
    draft: Shipment,
    selectedId: string,
  ): { id: string; tracking: string; carrier: string } | { error: string };
}

async function readShippingPdf(file: File) {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let number = 1; number <= Math.min(doc.numPages, 5); number++) {
      const page = await doc.getPage(number);
      const content = await page.getTextContent();
      pages.push(
        content.items
          .map((item) =>
            'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '',
          )
          .join(''),
      );
    }
    return shipmentFromText(pages.join('\n'));
  } finally {
    await task.destroy();
  }
}

function canonicalTracking(value: string) {
  return value.replace(/\s/g, '').toUpperCase();
}

export const mockShipping: ShippingService = {
  readPdf: readShippingPdf,
  match: estimateMatches,
  prepareAssignment(orders, draft, selectedId) {
    const tracking = canonicalTracking(draft.tracking);
    const carrier = draft.carrier.trim();
    const id = selectedId || estimateMatches(orders, draft).suggested;
    if (!tracking || !carrier)
      return { error: 'Renseigne le numéro et le transporteur.' };
    if (!orders.some((order) => order.id === id)) {
      const hasClues = Boolean(
        draft.orderId.trim() ||
        draft.recipient.trim() ||
        draft.postalCode.trim(),
      );
      return {
        error: hasClues
          ? 'Vérifie les indices et sélectionne manuellement une commande.'
          : 'Indique une référence ou sélectionne manuellement une commande.',
      };
    }
    if (
      orders.some(
        (order) =>
          order.id !== id &&
          order.tracking &&
          canonicalTracking(order.tracking) === tracking,
      )
    ) {
      return { error: 'Ce numéro est déjà associé à une autre commande.' };
    }
    return { id, tracking, carrier };
  },
};
