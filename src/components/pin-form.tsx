'use client';

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import Image from 'next/image';
import { LockKeyhole } from 'lucide-react';

const LENGTH = 10;
/** Durée pendant laquelle un chiffre reste lisible avant de devenir un point. */
const REVEAL_MS = 750;
const STAGGER_MS = 80;

const empty = () => Array<string>(LENGTH).fill('');
const none = () => Array<boolean>(LENGTH).fill(false);

type Status = 'idle' | 'checking' | 'error' | 'locked' | 'ok' | 'config';

/**
 * Saisie du code à 10 chiffres, façon écran de verrouillage Apple : une case
 * par chiffre, le chiffre s'affiche un instant puis se change en point. Un
 * collage répartit les chiffres dans les cases, un par un.
 */
export function PinForm({
  next,
  minutes,
  configured,
}: {
  next: string;
  minutes: number;
  configured: boolean;
}) {
  const [digits, setDigits] = useState<string[]>(empty);
  const [shown, setShown] = useState<boolean[]>(none);
  const [status, setStatus] = useState<Status>(configured ? 'idle' : 'config');
  const [message, setMessage] = useState('');
  const [wait, setWait] = useState(0);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const timers = useRef<number[]>([]);
  const hideTimers = useRef<number[]>([]);
  const busy = useRef(false);

  const disabled = status === 'checking' || status === 'ok' || wait > 0 || status === 'config';

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);
  useEffect(() => {
    if (configured) inputs.current[0]?.focus();
  }, [configured]);
  // Compte à rebours quand trop d'essais ont été faits.
  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setInterval(() => {
      setWait((value) => {
        if (value <= 1) {
          window.clearInterval(timer);
          setStatus('idle');
          setMessage('');
          window.setTimeout(() => inputs.current[0]?.focus(), 0);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [wait > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const later = (run: () => void, delay: number) => {
    timers.current.push(window.setTimeout(run, delay));
  };

  /** Affiche le chiffre `index` après `delay`, puis le transforme en point. */
  function reveal(index: number, delay = 0) {
    const set = (value: boolean) =>
      setShown((previous) => previous.map((item, i) => (i === index ? value : item)));
    // Un nouveau chiffre dans la même case annule le masquage précédent.
    window.clearTimeout(hideTimers.current[index]);
    // Sans délai, le chiffre apparaît dans le même rendu que la case remplie :
    // sinon le point s'afficherait une fraction de seconde par-dessus le chiffre.
    if (delay === 0) set(true);
    else later(() => set(true), delay);
    hideTimers.current[index] = window.setTimeout(() => set(false), delay + REVEAL_MS);
    timers.current.push(hideTimers.current[index]);
  }

  async function submit(code: string) {
    if (busy.current) return;
    busy.current = true;
    setStatus('checking');
    setMessage('');
    try {
      const response = await fetch('/api/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: code }),
      });
      if (response.ok) {
        setStatus('ok');
        window.location.assign(next);
        return;
      }
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        retryAfter?: number;
        attemptsLeft?: number;
      };
      if (response.status === 503) {
        setStatus('config');
        setMessage('Le code d’accès n’est pas configuré sur ce serveur.');
      } else if (response.status === 429 || (data.retryAfter ?? 0) > 0) {
        setStatus('locked');
        setWait(data.retryAfter ?? 30);
        setMessage('Trop d’essais. Patientez avant de réessayer.');
      } else {
        setStatus('error');
        setMessage(
          data.attemptsLeft
            ? 'Code incorrect. ' + data.attemptsLeft + ' essai(s) avant blocage.'
            : 'Code incorrect.',
        );
      }
      // Les cases se vident après la secousse, prêtes pour un nouvel essai.
      later(() => {
        setDigits(empty());
        setShown(none());
        if (status !== 'config') inputs.current[0]?.focus();
      }, 650);
    } catch {
      setStatus('error');
      setMessage('Connexion impossible. Réessayez.');
    } finally {
      busy.current = false;
    }
  }

  /** Écrit `chars` à partir de la case `start` ; envoie le code dès qu'il est complet. */
  function fill(start: number, chars: string[]) {
    if (!chars.length) return;
    const nextDigits = [...digits];
    chars.forEach((char, offset) => {
      if (start + offset < LENGTH) nextDigits[start + offset] = char;
    });
    setDigits(nextDigits);
    setStatus('idle');
    setMessage('');
    const written = Math.min(chars.length, LENGTH - start);
    for (let offset = 0; offset < written; offset++)
      reveal(start + offset, offset * STAGGER_MS);
    const last = Math.min(start + written, LENGTH - 1);
    inputs.current[last]?.focus();
    if (nextDigits.every(Boolean)) {
      const code = nextDigits.join('');
      // Laisse voir le dernier chiffre avant l'envoi.
      later(() => void submit(code), written * STAGGER_MS + 420);
    }
  }

  function onChange(index: number, value: string) {
    const typed = value.replace(/\D/g, '');
    if (!typed) {
      setDigits((previous) => previous.map((item, i) => (i === index ? '' : item)));
      return;
    }
    // Un chiffre : on le place ; plusieurs (saisie auto, dictée) : on les répartit.
    fill(index, typed.length > 1 ? [...typed].slice(0, LENGTH - index) : [typed.slice(-1)]);
    if (typed.length === 1 && index < LENGTH - 1) inputs.current[index + 1]?.focus();
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      event.preventDefault();
      const target = digits[index] ? index : Math.max(0, index - 1);
      setDigits((previous) => previous.map((item, i) => (i === target ? '' : item)));
      setShown((previous) => previous.map((item, i) => (i === target ? false : item)));
      inputs.current[target]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      inputs.current[Math.max(0, index - 1)]?.focus();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      inputs.current[Math.min(LENGTH - 1, index + 1)]?.focus();
    } else if (event.key === 'Enter' && digits.every(Boolean)) {
      event.preventDefault();
      void submit(digits.join(''));
    }
  }

  function onPaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;
    // Un code complet remplit tout depuis la première case ; sinon on remplit à
    // partir de la case sélectionnée.
    const start = pasted.length >= LENGTH ? 0 : index;
    fill(start, [...pasted].slice(0, LENGTH - start));
  }

  const firstEmpty = digits.findIndex((value) => !value);

  return (
    <main className="pin-screen">
      <div className="pin-glow" aria-hidden="true" />
      <section className="pin-card" aria-labelledby="pin-title">
        <span className="pin-logo" aria-hidden="true">
          <Image src="/images/logo-dark.png" alt="" width={56} height={56} priority unoptimized />
        </span>
        <h1 id="pin-title">Code d’accès</h1>
        <p className="pin-lead">
          Saisissez le code à {LENGTH} chiffres pour ouvrir la maquette.
        </p>
        <div
          className={'pin-slots' + (status === 'error' ? ' is-error' : '')}
          role="group"
          aria-label={'Code PIN à ' + LENGTH + ' chiffres'}
        >
          {digits.map((digit, index) => {
            const filled = !!digit;
            const visible = filled && shown[index];
            return (
              <span
                key={index}
                className={
                  'pin-slot' +
                  (filled ? ' is-filled' : '') +
                  (visible ? ' is-shown' : '') +
                  (index === firstEmpty ? ' is-next' : '')
                }
              >
                <input
                  ref={(element) => {
                    inputs.current[index] = element;
                  }}
                  value={digit}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={LENGTH}
                  disabled={disabled}
                  aria-label={'Chiffre ' + (index + 1) + ' sur ' + LENGTH}
                  aria-invalid={status === 'error' || undefined}
                  data-1p-ignore
                  onFocus={(event) => event.currentTarget.select()}
                  onChange={(event) => onChange(index, event.target.value)}
                  onKeyDown={(event) => onKeyDown(index, event)}
                  onPaste={(event) => onPaste(index, event)}
                />
                <i className="pin-dot" aria-hidden="true" />
              </span>
            );
          })}
        </div>
        <p
          className={'pin-message' + (status === 'error' || status === 'locked' || status === 'config' ? ' is-error' : '')}
          role="status"
          aria-live="polite"
        >
          {status === 'checking'
            ? 'Vérification…'
            : status === 'ok'
              ? 'Accès autorisé'
              : wait > 0
                ? message + ' (' + wait + ' s)'
                : message}
        </p>
        <p className="pin-foot">
          <LockKeyhole size={14} aria-hidden="true" />
          L’accès se verrouille automatiquement toutes les {minutes} minutes.
        </p>
      </section>
    </main>
  );
}
