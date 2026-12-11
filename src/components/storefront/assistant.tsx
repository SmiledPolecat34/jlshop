'use client';

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bot,
  MessageCircle,
  Send,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { StoreConfig } from '@/commerce/config';
import type { Product } from '@/commerce/data';
import {
  answerQuestion,
  assistantGreeting,
  assistantSuggestions,
  escalationHref,
  type AssistantLink,
} from '@/commerce/assistant';

type Turn =
  | { id: number; role: 'user'; text: string }
  | {
      id: number;
      role: 'bot';
      text: string;
      links: AssistantLink[];
      confident: boolean;
      question: string;
      rating?: 'up' | 'down';
    };

/**
 * Assistant de la boutique, flottant sur toutes les pages. Il répond depuis le
 * contenu du site ; si la réponse ne convient pas (ou s'il n'en a pas), un lien
 * mène au chat avec la boutique, avec la question déjà reprise.
 */
export function Assistant({
  config,
  items,
}: {
  config: StoreConfig;
  items: Product[];
}) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const [tucked, setTucked] = useState(false);
  const [lift, setLift] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const counter = useRef(0);
  const name = config.assistantName;
  // Libellés personnalisés dans le CMS, sinon ils suivent le nom de l'assistant.
  const label = (key: string, fallback: string) =>
    config.accessibility?.[key]?.trim() || fallback;

  useEffect(() => {
    if (open) input.current?.focus({ preventScroll: true });
  }, [open]);
  // Arrivé au pied de page, le bouton se bloque entre le bandeau « Une
  // question ? » et ce qui se trouve dessous (titre de la newsletter, liens),
  // au lieu de recouvrir les textes du bas de page.
  useEffect(() => {
    const button = launcher.current;
    const view = button?.ownerDocument.defaultView;
    if (!button || !view) return;
    const doc = button.ownerDocument;
    let frame = 0;
    const update = () => {
      frame = 0;
      const own = button.getBoundingClientRect();
      // Haut du premier bloc du pied de page situé sous le bouton.
      const tops = [...doc.querySelectorAll('.footer-grid > *')]
        .map((block) => block.getBoundingClientRect())
        .filter((box) => box.right > own.left && box.left < own.right)
        .map((box) => box.top);
      if (!tops.length) return setLift(0);
      const band = doc.querySelector('.footer-reassure');
      const height = button.offsetHeight;
      const viewport = view.innerHeight;
      const belowTop = Math.min(...tops);
      const bandBottom = band ? band.getBoundingClientRect().bottom : -Infinity;
      const space = belowTop - bandBottom;
      // Distances égales au-dessus et au-dessous quand la place le permet.
      const gap = space > height + 8 ? (space - height) / 2 : 4;
      const natural = viewport - 18;
      const target = belowTop - gap;
      const next = natural > target ? natural - target : 0;
      setLift(Math.round(Math.min(next, viewport - height - 24)));
    };
    const schedule = () => {
      if (!frame) frame = view.requestAnimationFrame(update);
    };
    view.addEventListener('scroll', schedule, { passive: true });
    view.addEventListener('resize', schedule);
    schedule();
    return () => {
      if (frame) view.cancelAnimationFrame(frame);
      view.removeEventListener('scroll', schedule);
      view.removeEventListener('resize', schedule);
    };
  }, []);
  // Sur mobile, le bouton se range pendant la lecture (défilement vers le bas)
  // pour ne rien cacher, et revient dès qu'on remonte.
  useEffect(() => {
    const view = launcher.current?.ownerDocument.defaultView;
    if (!view) return;
    let last = view.scrollY;
    const onScroll = () => {
      const y = view.scrollY;
      const small = view.matchMedia('(max-width: 760px)').matches;
      if (!small || y < 120) setTucked(false);
      else if (y > last + 8) setTucked(true);
      else if (y < last - 8) setTucked(false);
      last = y;
    };
    view.addEventListener('scroll', onScroll, { passive: true });
    return () => view.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    log.current?.scrollTo({
      top: log.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }, [turns.length, thinking]);

  function ask(question: string) {
    const text = question.trim();
    if (!text || thinking) return;
    const userId = ++counter.current;
    setTurns((previous) => [...previous, { id: userId, role: 'user', text }]);
    setDraft('');
    setThinking(true);
    // Court délai : la réponse est calculée sur place, pas par un serveur.
    window.setTimeout(() => {
      const answer = answerQuestion(text, config, items);
      setTurns((previous) => [
        ...previous,
        {
          id: ++counter.current,
          role: 'bot',
          text: answer.text,
          links: answer.links,
          confident: answer.confident,
          question: text,
        },
      ]);
      setThinking(false);
    }, 450);
  }
  function rate(id: number, rating: 'up' | 'down') {
    setTurns((previous) =>
      previous.map((turn) =>
        turn.role === 'bot' && turn.id === id ? { ...turn, rating } : turn,
      ),
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(draft);
  }
  function close() {
    setOpen(false);
    launcher.current?.focus({ preventScroll: true });
  }

  return (
    <div
      className={'assistant' + (tucked && !open ? ' is-tucked' : '')}
      style={
        !open && lift
          ? ({ '--assistant-lift': lift + 'px' } as CSSProperties)
          : undefined
      }
    >
      {open && (
        <section
          className="assistant-panel"
          role="dialog"
          aria-label={label('assistantPanel', name + ', l’assistant de la boutique')}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              close();
            }
          }}
        >
          <header>
            <span className="assistant-icon" aria-hidden="true">
              <Bot size={18} />
            </span>
            <div>
              <strong>{name}</strong>
              <small>Assistant {config.name} · répond depuis le site</small>
            </div>
            <button
              type="button"
              className="assistant-close"
              aria-label={label('assistantClose', 'Fermer ' + name)}
              onClick={close}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </header>
          <div
            className="assistant-log"
            ref={log}
            role="log"
            aria-live="polite"
            aria-label={label('assistantLog', 'Conversation avec ' + name)}
          >
            <div className="assistant-msg bot">
              <p>{assistantGreeting(name)}</p>
            </div>
            {!turns.length && (
              <div className="chat-chips assistant-suggestions">
                {assistantSuggestions.map((suggestion) => (
                  <button
                    type="button"
                    key={suggestion}
                    onClick={() => ask(suggestion)}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            {turns.map((turn) =>
              turn.role === 'user' ? (
                <div key={turn.id} className="assistant-msg user">
                  <p>{turn.text}</p>
                </div>
              ) : (
                <div key={turn.id} className="assistant-msg bot">
                  <p>{turn.text}</p>
                  {turn.links.length > 0 && (
                    <div className="assistant-links">
                      {turn.links.map((link) => (
                        <Link
                          key={link.href + link.label}
                          href={link.href}
                          onClick={close}
                        >
                          {link.label}
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                  {turn.confident && !turn.rating && (
                    <div
                      className="assistant-rate"
                      role="group"
                      aria-label="Cette réponse vous a-t-elle aidé ?"
                    >
                      <span>Utile ?</span>
                      <button
                        type="button"
                        aria-label="Oui, la réponse m’a aidé"
                        onClick={() => rate(turn.id, 'up')}
                      >
                        <ThumbsUp size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        aria-label="Non, la réponse ne me convient pas"
                        onClick={() => rate(turn.id, 'down')}
                      >
                        <ThumbsDown size={14} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  {turn.rating === 'up' && (
                    <small className="assistant-thanks">
                      Merci pour votre retour !
                    </small>
                  )}
                  {(!turn.confident || turn.rating === 'down') && (
                    <Link
                      className="assistant-escalate"
                      href={escalationHref(turn.question, turn.text)}
                      onClick={close}
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                      Envoyer ma question à la boutique
                    </Link>
                  )}
                </div>
              ),
            )}
            {thinking && (
              <div
                className="assistant-msg bot typing"
                aria-label={name + ' réfléchit'}
              >
                <span aria-hidden="true" />
                <span aria-hidden="true" />
                <span aria-hidden="true" />
              </div>
            )}
          </div>
          <form onSubmit={submit} className="assistant-form">
            <label className="visually-hidden" htmlFor="assistant-question">
              {label('assistantInput', 'Votre question pour ' + name)}
            </label>
            <input
              id="assistant-question"
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Posez votre question…"
              autoComplete="off"
              maxLength={300}
            />
            <button
              className="assistant-send"
              disabled={!draft.trim() || thinking}
              aria-label="Envoyer la question"
            >
              <Send size={16} aria-hidden="true" />
            </button>
          </form>
          <footer>
            Une question sans réponse ?{' '}
            <Link href="/chat" onClick={close}>
              Parler à un conseiller
            </Link>
          </footer>
        </section>
      )}
      <button
        type="button"
        ref={launcher}
        className="assistant-launcher"
        aria-expanded={open}
        aria-label={label('assistantOpen', 'Ouvrir ' + name + ', l’assistant de la boutique')}
        onClick={() => (open ? close() : setOpen(true))}
      >
        {open ? (
          <X size={22} aria-hidden="true" />
        ) : (
          <Bot size={22} aria-hidden="true" />
        )}
        <span>{open ? 'Fermer' : name}</span>
      </button>
    </div>
  );
}
