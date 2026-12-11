'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Palette, Pipette, X } from 'lucide-react';
import { useShop } from '@/commerce/store';
import {
  hexToHsl,
  hexToHsv,
  hexToRgb,
  hslToHex,
  hsvToHex,
  parseHex,
  rgbToHex,
  type Triple,
} from '@/commerce/color-math';
import type { ColorBound } from '@/commerce/color-bounds';

const formats = ['HEX', 'RVB', 'TSL'] as const;
type Format = (typeof formats)[number];

type EyeDropperWindow = Window & {
  EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> };
};

/** Saisie d'un code hexadécimal : validé dès qu'il est complet. */
function HexInput({
  value,
  onChange,
  ...rest
}: {
  value: string;
  onChange: (hex: string) => void;
  id?: string;
  className?: string;
  disabled?: boolean;
  'aria-label'?: string;
}) {
  // Texte en cours de frappe ; `null` : on affiche la couleur réelle.
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      {...rest}
      type="text"
      value={text ?? value}
      maxLength={7}
      spellCheck={false}
      autoComplete="off"
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        setText(event.target.value);
        const hex = parseHex(event.target.value);
        // Le raccourci à trois chiffres n'est appliqué qu'en quittant le champ.
        if (hex && event.target.value.replace('#', '').length === 6) onChange(hex);
      }}
      onBlur={() => {
        const hex = text === null ? null : parseHex(text);
        if (hex && hex !== value) onChange(hex);
        setText(null);
      }}
    />
  );
}

function Channels({
  names,
  limits,
  values,
  onChange,
}: {
  names: string[];
  limits: number[];
  values: Triple;
  onChange: (values: Triple) => void;
}) {
  return names.map((name, index) => (
    <label key={name} className="color-popover-channel">
      <input
        type="number"
        min={0}
        max={limits[index]}
        value={values[index]}
        onChange={(event) => {
          const next = [...values] as Triple;
          next[index] = Math.min(limits[index], Math.max(0, Number(event.target.value) || 0));
          onChange(next);
        }}
      />
      <span>{name}</span>
    </label>
  ));
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

const full = { s0: 0, s1: 1, v0: 0, v1: 1, veil: '', edge: '' };

/**
 * Partie utile de la palette pour la teinte affichée : on la cadre sur la zone
 * autorisée (sinon une fine bande, impossible à viser), puis on voile le reste.
 */
function zoneFor(hue: number, bound?: ColorBound) {
  if (!bound) return full;
  const steps = 100;
  const allowed = (sat: number, value: number) => bound.allows(hsvToHex([hue, sat, value]));
  let s0 = 1, s1 = 0, v0 = 1, v1 = 0;
  for (let i = 0; i <= steps; i += 2)
    for (let j = 0; j <= steps; j += 2)
      if (allowed(i / steps, j / steps)) {
        s0 = Math.min(s0, i / steps);
        s1 = Math.max(s1, i / steps);
        v0 = Math.min(v0, j / steps);
        v1 = Math.max(v1, j / steps);
      }
  if (s1 - s0 < 0.1 || v1 - v0 < 0.1) return full;
  // Frontières haute et basse de chaque colonne, en pourcentage du cadre.
  const columns = Array.from({ length: 41 }, (_, i) => {
    const sat = s0 + ((s1 - s0) * i) / 40;
    const inside: number[] = [];
    for (let j = 0; j <= steps; j++)
      if (allowed(sat, v1 - ((v1 - v0) * j) / steps)) inside.push(j);
    return {
      x: i * 2.5,
      top: inside.length ? inside[0] : steps,
      bottom: inside.length ? inside[inside.length - 1] : steps,
    };
  });
  const line = (key: 'top' | 'bottom') =>
    columns.map((column) => `L${column.x} ${column[key]}`).join('');
  const veil =
    `M0 0${line('top')}L100 0z` + `M0 100${line('bottom')}L100 100z`;
  const edge = (['top', 'bottom'] as const)
    .filter((key) => columns.some((column) => column[key] > 0 && column[key] < steps))
    .map((key) => 'M' + line(key).slice(1))
    .join('');
  return { s0, s1, v0, v1, veil, edge };
}

/** Position d'un dégradé couvrant 0 → 1 quand le cadre n'en montre qu'une partie. */
const offset = (start: number, span: number) =>
  span >= 0.999 ? '0%' : (start / (1 - span)) * 100 + '%';

function Popover({
  label,
  value,
  anchor,
  bound,
  onChange,
  onClose,
}: {
  label: string;
  value: string;
  anchor: HTMLElement;
  bound?: ColorBound;
  onChange: (hex: string) => void;
  onClose: (restoreFocus: boolean) => void;
}) {
  const config = useShop((state) => state.config);
  const popover = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<Format>('HEX');
  // La teinte est gardée à part : elle se perdrait sur un gris ou un noir.
  const [picked, setPicked] = useState(() => ({ hex: value, hsv: hexToHsv(value) }));
  const hsv = picked.hex === value ? picked.hsv : hexToHsv(value);
  const [h, s, v] = hsv;
  const zone = zoneFor(h, bound);
  const across = zone.s1 - zone.s0;
  const down = zone.v1 - zone.v0;

  const pickHsv = (next: Triple) => {
    const wanted = hsvToHex(next);
    const hex = bound ? bound.fit(wanted) : wanted;
    // Hors zone, le curseur s'arrête sur la frontière sans changer de teinte.
    const fitted = hexToHsv(hex);
    setPicked({ hex, hsv: hex === wanted ? next : [next[0], fitted[1], fitted[2]] });
    onChange(hex);
  };

  useLayoutEffect(() => {
    const place = () => {
      const element = popover.current;
      if (!element) return;
      const from = anchor.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = element;
      const left = Math.max(8, Math.min(from.left, window.innerWidth - width - 8));
      const below = from.bottom + 8;
      const top =
        below + height <= window.innerHeight - 8
          ? below
          : Math.max(8, Math.min(from.top - height - 8, window.innerHeight - height - 8));
      element.style.left = left + 'px';
      element.style.top = top + 'px';
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [anchor, format]);

  useEffect(() => {
    area.current?.focus({ preventScroll: true });
    const outside = (event: Event) => {
      const target = event.target as Node;
      if (!popover.current?.contains(target) && !anchor.contains(target)) onClose(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
    // Branché une seule fois à l'ouverture.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function keys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose(true);
    }
    if (event.key !== 'Tab') return;
    const items = popover.current!.querySelectorAll<HTMLElement>('button, input, [tabindex="0"]');
    if (document.activeElement === items[event.shiftKey ? 0 : items.length - 1]) {
      event.preventDefault();
      onClose(true);
    }
  }

  function drag(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    pickHsv([
      h,
      zone.s0 + clamp((event.clientX - box.left) / box.width) * across,
      zone.v1 - clamp((event.clientY - box.top) / box.height) * down,
    ]);
  }

  function arrows(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 0.1 : 0.01;
    const move: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const delta = move[event.key];
    if (!delta) return;
    event.preventDefault();
    pickHsv([h, clamp(s + delta[0] * across), clamp(v + delta[1] * down)]);
  }

  const proposed = [
    ...new Set(
      [
        config.primary,
        config.accent,
        config.text,
        config.muted,
        '#101a32',
        '#283e91',
        '#3d7fad',
        '#e8eaf0',
        '#ffffff',
        '#000000',
      ].map((hex) => hex.toLowerCase()),
    ),
  ];
  const swatches = bound ? proposed.filter((hex) => bound.allows(hex)) : proposed;
  const dropper = (window as EyeDropperWindow).EyeDropper;

  return (
    <div
      ref={popover}
      className="color-popover"
      role="dialog"
      aria-label={'Palette : ' + label}
      onKeyDown={keys}
    >
      <div className="color-popover-head">
        <span className="color-popover-preview" style={{ background: value }} aria-hidden="true" />
        <div>
          <strong>{label}</strong>
          <small>{value.toUpperCase()}</small>
        </div>
        <button type="button" aria-label="Fermer la palette" onClick={() => onClose(true)}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div
        ref={area}
        className="color-area"
        style={{
          backgroundColor: `hsl(${h} 100% 50%)`,
          backgroundSize: `100% ${100 / down}%, ${100 / across}% 100%`,
          backgroundPosition: `0 ${offset(1 - zone.v1, down)}, ${offset(zone.s0, across)} 0`,
        }}
        role="slider"
        tabIndex={0}
        aria-label="Saturation et luminosité (flèches du clavier)"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(s * 100)}
        aria-valuetext={`Saturation ${Math.round(s * 100)} %, luminosité ${Math.round(v * 100)} %`}
        onKeyDown={arrows}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          drag(event);
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) drag(event);
        }}
      >
        {zone.veil && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path className="color-area-veil" d={zone.veil} />
            <path className="color-area-edge" d={zone.edge} />
          </svg>
        )}
        <span
          style={{
            left: clamp((s - zone.s0) / across) * 100 + '%',
            top: clamp((zone.v1 - v) / down) * 100 + '%',
            background: value,
          }}
        />
      </div>
      {bound && <p className="color-popover-hint">{bound.hint}</p>}
      <div className="color-popover-row">
        {dropper && (
          <button
            type="button"
            className="color-dropper"
            aria-label="Prélever une couleur à l’écran"
            onClick={async () => {
              try {
                const hex = parseHex((await new dropper().open()).sRGBHex);
                if (hex) onChange(hex);
              } catch {
                // Prélèvement annulé.
              }
            }}
          >
            <Pipette size={16} aria-hidden="true" />
          </button>
        )}
        <input
          type="range"
          className="color-hue"
          min={0}
          max={359}
          value={Math.round(h)}
          aria-label="Teinte"
          onChange={(event) => pickHsv([Number(event.target.value), s, v])}
        />
      </div>
      <div className="color-formats" role="group" aria-label="Format de saisie">
        {formats.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={format === name}
            onClick={() => setFormat(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="color-popover-fields">
        {format === 'HEX' ? (
          <label className="color-popover-channel is-hex">
            <HexInput value={value} onChange={onChange} />
            <span>Code hexadécimal</span>
          </label>
        ) : format === 'RVB' ? (
          <Channels
            names={['Rouge', 'Vert', 'Bleu']}
            limits={[255, 255, 255]}
            values={hexToRgb(value)}
            onChange={(next) => onChange(rgbToHex(next))}
          />
        ) : (
          <Channels
            names={['Teinte', 'Saturation', 'Lumière']}
            limits={[360, 100, 100]}
            values={hexToHsl(value)}
            onChange={(next) => onChange(hslToHex(next))}
          />
        )}
      </div>
      <div className="color-swatches" role="group" aria-label="Couleurs de la boutique">
        {swatches.map((hex) => (
          <button
            key={hex}
            type="button"
            aria-label={'Choisir ' + hex.toUpperCase()}
            aria-pressed={hex === value.toLowerCase()}
            style={{ background: hex }}
            onClick={() => onChange(hex)}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Champ de couleur aux couleurs du site : pastille qui ouvre la palette et code
 * hexadécimal modifiable. À placer dans un conteneur en grille (libellé + champ).
 */
export function ColorField({
  label,
  value,
  onChange,
  disabled = false,
  bound,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  disabled?: boolean;
  /** Limite les couleurs proposées (fonds clairs ou foncés, texte lisible). */
  bound?: ColorBound;
}) {
  const commit = (hex: string) => onChange(bound ? bound.fit(hex) : hex);
  const id = useId();
  const control = useRef<HTMLDivElement>(null);
  const swatch = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div ref={control} className={'color-control' + (disabled ? ' is-disabled' : '')}>
        <button
          ref={swatch}
          type="button"
          className="color-control-swatch"
          style={{ background: value }}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={!!anchor}
          aria-label={'Ouvrir la palette : ' + label}
          onClick={() => setAnchor(anchor ? null : control.current)}
        />
        <HexInput
          id={id}
          className="color-control-hex"
          value={value.toLowerCase()}
          disabled={disabled}
          onChange={commit}
        />
        <Palette size={16} className="color-control-icon" aria-hidden="true" />
      </div>
      {anchor &&
        !disabled &&
        createPortal(
          <Popover
            label={label}
            value={value.toLowerCase()}
            anchor={anchor}
            bound={bound}
            onChange={commit}
            onClose={(restoreFocus) => {
              setAnchor(null);
              if (restoreFocus) swatch.current?.focus();
            }}
          />,
          document.body,
        )}
    </>
  );
}
