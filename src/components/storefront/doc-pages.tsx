'use client';

import { isValidElement, useState, type ReactNode } from 'react';
import Link from 'next/link';
import type { StoreConfig } from '@/commerce/config';
import { delivery, euros } from '@/commerce/data';
import { Crumb } from './chrome';
import { ConsentPreferences } from './cookie-consent';

const todo = (what: string) => (
  <>
    <em className="todo">À compléter</em> {what}
  </>
);

type Doc = {
  title: string;
  eyebrow: string;
  warn?: boolean;
  lead: (config: StoreConfig) => ReactNode;
  sections: Array<{
    id?: string;
    heading: string;
    body: (config: StoreConfig) => ReactNode[];
  }>;
};

const template =
  'Modèle de texte : complète les champs « À compléter » avec les informations réelles de l’entreprise avant toute mise en ligne.';

const docs: Record<string, Doc> = {
  'livraison-retours': {
    title: 'Livraison et retours',
    eyebrow: 'Informations',
    lead: (config) =>
      config.name +
      ' est une maquette : les commandes, expéditions et retours sont simulés.',
    sections: [
      {
        heading: 'Frais de livraison',
        body: (config) => [
          config.features.promotions
            ? 'Les frais de livraison sont indiqués dans le panier. Livraison offerte dès 60 € d’achats ; en dessous, ' +
              euros(delivery(1, true)) +
              '.'
            : 'Les frais de livraison sont indiqués dans le panier avant la commande.',
        ],
      },
      {
        heading: 'Suivi de commande',
        body: () => [
          <>
            Le numéro de commande permet de suivre un colis depuis la page{' '}
            <Link href="/suivi">Suivi de commande</Link>.
          </>,
        ],
      },
      {
        heading: 'Délais',
        body: () => [todo('Délais de préparation et d’acheminement.')],
      },
      {
        heading: 'Retours et échanges',
        body: () => [
          todo('Délai, conditions et frais de retour.'),
          todo('Règle applicable aux maillots personnalisés (nom, numéro).'),
        ],
      },
    ],
  },
  rgpd: {
    title: 'Politique de confidentialité',
    eyebrow: 'RGPD',
    warn: true,
    lead: () => template,
    sections: [
      {
        heading: 'Responsable du traitement',
        body: () => [todo('Identité et coordonnées du responsable.')],
      },
      {
        heading: 'Données enregistrées dans la maquette',
        body: () => [
          'Le panier, les favoris, le compte (nom, e-mail, adresses) et les commandes de démonstration sont enregistrés uniquement dans ce navigateur. Aucune donnée n’est envoyée à un serveur.',
        ],
      },
      {
        heading: 'Finalités et durée de conservation',
        body: () => [
          todo('Finalités (commande, suivi, compte) et durées de conservation.'),
        ],
      },
      {
        heading: 'Vos droits',
        body: () => [
          'Accès, rectification, effacement, opposition, limitation et portabilité.',
          todo('Adresse de contact pour exercer ces droits.'),
          <>
            Sur cet appareil, tu peux effacer les données locales depuis la page{' '}
            <Link href="/cookies#gerer">Cookies</Link>.
          </>,
        ],
      },
    ],
  },
  cgv: {
    title: 'Conditions générales de vente',
    eyebrow: 'CGV',
    warn: true,
    lead: () => template,
    sections: [
      {
        heading: 'Objet',
        body: () => [todo('Champ d’application des conditions.')],
      },
      {
        heading: 'Prix',
        body: () => [
          'Les prix sont indiqués en euros. Les promotions affichées sur la boutique sont fictives.',
          todo('Mention TVA et frais éventuels.'),
        ],
      },
      {
        heading: 'Commande et paiement',
        body: () => [
          'Dans cette maquette, la commande et le paiement sont simulés : aucun débit n’a lieu.',
          todo('Moyens de paiement et confirmation de commande.'),
        ],
      },
      {
        heading: 'Livraison',
        body: () => [
          <>
            Voir <Link href="/livraison-retours">Livraison et retours</Link>.
          </>,
          todo('Zones desservies et responsabilités.'),
        ],
      },
      {
        heading: 'Rétractation et produits personnalisés',
        body: () => [
          todo('Droit de rétractation et exceptions (produits personnalisés).'),
        ],
      },
      {
        heading: 'Réclamations et droit applicable',
        body: () => [todo('Service client, médiation et juridiction.')],
      },
    ],
  },
  cookies: {
    title: 'Cookies et stockage local',
    eyebrow: 'Cookies',
    lead: () =>
      'Seuls les cookies nécessaires sont actifs par défaut. La mesure d’audience et les données marketing ne démarrent qu’avec ton accord, que tu peux retirer à tout moment.',
    sections: [
      {
        heading: 'Ce qui est enregistré',
        body: () => [
          'Le navigateur conserve localement : le panier, les favoris, le compte et les commandes de démonstration, ainsi que les réglages de la boutique. Ces données restent sur cet appareil.',
          'Ton choix est mémorisé dans le cookie « jl_consent » pendant 6 mois. Avec ton accord, les pages vues et les produits consultés sont gardés localement sur cet appareil : dans cette maquette, rien n’est envoyé à un service externe.',
        ],
      },
      {
        id: 'gerer',
        heading: 'Gérer mes cookies',
        body: () => [
          <ConsentPreferences key="consent" />,
          'Tu peux aussi effacer toutes les données locales de la boutique.',
          <ClearLocalData key="clear" />,
        ],
      },
    ],
  },
  contact: {
    title: 'Contactez-nous',
    eyebrow: 'Aide',
    warn: true,
    lead: () => template,
    sections: [
      {
        heading: 'Coordonnées',
        body: () => [
          todo('Adresse e-mail du service client.'),
          todo('Téléphone et horaires.'),
        ],
      },
      {
        heading: 'En attendant',
        body: () => [
          <>
            <Link href="/chat">Discuter avec la boutique en chat</Link>,{' '}
            <Link href="/suivi">suivre une commande</Link>,{' '}
            <Link href="/guide-des-tailles">consulter le guide des tailles</Link>{' '}
            ou lire les <Link href="/#questions">questions fréquentes</Link>.
          </>,
        ],
      },
    ],
  },
};

export const docSlugs = Object.keys(docs);

function ClearLocalData() {
  const [confirm, setConfirm] = useState(false);
  return (
    <span className="clear-data">
      {confirm ? (
        <>
          <strong>Effacer le panier, les favoris, le compte et les commandes ?</strong>
          <button
            type="button"
            className="button dark"
            onClick={() => {
              try {
                // Les réglages de la boutique (couleurs, presets) sont conservés.
                const saved = JSON.parse(
                  localStorage.getItem('jlshop-demo-v1') ?? 'null',
                );
                if (saved?.state)
                  localStorage.setItem(
                    'jlshop-demo-v1',
                    JSON.stringify({
                      version: saved.version,
                      state: {
                        config: saved.state.config,
                        presets: saved.state.presets,
                        activePresetId: saved.state.activePresetId,
                        customLayouts: saved.state.customLayouts,
                        replies: saved.state.replies,
                      },
                    }),
                  );
              } catch {
                /* Stockage indisponible : rien à effacer. */
              }
              window.location.reload();
            }}
          >
            Oui, tout effacer
          </button>
          <button
            type="button"
            className="button outline"
            onClick={() => setConfirm(false)}
          >
            Annuler
          </button>
        </>
      ) : (
        <button
          type="button"
          className="button outline"
          onClick={() => setConfirm(true)}
        >
          Effacer mes données locales
        </button>
      )}
    </span>
  );
}

export function DocPage({
  slug,
  config,
}: {
  slug: string;
  config: StoreConfig;
}) {
  const doc = docs[slug];
  if (!doc) return null;
  return (
    <div className="wrap inner-page info-page">
      <Crumb>{doc.title}</Crumb>
      <p className="eyebrow">{doc.eyebrow}</p>
      <h1>{doc.title}</h1>
      <p
        className={'info-lead' + (doc.warn ? ' info-warning' : '')}
        role={doc.warn ? 'note' : undefined}
      >
        {doc.lead(config)}
      </p>
      {doc.sections.map((section, number) => (
        <section
          key={section.heading}
          id={section.id}
          aria-labelledby={'doc-' + number}
        >
          <h2 id={'doc-' + number}>{section.heading}</h2>
          {section.body(config).map((node, index) =>
            // Les blocs (réglages, boutons) ne peuvent pas être dans un paragraphe.
            isValidElement(node) && node.type === ConsentPreferences ? (
              <div key={index} className="doc-block">
                {node}
              </div>
            ) : (
              <p key={index}>{node}</p>
            ),
          )}
        </section>
      ))}
    </div>
  );
}
