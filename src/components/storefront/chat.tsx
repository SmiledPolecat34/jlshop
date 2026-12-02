'use client';

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'next/navigation';
import { Bot, MessageCircle, Plus, Send } from 'lucide-react';
import { useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { autoReply, quickQuestions } from '@/commerce/chat';
import { Crumb } from './chrome';

const noop = () => () => {};

/** Heure locale : affichée seulement côté navigateur (évite l'écart serveur). */
export function ChatTime({ at }: { at: string }) {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  if (!mounted) return null;
  const date = new Date(at);
  const sameDay = date.toDateString() === new Date().toDateString();
  return (
    <time dateTime={at}>
      {sameDay
        ? date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
        : date.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          })}
    </time>
  );
}

/**
 * Vrai une fois l'état local relu depuis le navigateur. Avant, toute écriture
 * dans le store écraserait les conversations enregistrées par les valeurs par
 * défaut.
 */
export function useShopHydrated() {
  return useSyncExternalStore(
    (onChange) => useShop.persist.onFinishHydration(onChange),
    () => useShop.persist.hasHydrated(),
    () => false,
  );
}

/** Les conversations restent à jour quand l'admin répond dans un autre onglet. */
export function useChatSync() {
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === 'jlshop-demo-v1') void useShop.persist.rehydrate();
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
}

export function ChatPage({ config }: { config: StoreConfig }) {
  useChatSync();
  const account = useShop((state) =>
    state.accounts.find((item) => item.id === state.session),
  );
  const threadId = useShop((state) => state.chatThread);
  const thread = useShop((state) =>
    state.chats.find((item) => item.id === state.chatThread),
  );
  const startChat = useShop((state) => state.startChat);
  const closeChat = useShop((state) => state.closeChat);
  const postChat = useShop((state) => state.postChat);
  const readChat = useShop((state) => state.readChat);
  const hydrated = useShopHydrated();
  const [typing, setTyping] = useState(false);
  const params = useSearchParams();
  const fromAssistant = params.get('from') === 'assistant';
  const assistantQuestion = fromAssistant ? (params.get('q') ?? '') : '';
  const assistantAnswer = fromAssistant ? (params.get('a') ?? '') : '';
  const [draft, setDraft] = useState(assistantQuestion);
  const [escalating, setEscalating] = useState(!!assistantQuestion);
  const [name, setName] = useState('');
  const log = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (hydrated && threadId) readChat(threadId, 'customer');
  }, [hydrated, threadId, thread?.messages.length, readChat]);
  useEffect(() => {
    log.current?.scrollTo({
      top: log.current.scrollHeight,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }, [thread?.messages.length, typing]);

  function send(text: string) {
    const message = text.trim();
    if (!message) return;
    let id = threadId;
    if (!thread || !id)
      id = startChat(name || account?.displayName || '', account?.email);
    const escalated = escalating && message === assistantQuestion.trim();
    postChat(
      id,
      'customer',
      message,
      false,
      escalated
        ? { fromAssistant: true, context: assistantAnswer || undefined }
        : undefined,
    );
    setEscalating(false);
    setDraft('');
    // Réponse automatique simulée, après un court temps de « saisie ».
    const target = id;
    setTyping(true);
    window.setTimeout(() => {
      useShop
        .getState()
        .postChat(
          target,
          'shop',
          escalated
            ? 'Merci, votre question a bien été transmise à un conseiller de la boutique. Il vous répondra ici dès que possible. (Réponse automatique de démonstration.)'
            : autoReply(message),
          true,
        );
      if (alive.current) setTyping(false);
    }, 1400);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    send(draft);
  }

  const messages = thread?.messages ?? [];
  return (
    <div className="wrap inner-page narrow chat-page">
      <Crumb trail={[['Contactez-nous', '/contact']]}>Chat</Crumb>
      <header className="chat-heading">
        <p className="eyebrow">
          <span /> Aide
        </p>
        <h1>Discuter avec la boutique</h1>
        <p className="chat-status">
          <i aria-hidden="true" /> Conseillers en ligne · conversation de
          démonstration, aucun message n’est envoyé.
        </p>
      </header>
      <section className="chat-card" aria-label="Chat avec la boutique">
        <div className="chat-card-head">
          <span className="chat-avatar" aria-hidden="true">
            <MessageCircle size={18} />
          </span>
          <div>
            <strong>{config.name} · Service client</strong>
            <small>Répond en quelques minutes</small>
          </div>
          {thread && (
            <button
              type="button"
              className="chat-new"
              onClick={() => {
                closeChat();
                setDraft('');
              }}
            >
              <Plus size={15} aria-hidden="true" /> Nouvelle conversation
            </button>
          )}
        </div>
        <div
          className="chat-log"
          ref={log}
          role="log"
          aria-live="polite"
          aria-label={accessibleLabel(config, 'chatLog')}
        >
          {!messages.length && (
            <div className="chat-welcome">
              <strong>Bonjour{account ? ' ' + account.displayName : ''} 👋</strong>
              <p>Une question sur une taille, un flocage ou une commande ?</p>
              <div className="chat-chips">
                {quickQuestions.map((question) => (
                  <button
                    type="button"
                    key={question}
                    onClick={() => send(question)}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((message) => (
            <div
              key={message.id}
              className={'chat-bubble ' + message.author}
            >
              {message.fromAssistant && (
                <span className="chat-escalated">
                  <Bot size={12} aria-hidden="true" /> Transmis depuis {config.assistantName}
                </span>
              )}
              <p>{message.text}</p>
              {message.context && (
                <blockquote className="chat-context">
                  Réponse de {config.assistantName} : {message.context}
                </blockquote>
              )}
              <small>
                {message.author === 'shop'
                  ? message.auto
                    ? 'Boutique · réponse automatique'
                    : 'Boutique'
                  : 'Vous'}{' '}
                · <ChatTime at={message.at} />
              </small>
            </div>
          ))}
          {typing && (
            <div className="chat-bubble shop typing" aria-label="La boutique écrit">
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </div>
          )}
        </div>
        <form className="chat-composer" onSubmit={submit}>
          {escalating && (
            <p className="chat-handoff" role="status">
              <Bot size={15} aria-hidden="true" />
              Votre question vient de {config.assistantName}. Vérifiez-la, complétez-la si
              besoin, puis envoyez-la à la boutique.
            </p>
          )}
          {!thread && !account && (
            <label className="chat-name">
              Votre prénom
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="given-name"
                placeholder="Camille"
              />
            </label>
          )}
          <div className="chat-input-row">
            <label className="visually-hidden" htmlFor="chat-message">
              {accessibleLabel(config, 'chatInput')}
            </label>
            <input
              id="chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Écrivez votre message…"
              autoComplete="off"
              maxLength={500}
            />
            <button className="button dark" disabled={!draft.trim()}>
              <Send size={16} aria-hidden="true" /> Envoyer
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
