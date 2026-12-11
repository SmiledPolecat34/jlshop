'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ChevronRight,
  CircleHelp,
  Eye,
  EyeOff,
  Home,
  LogOut,
  MapPin,
  Package,
  Truck,
  UserRound,
} from 'lucide-react';
import { useShop } from '@/commerce/store';
import {
  hashPassword,
  minPasswordLength,
  normalizeEmail,
  providerLabels,
  type Account,
  type Address,
  type Provider,
} from '@/commerce/account';
import { euros, total, type Order } from '@/commerce/data';
import type { StoreConfig } from '@/commerce/config';
import { accessibleLabel } from '@/commerce/accessibility';
import { LineOptions } from '../order-options';

function useHydrated() {
  return useSyncExternalStore(
    (onChange) => useShop.persist.onFinishHydration(onChange),
    () => useShop.persist.hasHydrated(),
    () => false,
  );
}

const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function PasswordField({
  name,
  label,
  autoComplete,
  required = true,
}: {
  name: string;
  label: string;
  autoComplete: string;
  required?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const config = useShop((state) => state.config);
  return (
    <label className="field">
      <span>{label}</span>
      <span className="field-control">
        <input
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required={required}
          minLength={required ? minPasswordLength : undefined}
        />
        <button
          type="button"
          className="field-eye"
          aria-label={
            accessibleLabel(config, visible ? 'passwordHide' : 'passwordShow')
          }
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}

function AuthPage({ config }: { config: StoreConfig }) {
  const accounts = useShop((state) => state.accounts);
  const register = useShop((state) => state.register);
  const signIn = useShop((state) => state.signIn);
  const signInWith = useShop((state) => state.signInWith);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const faqAvailable = config.sections.some(
    (section) => section.type === 'faq' && section.enabled,
  );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get('email') ?? '').trim();
    const password = String(data.get('password') ?? '');
    setError('');
    setBusy(true);
    try {
      const passwordHash = await hashPassword(email, password);
      if (mode === 'login') {
        const known = accounts.find(
          (item) =>
            normalizeEmail(item.email) === normalizeEmail(email) &&
            item.passwordHash === passwordHash,
        );
        if (known) signIn(known.id);
        else setError('E-mail ou mot de passe incorrect.');
        return;
      }
      const firstName = String(data.get('firstName') ?? '').trim();
      const lastName = String(data.get('lastName') ?? '').trim();
      const problem = register({
        id: 'compte-' + crypto.randomUUID(),
        email,
        firstName,
        lastName,
        displayName: [firstName, lastName].join(' ').trim(),
        provider: 'site',
        passwordHash,
        createdAt: new Date().toISOString(),
      });
      if (problem) setError(problem);
    } finally {
      setBusy(false);
    }
  }

  const providers: Array<[Exclude<Provider, 'site'>, string]> = [
    ['google', '/images/brands/google.svg'],
    ['apple', '/images/brands/apple.svg'],
  ];

  return (
    <div className="wrap inner-page auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <p className="eyebrow">Mon compte</p>
        <h1 id="auth-title">{mode === 'login' ? 'Connexion' : 'Inscription'}</h1>
        <p className="auth-lead">
          {mode === 'login'
            ? 'Retrouve tes commandes, leur suivi et tes adresses.'
            : 'Crée ton compte pour suivre tes commandes et garder tes adresses.'}
        </p>
        <div className="auth-tabs" role="group" aria-label={accessibleLabel(config, 'accountMode')}>
          {(
            [
              ['login', 'Se connecter'],
              ['register', 'Créer un compte'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => {
                setMode(value);
                setError('');
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="auth-providers">
          {providers.map(([provider, logo]) => (
            <button
              key={provider}
              type="button"
              onClick={() => signInWith(provider)}
            >
              <Image src={logo} alt="" width={18} height={18} unoptimized />
              {mode === 'login' ? 'Continuer avec ' : 'S’inscrire avec '}
              {providerLabels[provider]}
            </button>
          ))}
        </div>
        <p className="auth-or">
          <span>ou avec ton e-mail</span>
        </p>
        <form className="auth-form" onSubmit={submit} noValidate={false}>
          {mode === 'register' && (
            <div className="auth-names">
              <label className="field">
                <span>Prénom</span>
                <input name="firstName" autoComplete="given-name" required />
              </label>
              <label className="field">
                <span>Nom</span>
                <input name="lastName" autoComplete="family-name" required />
              </label>
            </div>
          )}
          <label className="field">
            <span>E-mail</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              inputMode="email"
            />
          </label>
          <PasswordField
            name="password"
            label="Mot de passe"
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
          />
          {mode === 'register' && (
            <small className="field-hint">
              {minPasswordLength} caractères minimum.
            </small>
          )}
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button className="button dark auth-submit" disabled={busy}>
            {mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
          </button>
        </form>
        <p className="auth-note">
          Connexion simulée : les comptes restent enregistrés dans ce navigateur.
          Google et Apple n’échangent aucune donnée réelle.
        </p>
      </section>
      <nav className="auth-links" aria-label={accessibleLabel(config, 'accountHelp')}>
        <Link href="/suivi">
          <Truck size={18} aria-hidden="true" /> Suivre un colis
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
        <Link href={faqAvailable ? '/#questions' : '/guide-des-tailles'}>
          <CircleHelp size={18} aria-hidden="true" /> Aide et contact
          <ChevronRight size={16} aria-hidden="true" />
        </Link>
      </nav>
    </div>
  );
}

const sections = [
  { id: '', label: 'Tableau de bord', icon: Home },
  { id: 'commandes', label: 'Commandes', icon: Package },
  { id: 'adresses', label: 'Adresses', icon: MapPin },
  { id: 'details', label: 'Détails du compte', icon: UserRound },
] as const;

function OrderCard({ order }: { order: Order }) {
  const quantity = order.lines.reduce((sum, line) => sum + line.quantity, 0);
  return (
    <article className="order-card">
      <header>
        <strong>{order.id}</strong>
        <span className="status-pill">{order.status}</span>
      </header>
      <p>
        {dateFormat.format(new Date(order.date))} · {quantity}{' '}
        {quantity > 1 ? 'maillots' : 'maillot'} · {euros(total(order.lines))}
      </p>
      {order.shipping && (
        <p>
          Livraison {order.shipping.carrier} · {order.shipping.label} (
          {order.shipping.days}) ·{' '}
          {order.shipping.cost ? euros(order.shipping.cost) : 'offerte'}
          {order.address &&
            ' — ' +
              order.address.line1 +
              ', ' +
              order.address.postalCode +
              ' ' +
              order.address.city}
        </p>
      )}
      <ul>
        {order.lines.map((line) => (
          <li key={line.key}>
            {line.quantity} × {line.name} · taille {line.size}
            <LineOptions line={line} />
          </li>
        ))}
      </ul>
      <Link href="/suivi">Suivre cette commande</Link>
    </article>
  );
}

function EmptyOrder() {
  return (
    <div className="order-empty">
      <strong>Pas encore de commande</strong>
      <p>Ton premier maillot t’attend.</p>
      <Link className="button dark" href="/catalogue">
        Voir les maillots
      </Link>
    </div>
  );
}

function AddressBlock({
  title,
  address,
  fallbackName,
  onSave,
}: {
  title: string;
  address?: Address;
  fallbackName: string;
  onSave: (address: Address) => void;
}) {
  const [editing, setEditing] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (key: string) => String(data.get(key) ?? '').trim();
    onSave({
      name: read('name'),
      line1: read('line1'),
      postalCode: read('postalCode'),
      city: read('city'),
      phone: read('phone'),
    });
    setEditing(false);
  }
  return (
    <section className="address-block">
      <h2>{title}</h2>
      {editing ? (
        <form className="address-form" onSubmit={submit}>
          <label className="field">
            <span>Nom complet</span>
            <input
              name="name"
              defaultValue={address?.name ?? fallbackName}
              autoComplete="name"
              required
            />
          </label>
          <label className="field">
            <span>Adresse</span>
            <input
              name="line1"
              defaultValue={address?.line1}
              autoComplete="address-line1"
              required
            />
          </label>
          <div className="auth-names">
            <label className="field">
              <span>Code postal</span>
              <input
                name="postalCode"
                defaultValue={address?.postalCode}
                autoComplete="postal-code"
                inputMode="numeric"
                required
              />
            </label>
            <label className="field">
              <span>Ville</span>
              <input
                name="city"
                defaultValue={address?.city}
                autoComplete="address-level2"
                required
              />
            </label>
          </div>
          <label className="field">
            <span>Téléphone</span>
            <input
              name="phone"
              defaultValue={address?.phone}
              autoComplete="tel"
              inputMode="tel"
            />
          </label>
          <div className="address-actions">
            <button className="button dark">Enregistrer</button>
            <button
              type="button"
              className="button outline"
              onClick={() => setEditing(false)}
            >
              Annuler
            </button>
          </div>
        </form>
      ) : address ? (
        <div className="address-card">
          <address>
            {address.name}
            <br />
            {address.line1}
            <br />
            {address.postalCode} {address.city}
            {address.phone && (
              <>
                <br />
                {address.phone}
              </>
            )}
          </address>
          <button
            type="button"
            className="button outline"
            onClick={() => setEditing(true)}
          >
            Modifier
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            className="button outline"
            onClick={() => setEditing(true)}
          >
            Ajouter l’adresse
          </button>
          <p className="address-empty">
            Tu n’as pas encore défini ce type d’adresse.
          </p>
        </>
      )}
    </section>
  );
}

function Details({ account }: { account: Account }) {
  const saveAccount = useShop((state) => state.saveAccount);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const social = account.provider !== 'site';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (key: string) => String(data.get(key) ?? '');
    setError('');
    setSaved(false);
    const email = read('email').trim();
    const patch: Partial<Account> = {
      firstName: read('firstName').trim(),
      lastName: read('lastName').trim(),
      displayName: read('displayName').trim(),
      email,
    };
    const current = read('current');
    const next = read('next');
    if (!social && (current || next || read('confirm'))) {
      if (
        (await hashPassword(account.email, current)) !== account.passwordHash
      )
        return setError('Le mot de passe actuel est incorrect.');
      if (next.length < minPasswordLength)
        return setError(
          `Le nouveau mot de passe doit contenir ${minPasswordLength} caractères minimum.`,
        );
      if (next !== read('confirm'))
        return setError('La confirmation ne correspond pas.');
      patch.passwordHash = await hashPassword(email, next);
    } else if (!social && normalizeEmail(email) !== normalizeEmail(account.email)) {
      return setError(
        'Pour changer d’e-mail, saisis aussi ton mot de passe actuel dans la section ci-dessous.',
      );
    }
    const problem = saveAccount(account.id, patch);
    if (problem) return setError(problem);
    form.reset();
    setSaved(true);
  }

  return (
    <form className="details-form" onSubmit={submit} key={account.id}>
      <div className="auth-names">
        <label className="field">
          <span>Prénom</span>
          <input name="firstName" defaultValue={account.firstName} required />
        </label>
        <label className="field">
          <span>Nom</span>
          <input name="lastName" defaultValue={account.lastName} required />
        </label>
      </div>
      <label className="field">
        <span>Nom affiché</span>
        <input name="displayName" defaultValue={account.displayName} required />
        <small className="field-hint">
          Indique comment ton nom apparaît dans l’espace compte.
        </small>
      </label>
      <label className="field">
        <span>E-mail</span>
        <input
          name="email"
          type="email"
          defaultValue={account.email}
          readOnly={social}
          required
        />
      </label>
      {social ? (
        <p className="auth-note">
          Ce compte est connecté avec {providerLabels[account.provider]} : il
          n’a pas de mot de passe sur la boutique.
        </p>
      ) : (
        <fieldset className="password-fieldset">
          <legend>Changement de mot de passe</legend>
          <PasswordField
            name="current"
            label="Mot de passe actuel (vide pour le conserver)"
            autoComplete="current-password"
            required={false}
          />
          <PasswordField
            name="next"
            label="Nouveau mot de passe"
            autoComplete="new-password"
            required={false}
          />
          <PasswordField
            name="confirm"
            label="Confirmer le nouveau mot de passe"
            autoComplete="new-password"
            required={false}
          />
        </fieldset>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}
      {saved && (
        <p className="notice" role="status">
          Modifications enregistrées.
        </p>
      )}
      <button className="button dark auth-submit">
        Enregistrer les modifications
      </button>
    </form>
  );
}

function AccountArea({
  account,
  section,
  config,
}: {
  account: Account;
  section: string;
  config: StoreConfig;
}) {
  const orders = useShop((state) => state.orders);
  const signOut = useShop((state) => state.signOut);
  const saveAccount = useShop((state) => state.saveAccount);
  const mine = orders.filter(
    (order) => normalizeEmail(order.email) === normalizeEmail(account.email),
  );
  const pieces = mine.reduce(
    (sum, order) =>
      sum + order.lines.reduce((count, line) => count + line.quantity, 0),
    0,
  );
  const faqAvailable = config.sections.some(
    (item) => item.type === 'faq' && item.enabled,
  );
  const current = sections.find((item) => item.id === section);

  return (
    <div className="wrap inner-page account-page">
      <aside className="account-nav" aria-label={accessibleLabel(config, 'accountNavigation')}>
        {sections.map(({ id, label, icon: Icon }) => (
          <Link
            key={id}
            href={'/compte' + (id ? '/' + id : '')}
            aria-current={id === section ? 'page' : undefined}
          >
            <Icon size={18} aria-hidden="true" /> {label}
          </Link>
        ))}
        <button type="button" onClick={signOut}>
          <LogOut size={18} aria-hidden="true" /> Se déconnecter
        </button>
      </aside>
      <div className="account-main">
        {section && (
          <Link className="account-back" href="/compte">
            ← Mon compte
          </Link>
        )}
        <p className="eyebrow">Mon compte</p>
        <h1>
          {section && current
            ? current.label
            : 'Bonjour ' + (account.displayName || account.firstName)}
        </h1>
        <p className="account-who">
          Tu n’es pas {account.displayName || account.email} ?{' '}
          <button type="button" onClick={signOut}>
            Se déconnecter
          </button>
        </p>

        {!section && (
          <>
            <div className="account-stats">
              <p>
                <strong>{mine.length}</strong>
                <span>Commandes</span>
              </p>
              <p>
                <strong>{pieces}</strong>
                <span>Maillots</span>
              </p>
              <p>
                <strong>{new Date(account.createdAt).getUTCFullYear()}</strong>
                <span>Client depuis</span>
              </p>
            </div>
            <h2>Dernière commande</h2>
            {mine.length ? <OrderCard order={mine[0]} /> : <EmptyOrder />}
            <h2 className="desktop-only">Raccourcis</h2>
            <div className="account-shortcuts">
              <Link href="/compte/commandes">
                <Package size={18} aria-hidden="true" />
                <strong>Mes commandes</strong>
                <span>
                  {mine.length
                    ? mine.length + (mine.length > 1 ? ' commandes' : ' commande')
                    : 'Aucune pour l’instant'}
                </span>
              </Link>
              <Link href="/suivi" className="mobile-only">
                <Truck size={18} aria-hidden="true" />
                <strong>Suivre un colis</strong>
                <span>Numéro de commande ou de suivi</span>
              </Link>
              <Link href="/compte/adresses">
                <MapPin size={18} aria-hidden="true" />
                <strong>Adresses</strong>
                <span>Livraison et facturation</span>
              </Link>
              <Link href="/compte/details">
                <UserRound size={18} aria-hidden="true" />
                <strong>
                  <span className="desktop-only">Mon profil</span>
                  <span className="mobile-only">Détails du compte</span>
                </strong>
                <span>Nom, e-mail, mot de passe</span>
              </Link>
              <Link
                href={faqAvailable ? '/#questions' : '/guide-des-tailles'}
                className="mobile-only"
              >
                <CircleHelp size={18} aria-hidden="true" />
                <strong>Aide et contact</strong>
                <span>Questions fréquentes</span>
              </Link>
              <button
                type="button"
                className="mobile-only danger"
                onClick={signOut}
              >
                <LogOut size={18} aria-hidden="true" />
                <strong>Se déconnecter</strong>
              </button>
            </div>
          </>
        )}

        {section === 'commandes' &&
          (mine.length ? (
            <div className="order-list">
              {mine.map((order) => (
                <OrderCard key={order.id} order={order} />
              ))}
            </div>
          ) : (
            <EmptyOrder />
          ))}

        {section === 'adresses' && (
          <>
            <p className="account-lead">
              Ces adresses sont enregistrées dans ce navigateur pour ton compte.
            </p>
            <div className="address-grid">
              <AddressBlock
                title="Adresse de facturation"
                address={account.billing}
                fallbackName={account.displayName}
                onSave={(billing) => saveAccount(account.id, { billing })}
              />
              <AddressBlock
                title="Adresse de livraison"
                address={account.shipping}
                fallbackName={account.displayName}
                onSave={(shipping) => saveAccount(account.id, { shipping })}
              />
            </div>
          </>
        )}

        {section === 'details' && <Details account={account} />}
      </div>
    </div>
  );
}

export function AccountPage({
  path,
  config,
}: {
  path: string;
  config: StoreConfig;
}) {
  const hydrated = useHydrated();
  const account = useShop((state) =>
    state.accounts.find((item) => item.id === state.session),
  );
  if (!hydrated) return <div className="wrap inner-page auth-page" />;
  if (!account) return <AuthPage config={config} />;
  return (
    <AccountArea
      account={account}
      section={path.split('/')[1] ?? ''}
      config={config}
    />
  );
}
