'use client';

import { useId, useState } from 'react';
import Image from 'next/image';

const MAX_SIDE = 512;
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;
const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Lecture impossible.'));
    reader.readAsDataURL(file);
  });
}

/** Réduit l'image à 512 px au plus et garde la transparence (PNG). */
async function shrink(file: File): Promise<string> {
  const source = await readAsDataUrl(file);
  const image = new window.Image();
  image.src = source;
  await image.decode();
  const ratio = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  if (ratio === 1 && file.type === 'image/png') return source;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas indisponible.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

/**
 * Choix d'un logo : image téléchargée depuis l'appareil ou chemin / URL, avec un
 * aperçu sur le fond où il sera affiché (clair pour le jour, sombre pour la nuit).
 */
export function LogoField({
  label,
  hint,
  value,
  fallback,
  background,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  fallback: string;
  background: 'light' | 'dark';
  onChange: (value: string) => void;
}) {
  const hintId = useId();
  const [message, setMessage] = useState('');
  const uploaded = value.startsWith('data:image/');

  async function upload(file: File | undefined) {
    if (!file) return;
    setMessage('');
    if (!ACCEPT.split(',').includes(file.type)) {
      setMessage('Format non pris en charge. Choisis un PNG, JPEG, WebP, GIF ou SVG.');
      return;
    }
    if (file.size > MAX_BYTES || (file.type === 'image/svg+xml' && file.size > MAX_SVG_BYTES)) {
      setMessage(
        file.type === 'image/svg+xml'
          ? 'Ce SVG dépasse 512 Ko. Choisis un fichier plus léger.'
          : 'Cette image dépasse 5 Mo. Choisis un fichier plus léger.',
      );
      return;
    }
    try {
      onChange(file.type === 'image/svg+xml' ? await readAsDataUrl(file) : await shrink(file));
      setMessage('Image chargée. Enregistre pour l’appliquer à la boutique.');
    } catch {
      setMessage('Impossible de lire cette image. Essaie un autre fichier.');
    }
  }

  return (
    <fieldset className="logo-field">
      <legend>{label}</legend>
      <div className="logo-field-row">
        <span className={'logo-field-preview is-' + background} aria-hidden="true">
          <Image src={value || fallback} alt="" width={72} height={72} unoptimized />
        </span>
        <div className="stack logo-field-controls">
          <label>
            Chemin ou URL
            <input
              value={uploaded ? '' : value}
              placeholder={uploaded ? 'Image téléchargée depuis cet appareil' : fallback}
              aria-describedby={hintId}
              onChange={(event) => onChange(event.target.value)}
            />
          </label>
          <div className="admin-actions">
            <label className="button outline">
              Télécharger une image
              <input
                type="file"
                accept={ACCEPT}
                className="visually-hidden"
                onChange={(event) => {
                  const input = event.target;
                  void upload(input.files?.[0]);
                  input.value = '';
                }}
              />
            </label>
            <button
              type="button"
              className="button outline"
              disabled={value === fallback}
              onClick={() => {
                onChange(fallback);
                setMessage('Logo par défaut rétabli.');
              }}
            >
              Rétablir le logo par défaut
            </button>
          </div>
        </div>
      </div>
      <p id={hintId} className="muted">
        {hint}
      </p>
      <p className="muted" role="status">
        {message}
      </p>
    </fieldset>
  );
}
