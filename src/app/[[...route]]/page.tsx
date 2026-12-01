import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { products } from '@/commerce/data';
import { Storefront } from '@/components/storefront';
import { Admin } from '@/components/admin';

const shopPages = [
  '',
  'catalogue',
  'panier',
  'commande',
  'suivi',
  'favoris',
  'demo',
];
const adminPages = [
  'admin',
  'admin/commandes',
  'admin/produits',
  'admin/fournisseurs',
  'admin/expeditions',
  'admin/catalog-assistant',
  'admin/settings/storefront',
];

export default async function Page({
  params,
}: {
  params: Promise<{ route?: string[] }>;
}) {
  const { route = [] } = await params;
  const path = route.join('/');
  if (adminPages.includes(path)) return <Admin path={path} />;
  if (
    shopPages.includes(path) ||
    (route[0] === 'produit' &&
      route.length === 2 &&
      products.some((product) => product.id === route[1]))
  ) {
    return (
      <Suspense fallback={null}>
        <Storefront path={path} />
      </Suspense>
    );
  }
  notFound();
}
