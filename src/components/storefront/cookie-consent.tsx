'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { Cookie } from 'lucide-react';
import { resetConsent, saveConsent, useConsent } from '@/commerce/consent';

const categories = [
  {
    key: 'analytics',
    title: 'Mesure d’audience',
    text: 'Pages vues et parcours, pour améliorer la boutique.',
  },
  {
    key: 'marketing',
    title: 'Données marketing',
    text: 'Produits consultés et ajoutés au panier, pour des offres adaptées.',
  },
] as const;

/** Cases à cocher des catégories, partagées par le bandeau et la page Cookies. */
function Choices({
  value,
  onChange,
}: {
  value: { analytics: boolean; marketing: boolean };
  onChange: (value: { analytics: boolean; marketing: boolean }) => void;
}) {
  return (
    <div className="consent-choices">
      <label className="check consent-locked">
        <input type="checkbox" checked disabled />
        <span>
          <strong>Nécessaires</strong>
          <small>Panier, favoris et accès. Toujours actifs.</small>
        </span>
      </label>
      {categories.map(({ key, title, text }) => (
        <label key={key} className="check">
          <input
            type="checkbox"
            checked={value[key]}
            onChange={(event) => onChange({ ...value, [key]: event.target.checked })}
          />
          <span>
            <strong>{title}</strong>
            <small>{text}</small>
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Bandeau de consentement. « Tout refuser » et « Tout accepter » ont le même
 * poids visuel : refuser est aussi simple qu'accepter.
 */
export function CookieBanner() {
  const consent = useConsent();
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState({ analytics: false, marketing: false });
  const titleId = useId();
  const first = useRef<HTMLButtonElement>(null);
  const visible = consent === null;

  useEffect(() => {
    // Ne vole pas le focus à l'ouverture, mais le garde dans le bandeau
    // quand le visiteur passe à la personnalisation.
    if (visible && custom) first.current?.focus();
  }, [visible, custom]);

  if (!visible) return null;
  return (
    <section
      className="cookie-banner"
      role="region"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && custom) setCustom(false);
      }}
    >
      <div className="cookie-copy">
        <h2 id={titleId}>
          <Cookie size={18} aria-hidden="true" /> Vos choix sur les cookies
        </h2>
        <p>
          Nous utilisons des cookies nécessaires au fonctionnement de la boutique. Avec
          votre accord, nous mesurons aussi l’audience et collectons des données marketing.
          Vous pouvez changer d’avis à tout moment depuis{' '}
          <Link href="/cookies#gerer">Gérer mes cookies</Link>.
        </p>
        {custom && <Choices value={draft} onChange={setDraft} />}
      </div>
      <div className="cookie-actions">
        {custom ? (
          <>
            <button
              type="button"
              ref={first}
              className="button dark"
              onClick={() => saveConsent(draft)}
            >
              Enregistrer mes choix
            </button>
            <button type="button" className="button outline" onClick={() => setCustom(false)}>
              Retour
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className="button dark"
              onClick={() => saveConsent({ analytics: false, marketing: false })}
            >
              Tout refuser
            </button>
            <button
              type="button"
              className="button dark"
              onClick={() => saveConsent({ analytics: true, marketing: true })}
            >
              Tout accepter
            </button>
            <button type="button" className="button outline" onClick={() => setCustom(true)}>
              Personnaliser
            </button>
          </>
        )}
      </div>
    </section>
  );
}

/** Réglages détaillés, affichés sur la page Cookies. */
export function ConsentPreferences() {
  const consent = useConsent();
  const [draft, setDraft] = useState<{ analytics: boolean; marketing: boolean } | null>(null);
  const [saved, setSaved] = useState(false);
  const value = draft ?? {
    analytics: consent?.analytics ?? false,
    marketing: consent?.marketing ?? false,
  };
  return (
    <div className="consent-preferences">
      <p className="muted" role="status">
        {consent === undefined
          ? ''
          : consent === null
            ? 'Aucun choix enregistré : seuls les cookies nécessaires sont actifs.'
            : 'Choix enregistré le ' +
              new Date(consent.decidedAt).toLocaleDateString('fr-FR') +
              '.'}
      </p>
      <Choices
        value={value}
        onChange={(next) => {
          setDraft(next);
          setSaved(false);
        }}
      />
      <div className="consent-actions">
        <button
          type="button"
          className="button dark"
          onClick={() => {
            saveConsent(value);
            setDraft(null);
            setSaved(true);
          }}
        >
          Enregistrer mes choix
        </button>
        <button
          type="button"
          className="button outline"
          onClick={() => {
            resetConsent();
            setDraft(null);
            setSaved(false);
          }}
        >
          Retirer mon consentement
        </button>
      </div>
      <p className="muted" role="status">
        {saved ? 'Vos choix sont enregistrés.' : ''}
      </p>
    </div>
  );
}
