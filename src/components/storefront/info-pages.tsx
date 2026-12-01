import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { StoreConfig } from '@/commerce/config';
import { kidsSizeChart, sizeChart } from '@/commerce/store-content';
import { Crumb } from './chrome';

export function SizeGuide() {
  return (
    <div className="wrap inner-page info-page">
      <Crumb>Guide des tailles</Crumb>
      <p className="eyebrow">Guide des tailles</p>
      <h1>Trouvez la taille</h1>
      <p className="info-lead">
        Mesures indicatives pour une coupe classique. Compare ton tour de
        poitrine et ta taille avec le tableau, puis choisis la taille
        supérieure en cas de doute.
      </p>
      <section aria-labelledby="size-adults">
        <h2 id="size-adults">Adultes</h2>
        <div className="size-table">
          <table>
            <caption className="sr-only">Tailles adultes</caption>
            <thead>
              <tr>
                <th scope="col">Taille</th>
                <th scope="col">Hauteur</th>
                <th scope="col">Poitrine (classique)</th>
                <th scope="col">Poitrine (ajustée)</th>
              </tr>
            </thead>
            <tbody>
              {sizeChart.map((row) => (
                <tr key={row.size}>
                  <th scope="row">{row.size}</th>
                  <td>{row.height}</td>
                  <td>{row.chest} cm</td>
                  <td>{row.fitted} cm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section aria-labelledby="size-kids">
        <h2 id="size-kids">Enfants</h2>
        <div className="size-table">
          <table>
            <caption className="sr-only">Tailles enfants</caption>
            <thead>
              <tr>
                <th scope="col">Âge</th>
                <th scope="col">Hauteur</th>
              </tr>
            </thead>
            <tbody>
              {kidsSizeChart.map((row) => (
                <tr key={row.size}>
                  <th scope="row">{row.size}</th>
                  <td>{row.height}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <p className="info-note">
        Marge d’erreur manuelle de 1 à 3 cm possible selon les modèles.
      </p>
      <Link className="button dark info-cta" href="/catalogue">
        Voir les maillots <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}

const todo = <em className="todo">À compléter</em>;

export function LegalNotice({ config }: { config: StoreConfig }) {
  return (
    <div className="wrap inner-page info-page">
      <Crumb>Mentions légales</Crumb>
      <p className="eyebrow">Informations légales</p>
      <h1>Mentions légales</h1>
      <p className="info-lead info-warning" role="note">
        {config.name} est une maquette de boutique. Les informations ci-dessous
        sont un modèle : complète les champs « À compléter » avec les données
        réelles de l’entreprise avant toute mise en ligne.
      </p>
      <section aria-labelledby="legal-publisher">
        <h2 id="legal-publisher">Éditeur du site</h2>
        <dl className="legal-list">
          <div>
            <dt>Raison sociale</dt>
            <dd>{todo}</dd>
          </div>
          <div>
            <dt>Forme juridique et capital</dt>
            <dd>{todo}</dd>
          </div>
          <div>
            <dt>Adresse du siège</dt>
            <dd>{todo}</dd>
          </div>
          <div>
            <dt>SIREN / RCS</dt>
            <dd>{todo}</dd>
          </div>
          <div>
            <dt>N° de TVA intracommunautaire</dt>
            <dd>{todo}</dd>
          </div>
          <div>
            <dt>Directeur de la publication</dt>
            <dd>{todo}</dd>
          </div>
          <div>
            <dt>Contact</dt>
            <dd>{todo}</dd>
          </div>
        </dl>
      </section>
      <section aria-labelledby="legal-host">
        <h2 id="legal-host">Hébergeur</h2>
        <dl className="legal-list">
          <div>
            <dt>Nom et adresse de l’hébergeur</dt>
            <dd>{todo}</dd>
          </div>
        </dl>
      </section>
      <section aria-labelledby="legal-data">
        <h2 id="legal-data">Données personnelles et stockage local</h2>
        <p>
          Dans cette maquette, le panier, les favoris et les commandes de
          démonstration sont enregistrés uniquement dans le navigateur
          (stockage local). Les formulaires de commande, de suivi et
          d’inscription sont simulés : aucune donnée n’est envoyée à un
          serveur.
        </p>
        <p>
          Avant l’ouverture au public, précise ici le responsable de
          traitement, les finalités, la durée de conservation et la manière
          d’exercer les droits d’accès, de rectification et de suppression.
        </p>
      </section>
      <section aria-labelledby="legal-ip">
        <h2 id="legal-ip">Propriété intellectuelle</h2>
        <p>
          Les marques, logos et noms d’équipes appartiennent à leurs
          propriétaires respectifs. Les sources des photographies du catalogue
          sont indiquées sur la page{' '}
          <Link href="/credits-photos">Crédits photos</Link>.
        </p>
      </section>
      <section aria-labelledby="legal-liability">
        <h2 id="legal-liability">Responsabilité</h2>
        <p>
          Les prix, délais, paiements et retours affichés sont fictifs. Ils ne
          constituent ni une offre commerciale ni un engagement.
        </p>
      </section>
    </div>
  );
}
