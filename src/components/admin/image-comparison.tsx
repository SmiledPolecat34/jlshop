'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { NormalizedImage } from '@/commerce/image-processing';
import { useShop } from '@/commerce/store';
import { accessibleLabel } from '@/commerce/accessibility';

export function ImageComparison({
  original,
  processed,
}: {
  original: string;
  processed: NormalizedImage;
}) {
  const config = useShop((state) => state.config);
  const [mode, setMode] = useState<'columns' | 'split'>('columns');
  const [split, setSplit] = useState(50);
  const originalImage = (
    <Image
      fill
      unoptimized
      sizes="(max-width: 760px) 42vw, 330px"
      src={original}
      alt="Avant traitement"
    />
  );
  const finalImage = (
    <Image
      fill
      unoptimized
      sizes="(max-width: 760px) 42vw, 330px"
      src={processed.image}
      alt="Après traitement sur fond blanc"
    />
  );

  return (
    <div className="stack comparison">
      <div
        className="admin-actions comparison-switch"
        role="group"
        aria-label={accessibleLabel(config, 'comparisonMode')}
      >
        <button
          type="button"
          className="button outline"
          aria-pressed={mode === 'columns'}
          onClick={() => setMode('columns')}
        >
          Côte à côte
        </button>
        <button
          type="button"
          className="button outline"
          aria-pressed={mode === 'split'}
          onClick={() => setMode('split')}
        >
          Vue avec curseur
        </button>
      </div>
      {mode === 'columns' ? (
        <div className="assistant-compare comparison-columns">
          <figure>
            <div className="assistant-image comparison-original">
              {originalImage}
            </div>
            <figcaption>Avant · original</figcaption>
          </figure>
          <figure>
            <div className="assistant-image">{finalImage}</div>
            <figcaption>
              Après · {processed.width} × {processed.height} · WebP
            </figcaption>
          </figure>
        </div>
      ) : (
        <div className="comparison-split">
          <div className="assistant-image comparison-original">
            {originalImage}
            <div
              className="comparison-layer"
              style={{ clipPath: `inset(0 0 0 ${split}%)` }}
            >
              {finalImage}
            </div>
            <span
              aria-hidden="true"
              className="comparison-divider"
              style={{ left: split + '%' }}
            />
          </div>
          <label>
            Position du curseur · {split} %
            <input
              type="range"
              min="0"
              max="100"
              value={split}
              onChange={(event) => setSplit(Number(event.target.value))}
            />
          </label>
        </div>
      )}
    </div>
  );
}
