'use client';

import { useState } from 'react';
import { PackageCheck } from 'lucide-react';
import { trackingPortal } from '@/commerce/shipping';
import type { Order } from '@/commerce/data';

export function ShipmentTracking({ order }: { order: Order }) {
  const [message, setMessage] = useState('');
  const url = trackingPortal(order.carrier ?? '');
  if (!order.tracking) return null;
  const tracking = order.tracking;
  return (
    <div className="shipment-tracking">
      <p className="shipment-tracking-code">
        <PackageCheck size={17} aria-hidden="true" />
        <span>
          <strong>{order.carrier}</strong> · {tracking}
        </span>
      </p>
      <div className="admin-actions">
        <button
          className="text-link"
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(tracking);
              setMessage('Numéro copié.');
            } catch {
              setMessage('Tu peux sélectionner le numéro pour le copier.');
            }
          }}
        >
          Copier le numéro
        </button>
        {url && (
          <a
            className="text-link"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Suivi chez {order.carrier}
          </a>
        )}
      </div>
      {message && (
        <small className="muted" role="status">
          {message}
        </small>
      )}
    </div>
  );
}
