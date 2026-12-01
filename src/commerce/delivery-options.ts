export type DeliveryOption = {
  id: string;
  carrier: string;
  label: string;
  days: string;
  price: number;
};

/** Tarifs de démonstration : ils ne correspondent à aucun contrat transporteur. */
export const deliveryOptions: DeliveryOption[] = [
  {
    id: 'relais',
    carrier: 'Mondial Relay',
    label: 'Point relais',
    days: '5 à 8 jours',
    price: 3.9,
  },
  {
    id: 'standard',
    carrier: 'GOFO',
    label: 'Standard',
    days: '7 à 14 jours',
    price: 4.9,
  },
  {
    id: 'domicile',
    carrier: 'Colissimo',
    label: 'À domicile',
    days: '3 à 5 jours',
    price: 6.9,
  },
  {
    id: 'express',
    carrier: 'Chronopost',
    label: 'Express',
    days: '24 à 48 h',
    price: 12.9,
  },
];

export const defaultDeliveryOption = 'standard';
export const freeDeliveryFrom = 60;

/** La promotion « livraison offerte » ne concerne que l'option standard. */
export function deliveryCost(
  option: DeliveryOption,
  subtotal: number,
  promotions: boolean,
) {
  if (subtotal === 0) return 0;
  if (promotions && subtotal >= freeDeliveryFrom && option.id === 'standard')
    return 0;
  return option.price;
}
