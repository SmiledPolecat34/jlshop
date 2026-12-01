import type { Product } from './data';
import { nationRegions, productSelections } from './store-content';

const unique = (values: string[]) => [...new Set(values)];

export function normalizeSearch(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

export function catalogDimensions(items: Product[]) {
  return [
    {
      key: 'collection',
      label: 'Collection',
      options: unique(items.map((item) => item.collection)),
    },
    {
      key: 'team',
      label: 'Équipe',
      options: unique(items.map((item) => item.team)),
    },
    {
      key: 'league',
      label: 'Championnat',
      options: unique(items.map((item) => item.league)),
    },
    {
      key: 'category',
      label: 'Catégorie',
      options: unique(items.map((item) => item.category)),
    },
    {
      key: 'sizes',
      label: 'Taille',
      options: unique(items.flatMap((item) => item.sizes)),
    },
    {
      key: 'price',
      label: 'Prix maximal',
      options: ['30', '35', '40', '45', '50'],
    },
  ] as const;
}

export function queryCatalog(
  items: Product[],
  filters: Record<string, string>,
  searchEnabled: boolean,
) {
  const words = searchEnabled
    ? normalizeSearch(filters.q ?? '')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
    : [];
  const shown = items.filter((item) => {
    const text = normalizeSearch(
      [item.name, item.team, item.category, item.collection].join(' '),
    );
    return (
      words.every((word) => text.includes(word)) &&
      (!filters.sizes || item.sizes.includes(filters.sizes)) &&
      (!filters.price || item.price <= Number(filters.price)) &&
      (!filters.region ||
        (nationRegions[filters.region] ?? []).includes(item.team)) &&
      (['collection', 'team', 'league', 'category'] as const).every(
        (key) => !filters[key] || item[key] === filters[key],
      )
    );
  });
  if (filters.tri === 'prix-asc') shown.sort((a, b) => a.price - b.price);
  if (filters.tri === 'prix-desc') shown.sort((a, b) => b.price - a.price);
  if (filters.tri === 'nouveau') {
    const rank = (id: string) => {
      const position = productSelections.new.indexOf(id);
      return position === -1 ? Infinity : position;
    };
    shown.sort(
      (a, b) => rank(a.id) - rank(b.id) || items.indexOf(b) - items.indexOf(a),
    );
  }
  return shown;
}

export function relatedProducts(product: Product, items: Product[], limit = 4) {
  const score = (item: Product) =>
    Number(item.team === product.team) * 4 +
    Number(item.collection === product.collection) * 2 +
    Number(item.category === product.category);
  return items
    .filter((item) => item.id !== product.id)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit);
}
