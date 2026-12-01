import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const resolve = createRequire(import.meta.url).resolve;
const { default: sharp } = await import(
  pathToFileURL(resolve('sharp', { paths: [resolve('next/package.json')] }))
    .href
);
const root = fileURLToPath(new URL('../', import.meta.url));
const origin = 'https://jlsh00p.wixsite.com';
const store = origin + '/jlshop';
const productPath = '/jlshop/product-page/';
const mediaHost = 'https://static.wixstatic.com';
const galleryPath = '/images/wix-catalog/';
const galleryDirectory = path.join(root, 'public', galleryPath);
const catalogPath = path.join(root, 'src/commerce/wix-catalog.json');
const storesApp = '1380b703-ce81-ff05-f115-39571d94dfcd';
const delay = (duration) =>
  new Promise((resolve) => setTimeout(resolve, duration));

async function download(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(25_000),
        headers: { 'User-Agent': 'JLSHOP-Catalogue-Maquette/1.0' },
      });
      if (response.ok) return Buffer.from(await response.arrayBuffer());
      await response.body?.cancel();
      if (response.status !== 429 && response.status < 500) {
        return null;
      }
      const retryAfter = Number(response.headers.get('retry-after'));
      await delay(
        Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 1500 * (attempt + 1),
      );
    } catch (error) {
      if (attempt === 3) throw error;
      await delay(1000 * (attempt + 1));
    }
  }
  return null;
}

async function text(url) {
  return (await download(url))?.toString('utf8') ?? '';
}

async function parallel(values, concurrency, callback) {
  let position = 0;
  await Promise.all(
    Array.from({ length: Math.min(concurrency, values.length) }, async () => {
      while (position < values.length) {
        const index = position++;
        await callback(values[index], index);
      }
    }),
  );
}

function tagValues(markup, tag) {
  return [...markup.matchAll(new RegExp(`<${tag}>(.*?)</${tag}>`, 'gs'))].map(
    (match) => match[1].replace(/&amp;/g, '&'),
  );
}

function jsonScripts(markup, attribute) {
  const expression = new RegExp(
    `<script\\b[^>]*${attribute}[^>]*>([\\s\\S]*?)</script>`,
    'g',
  );
  return [...markup.matchAll(expression)].flatMap((match) => {
    try {
      return JSON.parse(match[1]);
    } catch {
      return [];
    }
  });
}

function storeData(markup) {
  const [warmup] = jsonScripts(markup, 'id="wix-warmup-data"');
  return Object.values(warmup?.appsWarmupData?.[storesApp] ?? {});
}

function productSlug(url) {
  return decodeURIComponent(new URL(url).pathname.split('/').at(-1))
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function originalPhoto(url) {
  if (!url) return '';
  const value = new URL(url, mediaHost);
  if (value.origin !== mediaHost || !value.pathname.startsWith('/media/'))
    return '';
  const id = value.pathname.split('/')[2];
  return id ? mediaHost + '/media/' + id : '';
}

function photoName(url) {
  return createHash('sha256').update(url).digest('hex').slice(0, 24) + '.webp';
}

function htmlLinks(markup) {
  return [...markup.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)]
    .map((match) => new URL(match[1].replace(/&amp;/g, '&'), store))
    .filter((url) => url.origin === origin);
}

function normalizeProductUrl(url) {
  return url.origin + url.pathname;
}

async function catalogueCategories(products) {
  const pages = tagValues(await text(store + '/pages-sitemap.xml'), 'loc');
  const categoryPages = pages.filter((url) => {
    const slug = productSlug(url);
    return (
      url === store ||
      /^(maillots?-|paris-saint-germain-|ensemble-training-|survetement-|tenues-enfants-|kit-bebes-|boutique-)/.test(
        slug,
      )
    );
  });
  const categoryIds = new Map();
  await parallel(categoryPages, 4, async (start) => {
    const suppliedPage =
      store + '/maillots-retro-equipes-nationales-jl-shop?page=2';
    const pending = start.includes('/maillots-retro-equipes-nationales-jl-shop')
      ? [start, suppliedPage]
      : [start];
    const visited = new Set();
    while (pending.length) {
      const current = pending.shift();
      if (visited.has(current)) continue;
      visited.add(current);
      const markup = await text(current);
      const categorySlug = productSlug(start);
      const currentLinks = htmlLinks(markup);
      for (const link of currentLinks) {
        if (link.pathname.startsWith(productPath)) {
          const href = normalizeProductUrl(link);
          const entry = products.get(href) ?? {
            url: href,
            categories: new Set(),
          };
          if (start !== store && categorySlug !== 'boutique-jl-shop')
            entry.categories.add(categorySlug);
          products.set(href, entry);
        } else if (
          link.pathname === new URL(start).pathname &&
          /^\d+$/.test(link.searchParams.get('page') ?? '')
        ) {
          pending.push(
            normalizeProductUrl(link) +
              '?page=' +
              link.searchParams.get('page'),
          );
        }
      }
      for (const entry of storeData(markup)) {
        const category = entry.catalog?.category;
        if (!category) continue;
        if (start !== store && categorySlug !== 'boutique-jl-shop') {
          const slugs = categoryIds.get(category.id) ?? new Set();
          slugs.add(categorySlug);
          categoryIds.set(category.id, slugs);
        }
      }
    }
    console.log(`Collection ${productSlug(start)} : ${visited.size} page(s)`);
  });
  return categoryIds;
}

function readProduct(markup, entry) {
  const structured = jsonScripts(
    markup,
    'type=["\']application/ld\\+json["\']',
  ).find((item) => item?.['@type'] === 'Product');
  const product = storeData(markup)
    .map((item) => item.catalog?.product)
    .find(Boolean);
  if (!structured?.name && !product?.name) return null;
  const offers = Array.isArray(structured?.offers)
    ? structured.offers[0]
    : structured?.offers;
  const price = Number(
    offers?.price ?? product?.discountedPrice ?? product?.price,
  );
  if (!Number.isFinite(price)) return null;
  const originalPrice = Number(product?.price);
  const schemaImages = [structured?.image]
    .flat()
    .filter(Boolean)
    .map((item) =>
      typeof item === 'string' ? item : (item.contentUrl ?? item.url),
    );
  const gallery =
    product?.media
      ?.filter((item) => item.mediaType === 'PHOTO')
      .map((item) => item.fullUrl) ?? [];
  const sources = [
    ...new Set(
      [...schemaImages, ...gallery, entry.photo]
        .map(originalPhoto)
        .filter(Boolean),
    ),
  ];
  const sizes =
    product?.options
      ?.find((option) => /taille|size/i.test(option.title ?? option.key))
      ?.selections?.map((selection) => selection.value)
      .filter(Boolean) ?? [];
  return {
    slug: productSlug(entry.url),
    name: structured?.name ?? product.name,
    price,
    ...(originalPrice > price ? { previousPrice: originalPrice } : {}),
    sourceUrl: entry.url,
    categories: [...entry.categories],
    ...(sizes.length ? { sizes } : {}),
    sources,
    catalogId: product?.id ?? entry.url,
    categoryIds: product?.categories ?? [],
  };
}

async function savePhoto(source) {
  const name = photoName(source);
  const destination = path.join(galleryDirectory, name);
  try {
    await fs.access(destination);
    return galleryPath + name;
  } catch {
    // Download the published image once, even when it is shared by products.
  }
  const buffer =
    (await download(source + '/v1/fit/w_960,h_960,q_88/file.jpg')) ??
    (await download(source));
  if (!buffer) return null;
  await sharp(buffer)
    .rotate()
    .resize({
      width: 900,
      height: 900,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toFile(destination);
  return galleryPath + name;
}

async function main() {
  const sitemap = await text(store + '/store-products-sitemap.xml');
  const products = new Map();
  for (const entry of tagValues(sitemap, 'url')) {
    const [url] = tagValues(entry, 'loc');
    const [photo] = tagValues(entry, 'image:loc');
    if (url) products.set(url, { url, photo, categories: new Set() });
  }
  if (!products.size)
    throw new Error('Public Wix product sitemap is empty or unavailable.');
  console.log(`Sitemap : ${products.size} références.`);
  await fs.mkdir(galleryDirectory, { recursive: true });

  const categoryWork = catalogueCategories(products);
  const imported = new Map();
  const missingProducts = [];
  const missingPhotos = [];
  let done = 0;
  async function read(entry) {
    try {
      const product = readProduct(await text(entry.url), entry);
      if (product) imported.set(entry.url, product);
      else missingProducts.push(entry.url);
    } catch {
      missingProducts.push(entry.url);
    }
    if (++done % 40 === 0)
      console.log(`Fiches relevées : ${done}/${products.size}`);
  }

  const sitemapProducts = [...products.values()];
  await parallel(sitemapProducts, 8, read);
  const categories = await categoryWork;
  const originalUrls = new Set(sitemapProducts.map((item) => item.url));
  await parallel(
    [...products.values()].filter((item) => !originalUrls.has(item.url)),
    6,
    read,
  );

  const uniqueProducts = new Map();
  for (const product of [...imported.values()].sort(
    (a, b) =>
      Number(originalUrls.has(b.sourceUrl)) -
      Number(originalUrls.has(a.sourceUrl)),
  )) {
    const membership = [
      ...product.categories,
      ...products.get(product.sourceUrl).categories,
    ];
    const duplicate = uniqueProducts.get(product.catalogId);
    if (duplicate) {
      duplicate.sources = [
        ...new Set([...duplicate.sources, ...product.sources]),
      ];
      duplicate.categories = [
        ...new Set([...duplicate.categories, ...membership]),
      ];
    } else {
      uniqueProducts.set(product.catalogId, {
        ...product,
        categories: membership,
      });
    }
  }
  console.log(
    `Inventaire dédoublonné : ${uniqueProducts.size} produits issus de ${imported.size} fiches lisibles.`,
  );
  const imageUrls = [
    ...new Set(
      [...uniqueProducts.values()].flatMap((product) => product.sources),
    ),
  ];
  console.log(`Photos distinctes à préparer : ${imageUrls.length}.`);
  const images = new Map();
  await parallel(imageUrls, 8, async (source, index) => {
    try {
      const local = await savePhoto(source);
      if (local) images.set(source, local);
      else missingPhotos.push(source);
    } catch {
      missingPhotos.push(source);
    }
    if ((index + 1) % 80 === 0)
      console.log(
        `Photos traitées : ${images.size + missingPhotos.length}/${imageUrls.length}`,
      );
  });
  const entries = [...uniqueProducts.values()]
    .map(({ sources, categoryIds, ...product }) => {
      const membership = new Set(product.categories);
      for (const category of categoryIds) {
        const slugs = categories.get(category.id);
        if (slugs) for (const slug of slugs) membership.add(slug);
        else if (category.name !== 'All Products')
          membership.add(
            productSlug(store + '/' + encodeURIComponent(category.name)),
          );
      }
      return {
        slug: product.slug,
        name: product.name,
        price: product.price,
        ...(product.previousPrice !== undefined
          ? { previousPrice: product.previousPrice }
          : {}),
        sourceUrl: product.sourceUrl,
        categories: [...membership].sort(),
        images: sources.map((source) => images.get(source)).filter(Boolean),
        ...(product.sizes ? { sizes: product.sizes } : {}),
      };
    })
    .sort((a, b) => a.slug.localeCompare(b.slug));
  await fs.writeFile(catalogPath, JSON.stringify(entries, null, 2) + '\n');
  console.log(
    JSON.stringify(
      {
        products: entries.length,
        imageLinks: entries.reduce((sum, item) => sum + item.images.length, 0),
        photos: images.size,
        missingProducts,
        missingPhotos,
      },
      null,
      2,
    ),
  );
  if (missingProducts.length || missingPhotos.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
