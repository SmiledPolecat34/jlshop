import type { NextConfig } from 'next';

const config: NextConfig = {
  devIndicators: false,
  ...(process.env.JLSHOP_PLAYWRIGHT_SERVER === '1'
    ? { distDir: '.next-playwright' }
    : {}),
};
export default config;
