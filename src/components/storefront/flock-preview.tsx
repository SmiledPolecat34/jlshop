'use client';

import { useEffect, useState } from 'react';
import { flockSizes, type FlockSize } from '@/commerce/flocking';
import { backPrintingByPhoto } from '@/commerce/back-printing';

type Shirt = {
  w: number;
  h: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Maillot foncé : le flocage est alors dessiné en blanc. */
  dark: boolean;
};

const cache = new Map<string, Shirt>();

function fallback(w: number, h: number, dark = true): Shirt {
  return { w, h, x0: w * 0.1, x1: w * 0.9, y0: h * 0.06, y1: h * 0.94, dark };
}

/**
 * Repère la silhouette du maillot sur un fond uni (photos de produit) : on
 * compare chaque pixel à la couleur des coins. Sur un fond chargé (cintre,
 * grille), la détection n'est pas fiable et on retombe sur un cadrage moyen.
 */
function measure(image: HTMLImageElement): Shirt {
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const scale = 160 / Math.max(w, h);
  const cw = Math.max(8, Math.round(w * scale));
  const ch = Math.max(8, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return fallback(w, h);
  context.drawImage(image, 0, 0, cw, ch);
  const { data } = context.getImageData(0, 0, cw, ch);
  const at = (x: number, y: number) => {
    const i = (y * cw + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };
  const average = (x: number, y: number, size: number) => {
    const sum = [0, 0, 0];
    let count = 0;
    for (let dy = 0; dy < size; dy++)
      for (let dx = 0; dx < size; dx++) {
        const [r, g, b, a] = at(
          Math.min(cw - 1, x + dx),
          Math.min(ch - 1, y + dy),
        );
        // Les pixels transparents comptent comme du blanc.
        const k = a / 255;
        sum[0] += r * k + 255 * (1 - k);
        sum[1] += g * k + 255 * (1 - k);
        sum[2] += b * k + 255 * (1 - k);
        count++;
      }
    return sum.map((value) => value / count);
  };
  const corners = [
    average(0, 0, 6),
    average(cw - 6, 0, 6),
    average(0, ch - 6, 6),
    average(cw - 6, ch - 6, 6),
  ];
  const background = corners[0].map(
    (_, channel) =>
      corners.reduce((sum, corner) => sum + corner[channel], 0) / 4,
  );
  const uniform = corners.every(
    (corner) =>
      Math.abs(corner[0] - background[0]) +
        Math.abs(corner[1] - background[1]) +
        Math.abs(corner[2] - background[2]) <
      45,
  );
  const rows = new Array<number>(ch).fill(0);
  const columns = new Array<number>(cw).fill(0);
  let shirtPixels = 0;
  for (let y = 0; y < ch; y++)
    for (let x = 0; x < cw; x++) {
      const [r, g, b, a] = at(x, y);
      const k = a / 255;
      const distance =
        Math.abs(r * k + 255 * (1 - k) - background[0]) +
        Math.abs(g * k + 255 * (1 - k) - background[1]) +
        Math.abs(b * k + 255 * (1 - k) - background[2]);
      if (distance > 60) {
        rows[y]++;
        columns[x]++;
        shirtPixels++;
      }
    }
  const first = (list: number[]) => list.findIndex((count) => count > 2);
  const last = (list: number[]) =>
    list.length - 1 - [...list].reverse().findIndex((count) => count > 2);
  const x0 = first(columns);
  const x1 = last(columns);
  const y0 = first(rows);
  const y1 = last(rows);
  const boxW = x1 - x0 + 1;
  const boxH = y1 - y0 + 1;
  const fill = shirtPixels / Math.max(1, boxW * boxH);
  const reliable =
    uniform &&
    x0 >= 0 &&
    y0 >= 0 &&
    boxW > cw * 0.35 &&
    boxW < cw * 0.97 &&
    boxH > ch * 0.4 &&
    boxH < ch * 0.99 &&
    fill > 0.4;
  const cx = Math.round((x0 + x1) / 2);
  const cy = Math.round(y0 + boxH * 0.3);
  const [r, g, b] = reliable
    ? average(Math.max(0, cx - 4), Math.max(0, cy - 4), 9)
    : average(Math.round(cw / 2) - 4, Math.round(ch * 0.4) - 4, 9);
  const dark = 0.299 * r + 0.587 * g + 0.114 * b < 150;
  if (!reliable) return fallback(w, h, dark);
  return {
    w,
    h,
    x0: x0 / scale,
    x1: (x1 + 1) / scale,
    y0: y0 / scale,
    y1: (y1 + 1) / scale,
    dark,
  };
}

function useShirt(src: string | undefined) {
  const [state, setState] = useState<{ src: string; shirt: Shirt } | null>(
    null,
  );
  useEffect(() => {
    if (!src) return;
    let live = true;
    const image = new window.Image();
    image.onload = () => {
      if (!live) return;
      let shirt = cache.get(src);
      if (!shirt) {
        try {
          shirt = measure(image);
        } catch {
          shirt = fallback(image.naturalWidth, image.naturalHeight);
        }
        cache.set(src, shirt);
      }
      setState({ src, shirt });
    };
    image.src = src;
    return () => {
      live = false;
    };
  }, [src]);
  return state && state.src === src ? state.shirt : null;
}

/**
 * Nom et numéro dessinés sur la photo du dos. Le calque SVG utilise le même
 * cadrage que l'image (`meet`), donc les coordonnées restent en pixels de la
 * photo, quelle que soit la taille d'affichage.
 */
export function FlockOverlay({
  src,
  name,
  number,
  size,
  below,
  namePlaceholder = false,
  numberPlaceholder = false,
  belowPlaceholder = false,
}: {
  src: string;
  name: string;
  number: string;
  size: FlockSize;
  below: string;
  namePlaceholder?: boolean;
  numberPlaceholder?: boolean;
  belowPlaceholder?: boolean;
}) {
  const shirt = useShirt(src);
  const placement = backPrintingByPhoto[src];
  if (placement?.printedName) name = '';
  if (placement?.printedNumber) number = '';
  if (!shirt || (!name && !number && !below)) return null;
  const width = shirt.x1 - shirt.x0;
  const height = shirt.y1 - shirt.y0;
  const cx = placement ? placement.x * shirt.w : (shirt.x0 + shirt.x1) / 2;
  const nameY = placement ? placement.nameY * shirt.h : shirt.y0 + height * 0.21;
  const scale = flockSizes[size].scale;
  const longestText = Math.max(4, name.length, below.length);
  const textSize =
    Math.min(
      placement ? placement.textSize * shirt.h : height * 0.066,
      (placement ? placement.textWidth * shirt.w : width * 0.6) /
        (longestText * 0.62 * flockSizes.large.scale),
    ) * scale;
  const numberSize = (placement ? placement.numberSize * shirt.h : Math.min(height * 0.25, width * 0.44)) * scale;
  // Même écart entre le bas du nom et le haut du numéro, puis entre le bas du
  // numéro et le haut du texte (hauteur des majuscules ≈ 0,7 × la taille).
  const capText = textSize * 0.7;
  const capNumber = numberSize * 0.7;
  const gap = height * 0.045;
  const numberY = placement ? placement.numberY * shirt.h : nameY + capText / 2 + gap + capNumber / 2;
  const belowY = placement ? placement.belowY * shirt.h : numberY + capNumber / 2 + gap + capText / 2;
  const color = placement || shirt.dark ? '#ffffff' : '#10162b';
  return (
    <svg
      className="flock-overlay"
      viewBox={`0 0 ${shirt.w} ${shirt.h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {name && (
        <text
          className="flock-text"
          x={cx}
          y={nameY}
          fontSize={textSize}
          fill={color}
          opacity={namePlaceholder ? 0.45 : 1}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {name}
        </text>
      )}
      {number && (
        <text
          className="flock-text"
          x={cx}
          y={numberY}
          fontSize={numberSize}
          fill={color}
          opacity={numberPlaceholder ? 0.45 : 1}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {number}
        </text>
      )}
      {below && (
        <text
          className="flock-text"
          x={cx}
          y={belowY}
          fontSize={textSize}
          fill={color}
          opacity={belowPlaceholder ? 0.45 : 1}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {below}
        </text>
      )}
    </svg>
  );
}
