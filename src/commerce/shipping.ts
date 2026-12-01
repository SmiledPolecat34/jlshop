import type { Order } from './data';

export type Shipment = { tracking: string; carrier: string; orderId: string };
export const demoShipment: Shipment = {
  tracking: 'GOFOFR20261201',
  carrier: 'GOFO',
  orderId: 'JL-1001',
};

export function shipmentFromText(text: string): Shipment {
  const upper = text.toUpperCase();
  return {
    tracking:
      upper.match(/\bGOFO[A-Z0-9]{6,24}\b/)?.[0] ??
      upper.match(/(?:SUIVI|TRACKING)\s*[:#]?\s*([A-Z0-9-]{8,30})/)?.[1] ??
      '',
    carrier:
      ['GOFO', 'COLISSIMO', 'CHRONOPOST', 'MONDIAL RELAY', 'DHL', 'UPS'].find(
        (carrier) => upper.includes(carrier),
      ) ?? '',
    orderId: upper.match(/\bJL-[A-Z0-9]{4,8}\b/)?.[0] ?? '',
  };
}

export function estimateMatches(orders: Order[], draft: Shipment) {
  if (!draft.orderId.trim()) return [];
  return orders.filter((order) =>
    order.id.includes(draft.orderId.trim().toUpperCase()),
  );
}

export async function readShippingPdf(file: File) {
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
        content.items.map((item) => ('str' in item ? item.str : '')).join(' '),
      );
    }
    return shipmentFromText(pages.join('\n'));
  } finally {
    await task.destroy();
  }
}
