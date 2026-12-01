export type Provider = 'site' | 'google' | 'apple';

export type Address = {
  name: string;
  line1: string;
  postalCode: string;
  city: string;
  phone: string;
};

export type Account = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  provider: Provider;
  /** Empreinte SHA-256 (maquette) ; absente pour les connexions Google et Apple. */
  passwordHash?: string;
  createdAt: string;
  billing?: Address;
  shipping?: Address;
};

export const providerLabels: Record<Provider, string> = {
  site: 'la boutique',
  google: 'Google',
  apple: 'Apple',
};

export const minPasswordLength = 8;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function hashPassword(email: string, password: string) {
  const data = new TextEncoder().encode(normalizeEmail(email) + ':' + password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Identité fictive pour les connexions Google et Apple de la maquette : aucun
 * échange avec les services réels n'a lieu.
 */
export function demoIdentity(provider: Exclude<Provider, 'site'>) {
  const label = providerLabels[provider];
  return {
    email: `compte.${provider}@demo.test`,
    firstName: 'Client',
    lastName: label,
    displayName: `Client ${label}`,
  };
}
