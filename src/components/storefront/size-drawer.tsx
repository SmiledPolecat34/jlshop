'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { kidsSizeChart, sizeChart } from '@/commerce/store-content';
import { ShopDialog } from './overlays';
import { useShop } from '@/commerce/store';
import { accessibleLabel } from '@/commerce/accessibility';

/**
 * Estimation indicative : on retient la plus grande des deux tailles
 * suggérées par la hauteur et par le poids (« en cas de doute, la taille
 * au-dessus »).
 */
export function adviseSize(height: number, weight: number) {
  const byHeight = Math.round((height - 165) / 5);
  const byWeight = weight < 65 ? 0 : Math.floor((weight - 65) / 8) + 1;
  const index = Math.min(
    sizeChart.length - 1,
    Math.max(0, byHeight, byWeight),
  );
  return sizeChart[index].size;
}

function Measure({
  id,
  label,
  unit,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const config = useShop((state) => state.config);
  return (
    <div className="measure">
      <div className="measure-head">
        <label htmlFor={id}>{label}</label>
        <output htmlFor={id}>
          {value}
          <small>{unit}</small>
        </output>
      </div>
      <div className="measure-row">
        <button
          type="button"
          aria-label={accessibleLabel(config, 'sizeDecrease') + ' : ' + label.toLowerCase()}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <button
          type="button"
          aria-label={accessibleLabel(config, 'sizeIncrease') + ' : ' + label.toLowerCase()}
          onClick={() => onChange(Math.min(max, value + 1))}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const fits = {
  classic: {
    label: 'Coupe classique',
    note: 'Coupe ample et confortable. Référez-vous à votre hauteur ; en cas de doute, prenez la taille au-dessus.',
  },
  fitted: {
    label: 'Coupe ajustée',
    note: 'Coupe ajustée près du corps. Prenez une taille au-dessus si vous hésitez.',
  },
} as const;

export function SizeDrawer({
  kids,
  initialTab,
  available,
  close,
  onPick,
}: {
  kids: boolean;
  initialTab: 'advisor' | 'table';
  available: string[];
  close: () => void;
  onPick: (size: string) => void;
}) {
  const config = useShop((state) => state.config);
  const [tab, setTab] = useState(kids ? 'table' : initialTab);
  const [fit, setFit] = useState<keyof typeof fits>('classic');
  const [height, setHeight] = useState(175);
  const [weight, setWeight] = useState(72);
  const [touched, setTouched] = useState(false);
  const advice = adviseSize(height, weight);
  const usable = available.includes(advice);

  return (
    <ShopDialog
      id="size-guide"
      kicker="Guide des tailles"
      title="Trouvez la taille"
      mode="drawer"
      close={close}
    >
      {!kids && (
        <div className="seg" role="group" aria-label={accessibleLabel(config, 'sizeMode')}>
          {(
            [
              ['advisor', 'Me conseiller'],
              ['table', 'Tableau'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {tab === 'advisor' && !kids && (
        <>
          <Measure
            id="measure-height"
            label="Votre taille"
            unit="cm"
            value={height}
            min={140}
            max={210}
            onChange={(value) => {
              setHeight(value);
              setTouched(true);
            }}
          />
          <Measure
            id="measure-weight"
            label="Votre poids"
            unit="kg"
            value={weight}
            min={35}
            max={140}
            onChange={(value) => {
              setWeight(value);
              setTouched(true);
            }}
          />
          <p className="advisor-note">
            Calculé pour la <b>coupe classique</b>. Estimation indicative.
          </p>
          <div
            className={'advisor-result' + (touched ? ' ready' : '')}
            role="status"
          >
            <span className="advisor-badge">{touched ? advice : '?'}</span>
            <div>
              <strong>
                {touched
                  ? 'Taille conseillée : ' + advice
                  : 'Réglez votre taille et votre poids'}
              </strong>
              <small>
                {touched
                  ? usable
                    ? 'Pour ' + height + ' cm et ' + weight + ' kg.'
                    : 'Cette taille n’existe pas pour ce maillot.'
                  : 'La taille s’affiche ici tout de suite.'}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="button dark size-cta"
            disabled={!touched || !usable}
            onClick={() => {
              onPick(advice);
              close();
            }}
          >
            {touched ? 'Choisir la taille ' + advice : 'Réglez les mesures'}
          </button>
        </>
      )}

      {tab === 'table' && !kids && (
        <>
          <div className="seg small" role="group" aria-label={accessibleLabel(config, 'sizeFit')}>
            {(Object.keys(fits) as Array<keyof typeof fits>).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={fit === key}
                onClick={() => setFit(key)}
              >
                {fits[key].label}
              </button>
            ))}
          </div>
          <p className="advisor-note">{fits[fit].note}</p>
          <div className="size-table">
            <table>
              <caption className="sr-only">
                Tailles adultes, {fits[fit].label.toLowerCase()}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Taille</th>
                  <th scope="col">Hauteur</th>
                  <th scope="col">Poitrine</th>
                </tr>
              </thead>
              <tbody>
                {sizeChart.map((row) => (
                  <tr key={row.size}>
                    <th scope="row">{row.size}</th>
                    <td>{row.height}</td>
                    <td>{fit === 'classic' ? row.chest : row.fitted} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="advisor-note">
            Marge d’erreur manuelle de 1 à 3 cm possible.
          </p>
        </>
      )}

      {kids && (
        <>
          <p className="advisor-note">
            Choisis selon la hauteur de l’enfant ; en cas de doute, prends la
            taille au-dessus.
          </p>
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
        </>
      )}
    </ShopDialog>
  );
}
