export const flockSizes = {
  small: { label: 'Petit', scale: 0.8 },
  standard: { label: 'Standard', scale: 1 },
  large: { label: 'Grand', scale: 1.2 },
} as const;

export type FlockSize = keyof typeof flockSizes;

export const underNumberFee = 2.5;
