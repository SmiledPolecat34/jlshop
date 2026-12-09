import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  images: {
    formats: ['image/webp'],
    // Les cartes produit s'affichent entre 150 et 450 px : on évite les grandes tailles.
    deviceSizes: [360, 480, 640, 828, 1080, 1440],
    imageSizes: [64, 128, 256, 384],
    // Les fichiers du catalogue ne changent pas : un an de cache pour les versions réduites.
    minimumCacheTTL: 31_536_000,
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'motion'],
  },
  ...(process.env.JLSHOP_PLAYWRIGHT_SERVER === '1'
    ? { distDir: '.next-playwright' }
    : {}),
};
export default config;
