'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowDownRight, ArrowUpRight, Link2, Minus } from 'lucide-react';
import { useShop } from '@/commerce/store';
import { euros } from '@/commerce/data';
import {
  computeStats,
  shopifySources,
  variation,
  type ShopifyAvailability,
  type StatsPeriod,
} from '@/commerce/stats';
import { downloadCsv } from '@/commerce/csv';
import { Heading } from './heading';

const periods: StatsPeriod[] = [7, 30, 90];
const noop = () => () => {};

const availabilityText: Record<ShopifyAvailability, string> = {
  api: 'API Admin',
  reports: 'Analyses (accès à autoriser)',
  none: 'Hors Shopify',
};

const percent = (value: number) =>
  value.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %';

function Delta({ value }: { value: number | null }) {
  if (value === null)
    return (
      <span className="stats-delta is-flat">
        <Minus size={13} aria-hidden="true" /> Pas de période précédente
      </span>
    );
  const up = value > 0.05;
  const down = value < -0.05;
  return (
    <span className={'stats-delta ' + (up ? 'is-up' : down ? 'is-down' : 'is-flat')}>
      {up ? (
        <ArrowUpRight size={13} aria-hidden="true" />
      ) : down ? (
        <ArrowDownRight size={13} aria-hidden="true" />
      ) : (
        <Minus size={13} aria-hidden="true" />
      )}
      {value > 0 ? '+' : ''}
      {value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} % vs période précédente
    </span>
  );
}

function Bars({
  rows,
  format = (value) => String(value),
}: {
  rows: Array<{ label: string; value: number }>;
  format?: (value: number) => string;
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (!rows.length) return <p className="stats-empty">Aucune donnée sur la période.</p>;
  return (
    <ul className="stats-bars">
      {rows.map((row) => (
        <li key={row.label}>
          <span className="stats-bar-label">{row.label}</span>
          <span className="stats-bar-track" aria-hidden="true">
            <i style={{ width: Math.max(4, (row.value / max) * 100) + '%' }} />
          </span>
          <strong>{format(row.value)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function Stats() {
  const orders = useShop((state) => state.orders);
  const [period, setPeriod] = useState<StatsPeriod>(30);
  // La date du jour n'est connue que dans le navigateur (pas au rendu serveur).
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const stats = useMemo(
    () => (mounted ? computeStats(orders, period) : null),
    [mounted, orders, period],
  );

  if (!stats)
    return (
      <>
        <Heading title="Statistiques" eyebrow="Pilotage">
          Chargement des indicateurs…
        </Heading>
      </>
    );

  const { current, previous } = stats;
  const kpis = [
    {
      label: 'Chiffre d’affaires',
      value: euros(current.revenue),
      delta: variation(current.revenue, previous.revenue),
      source: 'Commandes locales',
    },
    {
      label: 'Commandes',
      value: String(current.orders),
      delta: variation(current.orders, previous.orders),
      source: 'Commandes locales',
    },
    {
      label: 'Panier moyen',
      value: euros(current.averageBasket),
      delta: variation(current.averageBasket, previous.averageBasket),
      source: 'Commandes locales',
    },
    {
      label: 'Articles vendus',
      value: String(current.units),
      delta: variation(current.units, previous.units),
      source: 'Commandes locales',
    },
    {
      label: 'Visiteurs',
      value: current.visitors.toLocaleString('fr-FR'),
      delta: variation(current.visitors, previous.visitors),
      source: 'Simulé',
    },
    {
      label: 'Taux de conversion',
      value: percent(current.conversion * 100),
      delta: variation(current.conversion, previous.conversion),
      source: 'Simulé',
    },
  ];

  // Graphique du chiffre d'affaires par jour (SVG, sans dépendance).
  const width = 720;
  const height = 220;
  const pad = { top: 14, right: 8, bottom: 26, left: 8 };
  const max = Math.max(1, ...stats.days.map((day) => day.revenue));
  const slot = (width - pad.left - pad.right) / stats.days.length;
  const barWidth = Math.max(2, slot * 0.72);
  const labelEvery = Math.ceil(stats.days.length / 7);

  return (
    <>
      <Heading
        title="Statistiques"
        eyebrow="Pilotage"
        actions={
          <button
            type="button"
            className="dash-button is-main"
            onClick={() =>
              downloadCsv('statistiques-jlshop-' + period + 'j.csv', [
                ['Indicateur', 'Valeur', 'Source'],
                ...kpis.map((kpi) => [kpi.label, kpi.value, kpi.source]),
              ])
            }
          >
            Exporter en CSV
          </button>
        }
      >
        Ventes et activité de la boutique, prêtes à être alimentées par Shopify.
      </Heading>
      <div className="stats-toolbar">
        <div
          className="stats-periods"
          role="group"
          aria-label="Période analysée"
        >
          {periods.map((value) => (
            <button
              type="button"
              key={value}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {value} jours
            </button>
          ))}
        </div>
        <p className="stats-note" role="note">
          Les ventes viennent des commandes de la boutique locale. Visiteurs et
          conversion sont simulés tant que Shopify n’est pas connecté.
        </p>
      </div>

      <div className="stats-kpis">
        {kpis.map((kpi) => (
          <article className="panel stats-kpi" key={kpi.label}>
            <span className="stats-kpi-label">
              {kpi.label}
              <em className={kpi.source === 'Simulé' ? 'is-sim' : undefined}>
                {kpi.source}
              </em>
            </span>
            <strong>{kpi.value}</strong>
            <Delta value={kpi.delta} />
          </article>
        ))}
      </div>

      <section className="panel stack stats-chart">
        <div className="spread">
          <h2>Chiffre d’affaires par jour</h2>
          <p className="muted">
            {euros(current.revenue)} sur {period} jours
          </p>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={
            'Chiffre d’affaires par jour sur ' +
            period +
            ' jours : total ' +
            euros(current.revenue) +
            ', maximum ' +
            euros(max) +
            ' sur une journée.'
          }
        >
          {[0.25, 0.5, 0.75, 1].map((ratio) => (
            <line
              key={ratio}
              x1={pad.left}
              x2={width - pad.right}
              y1={pad.top + (height - pad.top - pad.bottom) * (1 - ratio)}
              y2={pad.top + (height - pad.top - pad.bottom) * (1 - ratio)}
              className="stats-grid-line"
            />
          ))}
          {stats.days.map((day, index) => {
            const barHeight = ((height - pad.top - pad.bottom) * day.revenue) / max;
            const x = pad.left + index * slot + (slot - barWidth) / 2;
            return (
              <g key={day.day}>
                <rect
                  x={x}
                  y={height - pad.bottom - barHeight}
                  width={barWidth}
                  height={Math.max(day.revenue ? 2 : 0, barHeight)}
                  rx={Math.min(4, barWidth / 2)}
                  className="stats-bar"
                >
                  <title>
                    {new Date(day.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                    {' : '}
                    {euros(day.revenue)} · {day.orders} commande(s)
                  </title>
                </rect>
                {index % labelEvery === 0 && (
                  <text
                    x={x + barWidth / 2}
                    y={height - 8}
                    textAnchor="middle"
                    className="stats-axis"
                  >
                    {new Date(day.day).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        <details className="stats-table">
          <summary>Voir les données du graphique</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Jour</th>
                <th scope="col">Chiffre d’affaires</th>
                <th scope="col">Commandes</th>
                <th scope="col">Visiteurs (simulés)</th>
              </tr>
            </thead>
            <tbody>
              {[...stats.days].reverse().map((day) => (
                <tr key={day.day}>
                  <th scope="row">
                    {new Date(day.day).toLocaleDateString('fr-FR')}
                  </th>
                  <td>{euros(day.revenue)}</td>
                  <td>{day.orders}</td>
                  <td>{day.visitors}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <div className="stats-columns">
        <section className="panel stack">
          <h2>Produits les plus vendus</h2>
          <Bars
            rows={stats.topProducts.map((item) => ({
              label: item.name,
              value: item.revenue,
            }))}
            format={euros}
          />
        </section>
        <section className="panel stack">
          <h2>Statuts des commandes</h2>
          <Bars
            rows={stats.byStatus.map((item) => ({
              label: item.label,
              value: item.count,
            }))}
          />
          <h2>Modes de livraison</h2>
          <Bars
            rows={stats.byShipping.map((item) => ({
              label: item.label,
              value: item.count,
            }))}
          />
        </section>
        <section className="panel stack">
          <h2>
            Sources de trafic <em className="stats-sim">Simulé</em>
          </h2>
          <Bars
            rows={stats.traffic.map((item) => ({
              label: item.label,
              value: item.share * 100,
            }))}
            format={(value) => Math.round(value) + ' %'}
          />
          <h2>Clients récurrents</h2>
          <p className="stats-big">{percent(stats.returningRate * 100)}</p>
          <p className="muted">
            Part des clients ayant commandé plusieurs fois sur la période.
          </p>
        </section>
      </div>

      <section className="panel stack stats-shopify">
        <div className="spread">
          <h2>Connexion Shopify</h2>
          <button type="button" className="button outline" disabled>
            <Link2 size={15} aria-hidden="true" /> Connecter la boutique (bientôt)
          </button>
        </div>
        <p className="muted">
          Voici ce que Shopify peut alimenter ici. Le branchement demandera le
          domaine de la boutique et une application Shopify avec les accès
          lecture aux commandes, produits, clients et rapports. Aucun identifiant
          n’est enregistré dans cette maquette, et la disponibilité exacte des
          analyses dépend du forfait Shopify : elle sera confirmée au branchement.
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Indicateur</th>
              <th scope="col">Source Shopify</th>
              <th scope="col">Disponibilité</th>
            </tr>
          </thead>
          <tbody>
            {shopifySources.map((row) => (
              <tr key={row.metric}>
                <th scope="row">{row.metric}</th>
                <td>{row.source}</td>
                <td>
                  <span className={'stats-avail is-' + row.status}>
                    {availabilityText[row.status]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
