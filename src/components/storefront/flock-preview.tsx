'use client';

import { flockSizes, type FlockSize } from '@/commerce/flocking';
import {
  backPrinting,
  condensedWidth,
  flockLayout,
  turnTransform,
} from '@/commerce/back-printing';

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
  const place = backPrinting(src);
  if (place?.hasWordmark) name = '';
  if (!place || (!name && !number && !below)) return null;
  const { x, nameY, numberY, belowY, textSize, numberSize, maxWidth } =
    flockLayout(place, {
      name,
      number,
      below,
      scale: flockSizes[size].scale,
    });
  const color = place.dark ? '#ffffff' : '#10162b';
  // Contour opposé : l'inscription reste lisible sur les rayures et empiècements.
  const outline = place.dark ? '#10162b' : '#ffffff';
  const lines = [
    ['name', name, nameY, textSize, namePlaceholder],
    ['number', number, numberY, numberSize, numberPlaceholder],
    ['below', below, belowY, textSize, belowPlaceholder],
  ] as const;
  return (
    <svg
      className="flock-overlay"
      viewBox={`0 0 ${place.width} ${place.height}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      {lines.map(
        ([line, text, y, fontSize, placeholder]) =>
          text && (
            <text
              key={line}
              className="flock-text"
              data-line={line}
              x={x}
              y={y}
              transform={turnTransform(place, x, y)}
              fontSize={fontSize}
              textLength={condensedWidth(text, fontSize, maxWidth)}
              lengthAdjust="spacingAndGlyphs"
              fill={color}
              stroke={outline}
              strokeOpacity={0.55}
              strokeWidth={fontSize * 0.08}
              opacity={placeholder ? 0.45 : 1}
              textAnchor="middle"
            >
              {text}
            </text>
          ),
      )}
    </svg>
  );
}
