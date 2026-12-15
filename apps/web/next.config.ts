import path from 'node:path';
import { config } from 'dotenv';
import type { NextConfig } from 'next';

const root = path.resolve(import.meta.dirname, '../..');

// Un único .env para todo el monorepo, en la raíz.
config({ path: path.join(root, '.env'), quiet: true });

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  turbopack: { root },
  // Abajo taparía la barra de navegación del celular.
  devIndicators: { position: 'top-right' },
  // Estas dos opciones hacen que `next dev` escriba un AGENTS.md en el repo.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
