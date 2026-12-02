'use client';

import { useState, type FormEvent } from 'react';
import { Copy, Download, ExternalLink, GitBranch, Lock, X } from 'lucide-react';
import { useShop, type CmsLogKind } from '@/commerce/store';
import { cmsSchema, siteThemes, sitePlans, type StoreConfig } from '@/commerce/config';
import { adminModules, applyPlan, buildManifest, planDetails, repoName } from '@/commerce/cms-manifest';
import { Heading } from './heading';

const logLabels: Record<CmsLogKind, string> = {
  enabled: 'CMS activé chez le client',
  disabled: 'CMS désactivé chez le client',
  request: 'Demande d’activation du client',
  manifest: 'Manifeste exporté',
  settings: 'Informations de mise en ligne enregistrées',
};

/** Demandes du client reçues depuis la dernière activation ou désactivation (la plus récente d'abord). */
function openRequests(log: Array<{ kind: CmsLogKind; at: string }>) {
  const found: string[] = [];
  for (const entry of log) {
    if (entry.kind === 'enabled' || entry.kind === 'disabled') break;
    if (entry.kind === 'request') found.push(entry.at);
  }
  return found;
}

const dateTime = (value: string) =>
  new Date(value).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });

/** Écrit dans la configuration la plus récente, sans écraser un autre onglet de réglages. */
function updateCms(patch: Partial<StoreConfig['cms']>) {
  const { config, saveConfig } = useShop.getState();
  saveConfig({ ...config, cms: { ...config.cms, ...patch } });
}

export function CmsAccess({ config }: { config: StoreConfig }) {
  const log = useShop((state) => state.cmsLog);
  const logCms = useShop((state) => state.logCms);
  const { clientAccess } = config.cms;
  const modules = adminModules(config);
  const requests = openRequests(log).length;

  function toggle(enabled: boolean) {
    updateCms({ clientAccess: enabled });
    logCms(enabled ? 'enabled' : 'disabled', enabled
      ? 'Les écrans de gestion sont de nouveau accessibles.'
      : 'Les écrans de gestion sont verrouillés pour le client.');
  }

  function download() {
    const manifest = buildManifest(config);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(manifest, null, 2) + '\n'], { type: 'application/json' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cms-manifest.json';
    link.click();
    URL.revokeObjectURL(url);
    logCms('manifest', manifest.adminPages.length + ' pages d’administration dans le manifeste.');
  }

  return (
    <>
      <Heading title="Accès CMS">
        Activez le CMS du client, renseignez la mise en ligne et préparez les pages
        d’administration à générer. Simulation locale : aucun dépôt ni droit GitHub n’est
        créé ou modifié.
      </Heading>
      <div className="cms-access-grid">
        <div className="cms-access-column">
        <article className="panel stack">
          <h2>Type de site</h2>
          <fieldset className="cms-choice-group">
            <legend>Thème du site</legend>
            <div className="cms-choices">
              {(Object.keys(siteThemes) as Array<keyof typeof siteThemes>).map((key) => (
                <label key={key} className="cms-choice">
                  <input
                    type="radio"
                    name="site-theme"
                    checked={config.cms.theme === key}
                    onChange={() => {
                      updateCms({ theme: key });
                      logCms('settings', 'Thème : ' + siteThemes[key] + '.');
                    }}
                  />
                  <span>{siteThemes[key]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="cms-choice-group">
            <legend>Formule</legend>
            <div className="cms-choices cms-plans">
              {sitePlans.map((plan) => (
                <label key={plan} className="cms-choice">
                  <input
                    type="radio"
                    name="site-plan"
                    checked={config.cms.plan === plan}
                    onChange={() => {
                      updateCms(applyPlan(plan));
                      logCms('settings', 'Formule ' + planDetails[plan].label + ' : ' + planDetails[plan].summary);
                    }}
                  />
                  <span>{planDetails[plan].label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="muted" role="status">
            {planDetails[config.cms.plan].summary} Les pages ci-dessous se règlent
            automatiquement, vous pouvez ensuite les ajuster.
          </p>
        </article>

        <article className="panel stack">
          <h2>CMS du client</h2>
          <label className="check cms-switch">
            <input
              type="checkbox"
              role="switch"
              checked={clientAccess}
              onChange={(event) => toggle(event.target.checked)}
            />
            <span>
              <strong>Activer le CMS chez le client</strong>
              <small>
                {clientAccess
                  ? 'Le client gère sa boutique depuis /admin.'
                  : 'Le client voit un écran verrouillé et peut demander l’activation.'}
              </small>
            </span>
          </label>
          <p className="muted" role="status">
            {clientAccess
              ? 'Statut : actif.'
              : 'Statut : désactivé' +
                (requests ? ' · ' + requests + ' demande(s) du client.' : '.')}
          </p>
        </article>

        <article className="panel stack">
          <h2>Pages du CMS à inclure</h2>
          <p className="muted">
            Cochez les pages accessibles au client. Les choix sont enregistrés automatiquement.
          </p>
          <ul className="cms-modules">
            {modules.map((module) => (
              <li key={module.path} data-enabled={module.enabled}>
                <label className="check cms-module-choice">
                  <input
                    type="checkbox"
                    checked={module.enabled}
                    disabled={!module.available}
                    onChange={(event) => {
                      const cms = useShop.getState().config.cms;
                      updateCms({ pages: { ...cms.pages, [module.path]: event.target.checked } });
                    }}
                  />
                  <span>{module.label}{!module.available && <small>Activez la fonctionnalité dans Configuration boutique.</small>}</span>
                </label>
              </li>
            ))}
          </ul>
          <button type="button" className="button dark" onClick={download}>
            <Download size={16} aria-hidden="true" /> Télécharger le manifeste
          </button>
        </article>
        </div>

        <div className="cms-access-column">
        <DeploymentForm key={JSON.stringify([config.cms.siteUrl, config.cms.repoUrl, config.cms.collaborators])} config={config} />
        <article className="panel stack">
          <h2>Retours</h2>
          {log.length === 0 ? (
            <p className="muted">Aucun événement pour le moment.</p>
          ) : (
            <ol className="cms-log">
              {log.map((entry) => (
                <li key={entry.id} data-kind={entry.kind}>
                  <strong>{logLabels[entry.kind]}</strong>
                  <time dateTime={entry.at}>{dateTime(entry.at)}</time>
                  <span className="muted">{entry.note}</span>
                </li>
              ))}
            </ol>
          )}
        </article>
        </div>
      </div>
    </>
  );
}

function DeploymentForm({ config }: { config: StoreConfig }) {
  const logCms = useShop((state) => state.logCms);
  const [siteUrl, setSiteUrl] = useState(config.cms.siteUrl);
  const [repoUrl, setRepoUrl] = useState(config.cms.repoUrl);
  const [collaborators, setCollaborators] = useState(config.cms.collaborators);
  const [newUser, setNewUser] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const adminUrl = siteUrl.replace(/\/+$/, '') + '/admin';

  function addCollaborator() {
    const user = newUser.trim().replace(/^@/, '');
    const parsed = cmsSchema.shape.collaborators.safeParse([user]);
    if (!parsed.success) {
      setError('Nom GitHub invalide : lettres, chiffres et tirets uniquement.');
      return;
    }
    setError('');
    setNewUser('');
    setCollaborators((list) =>
      list.some((item) => item.toLowerCase() === user.toLowerCase()) ? list : [...list, user],
    );
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const parsed = cmsSchema.pick({ siteUrl: true, repoUrl: true, collaborators: true }).safeParse({
      siteUrl: siteUrl.trim(),
      repoUrl: repoUrl.trim(),
      collaborators,
    });
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      setError(
        field === 'siteUrl'
          ? 'L’adresse du site doit commencer par https:// (ou http://).'
          : field === 'repoUrl'
            ? 'Le dépôt doit ressembler à https://github.com/propriétaire/dépôt.'
            : 'Un nom GitHub est invalide.',
      );
      return;
    }
    setError('');
    updateCms(parsed.data);
    logCms('settings', repoName(parsed.data.repoUrl) || 'Aucun dépôt renseigné.');
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(adminUrl);
      setCopied(true);
    } catch {
      setError('Copie impossible : sélectionnez l’adresse à la main.');
    }
  }

  return (
    <form className="panel stack" onSubmit={save} noValidate>
      <h2>Mise en ligne et accès GitHub</h2>
      <label>
        Adresse du site en ligne
        <input
          type="url"
          inputMode="url"
          placeholder="https://boutique.exemple.fr"
          value={siteUrl}
          onChange={(event) => setSiteUrl(event.target.value)}
        />
      </label>
      <label>
        Dépôt GitHub
        <input
          type="url"
          inputMode="url"
          placeholder="https://github.com/agence/boutique-client"
          value={repoUrl}
          onChange={(event) => setRepoUrl(event.target.value)}
        />
      </label>
      <fieldset className="cms-collaborators">
        <legend>Comptes autorisés à modifier le site</legend>
        <ul>
          {collaborators.map((user) => (
            <li key={user}>
              <GitBranch size={14} aria-hidden="true" />
              <span>{user}</span>
              <button
                type="button"
                className="icon-button"
                aria-label={'Retirer ' + user}
                onClick={() => setCollaborators((list) => list.filter((item) => item !== user))}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className="cms-add">
          <label>
            <span className="visually-hidden">Nom d’utilisateur GitHub</span>
            <input
              value={newUser}
              placeholder="nom-utilisateur"
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setNewUser(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addCollaborator();
                }
              }}
            />
          </label>
          <button type="button" className="button outline" onClick={addCollaborator}>
            Ajouter
          </button>
        </div>
      </fieldset>
      {siteUrl && (
        <p className="cms-link">
          <Lock size={14} aria-hidden="true" /> Accès CMS : <code>{adminUrl}</code>
          <button type="button" className="button outline" onClick={copy}>
            <Copy size={14} aria-hidden="true" /> {copied ? 'Copié' : 'Copier'}
          </button>
          <a className="button outline" href={adminUrl} target="_blank" rel="noreferrer">
            <ExternalLink size={14} aria-hidden="true" /> Ouvrir
          </a>
        </p>
      )}
      <p className="cms-error" role="alert">
        {error}
      </p>
      <button type="submit" className="button dark">
        Enregistrer
      </button>
    </form>
  );
}

/** Écran affiché à la place des pages de gestion quand l'agence coupe le CMS. */
export function CmsLocked() {
  const log = useShop((state) => state.cmsLog);
  const logCms = useShop((state) => state.logCms);
  const requests = openRequests(log);
  const pending = requests.length > 0;
  return (
    <section className="panel stack cms-locked" aria-labelledby="cms-locked-title">
      <Lock size={28} aria-hidden="true" />
      <h1 id="cms-locked-title">CMS désactivé</h1>
      <p>
        L’accès à la gestion de la boutique est suspendu par votre agence. Vous pouvez demander
        sa réactivation : elle sera prévenue dans son espace.
      </p>
      <button
        type="button"
        className="button dark"
        disabled={pending}
        onClick={() => logCms('request', 'Le client demande la réactivation du CMS.')}
      >
        {pending ? 'Demande envoyée' : 'Demander l’activation'}
      </button>
      <p className="muted" role="status">
        {pending ? 'Dernière demande le ' + dateTime(requests[0]) + '.' : ''}
      </p>
    </section>
  );
}
