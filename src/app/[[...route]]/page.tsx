import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { mockCatalog, mockStorefrontCatalog } from '@/commerce/services';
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
  'credits-photos',
  'guide-des-tailles',
  'mentions-legales',
  'livraison-retours',
  'rgpd',
  'cgv',
  'cookies',
  'contact',
  'chat',
  'compte',
  'compte/commandes',
  'compte/adresses',
  'compte/details',
];
const adminPages = [
  'admin',
  'admin/commandes',
  'admin/produits',
  'admin/fournisseurs',
  'admin/expeditions',
  'admin/catalog-assistant',
  'admin/messages',
  'admin/stats',
  'admin/settings/storefront',
  'admin/acces-cms',
];

// Toutes les pages sont connues d'avance : elles sont générées au build.
export function generateStaticParams() {
  const paths = [
    ...shopPages,
    ...adminPages,
    ...mockCatalog.list({}).map((product) => 'produit/' + product.id),
  ];
  return paths.map((path) => ({ route: path ? path.split('/') : [] }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ route?: string[] }>;
}) {
  const { route = [] } = await params;
  const path = route.join('/');
  if (adminPages.includes(path))
    return (
      <Suspense>
        <Admin path={path} />
      </Suspense>
    );
  if (
    shopPages.includes(path) ||
    (route[0] === 'produit' &&
      route.length === 2 &&
      (await mockStorefrontCatalog.getProductByHandle(route[1])))
  ) {
    return (
      <Suspense fallback={null}>
        <Storefront path={path} />
      </Suspense>
    );
  }
  notFound();
}
