'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { MessageSquarePlus, Send } from 'lucide-react';
import { useShop } from '@/commerce/store';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { quickReplies } from '@/commerce/chat';
import { ChatTime, useShopHydrated } from '../storefront/chat';
import { FilterChips, Heading } from './heading';

export function Messages({ config }: { config: StoreConfig }) {
  const hydrated = useShopHydrated();
  const chats = useShop((state) => state.chats);
  const orders = useShop((state) => state.orders);
  const postChat = useShop((state) => state.postChat);
  const readChat = useShop((state) => state.readChat);
  const simulate = useShop((state) => state.simulateCustomerMessage);
  const [picked, setPicked] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [only, setOnly] = useState<'' | 'unread' | 'waiting'>('');
  const [query, setQuery] = useState('');
  const ownReplies = useShop((state) => state.replies);
  const addReply = useShop((state) => state.addReply);
  const removeReply = useShop((state) => state.removeReply);
  const log = useRef<HTMLDivElement>(null);

  const threads = [...chats]
    .filter((thread) => thread.messages.length)
    .sort(
      (a, b) =>
        Date.parse(b.messages[b.messages.length - 1].at) -
        Date.parse(a.messages[a.messages.length - 1].at),
    );
  const current =
    threads.find((thread) => thread.id === picked) ?? threads[0] ?? null;
  const unreadTotal = threads.reduce((sum, item) => sum + item.unreadAdmin, 0);
  const waiting = threads.filter(
    (thread) => thread.messages[thread.messages.length - 1].author === 'customer',
  );
  const unread = threads.filter((thread) => thread.unreadAdmin > 0);
  const needle = query.trim().toLowerCase();
  const listed = (only === 'unread' ? unread : only === 'waiting' ? waiting : threads).filter(
    (thread) =>
      (thread.customer + ' ' + thread.messages.map((item) => item.text).join(' '))
        .toLowerCase()
        .includes(needle),
  );
  const orderCount = current?.email
    ? orders.filter((order) => order.email === current.email).length
    : 0;

  useEffect(() => {
    if (hydrated && current?.unreadAdmin) readChat(current.id, 'admin');
  }, [hydrated, current?.id, current?.unreadAdmin, readChat]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [current?.id, current?.messages.length]);

  function reply(text: string) {
    if (!current || !text.trim()) return;
    postChat(current.id, 'shop', text);
    setDraft('');
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    reply(draft);
  }

  return (
    <>
      <Heading
        title="Messages"
        eyebrow="Service client"
        metrics={[
          { label: 'Conversations', value: threads.length },
          { label: 'Non lus', value: unreadTotal },
          { label: 'En attente de réponse', value: waiting.length },
        ]}
      >
        Répondre aux clients qui écrivent depuis la boutique (simulation).
      </Heading>
      <div className="messages-layout">
        <aside className="panel messages-list">
          <div className="messages-list-head">
            <h2>
              Conversations
              {unreadTotal > 0 && (
                <span className="messages-count">{unreadTotal}</span>
              )}
            </h2>
            <button
              type="button"
              className="button outline messages-simulate"
              onClick={() => {
                setPicked(simulate());
              }}
            >
              <MessageSquarePlus size={15} aria-hidden="true" /> Simuler un
              message
            </button>
          </div>
          <FilterChips
            label="Filtrer les conversations"
            value={only}
            onChange={setOnly}
            options={[
              { value: '', label: 'Toutes', count: threads.length },
              { value: 'unread', label: 'Non lues', count: unread.length },
              { value: 'waiting', label: 'Sans réponse', count: waiting.length },
            ]}
          />
          <label className="visually-hidden" htmlFor="thread-search">
            Rechercher une conversation
          </label>
          <input
            id="thread-search"
            type="search"
            value={query}
            placeholder="Client ou mot du message"
            onChange={(event) => setQuery(event.target.value)}
          />
          <ul aria-label={accessibleLabel(config, 'chatThreads')}>
            {listed.map((thread) => {
              const last = thread.messages[thread.messages.length - 1];
              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    aria-current={current?.id === thread.id ? 'true' : undefined}
                    className={thread.unreadAdmin ? 'is-unread' : undefined}
                    onClick={() => setPicked(thread.id)}
                  >
                    <span className="messages-avatar" aria-hidden="true">
                      {thread.customer.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="messages-preview">
                      <strong>
                        {thread.customer}
                        {thread.unreadAdmin > 0 && (
                          <span className="messages-count">
                            {thread.unreadAdmin}
                            <span className="visually-hidden"> non lu(s)</span>
                          </span>
                        )}
                      </strong>
                      <small>
                        {thread.messages.some((item) => item.fromAssistant) && (
                          <span className="messages-tag">{config.assistantName} · </span>
                        )}
                        {last.author === 'shop' ? 'Vous : ' : ''}
                        {last.text}
                      </small>
                    </span>
                    <span className="messages-time">
                      <ChatTime at={last.at} />
                    </span>
                  </button>
                </li>
              );
            })}
            {!threads.length && (
              <li className="messages-empty">
                Aucune conversation. Simulez un message client pour tester.
              </li>
            )}
          </ul>
        </aside>
        <section className="panel messages-thread" aria-live="polite">
          {current ? (
            <>
              <div className="messages-head">
                <span className="messages-avatar" aria-hidden="true">
                  {current.customer.slice(0, 1).toUpperCase()}
                </span>
                <div className="messages-head-info">
                  <h2>{current.customer}</h2>
                  <small>{current.email ?? 'Visiteur de la boutique'}</small>
                </div>
                {orderCount > 0 && (
                  <span className="status-tag">
                    {orderCount} commande{orderCount > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <div
                className="chat-log messages-log"
                ref={log}
                role="log"
                aria-label={accessibleLabel(config, 'chatLog')}
              >
                {current.messages.map((message) => (
                  <div
                    key={message.id}
                    className={
                      'chat-bubble ' +
                      (message.author === 'shop' ? 'customer' : 'shop')
                    }
                  >
                    {message.fromAssistant && (
                      <span className="chat-escalated">
                        Réponse de {config.assistantName} jugée insuffisante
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
                          ? 'Réponse automatique'
                          : 'Vous'
                        : current.customer}{' '}
                      · <ChatTime at={message.at} />
                    </small>
                  </div>
                ))}
              </div>
              <div className="messages-quick-wrap">
                <span className="messages-quick-label">Réponses rapides</span>
                <div className="chat-chips messages-quick">
                  {[...quickReplies, ...ownReplies].map((text) => (
                    <button
                      type="button"
                      key={text}
                      onClick={() => reply(text)}
                    >
                      {text}
                    </button>
                  ))}
                </div>
              </div>
              <details className="cms-related">
                <summary>Mes réponses rapides ({ownReplies.length})</summary>
                <ul className="admin-queue">
                  {ownReplies.map((text) => (
                    <li key={text}>
                      <span>{text}</span>
                      <button type="button" className="text-link" onClick={() => removeReply(text)}>
                        Retirer <span className="sr-only">{text}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="muted">Écris ta réponse ci-dessous, puis garde-la pour la réutiliser.</p>
                <button
                  type="button"
                  className="button outline"
                  disabled={!draft.trim()}
                  onClick={() => addReply(draft)}
                >
                  Garder comme réponse rapide
                </button>
              </details>
              <form className="chat-composer" onSubmit={submit}>
                <div className="chat-input-row">
                  <label className="visually-hidden" htmlFor="admin-reply">
                    Répondre à {current.customer}
                  </label>
                  <input
                    id="admin-reply"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={'Répondre à ' + current.customer + '…'}
                    autoComplete="off"
                    maxLength={500}
                  />
                  <button className="button dark" disabled={!draft.trim()}>
                    <Send size={16} aria-hidden="true" /> Répondre
                  </button>
                </div>
              </form>
            </>
          ) : (
            <p className="messages-empty">Sélectionnez une conversation.</p>
          )}
        </section>
      </div>
    </>
  );
}
