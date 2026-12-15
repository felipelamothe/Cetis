import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Nest inyecta dependencias leyendo los metadatos de los decoradores, que hay que emitir
// también al correr los tests.
const plugins = [
  swc.vite({
    module: { type: 'es6' },
    jsc: {
      target: 'es2023',
      parser: { syntax: 'typescript', decorators: true },
      transform: { legacyDecorator: true, decoratorMetadata: true },
    },
  }),
];

export default defineConfig({
  test: {
    projects: [
      {
        plugins,
        test: { name: 'unit', include: ['test/unit/**/*.spec.ts'] },
      },
      {
        plugins,
        test: {
          name: 'integration',
          include: ['test/integration/**/*.spec.ts'],
          globalSetup: 'test/integration/global-setup.ts',
          // Todos comparten la misma base: un archivo por vez.
          fileParallelism: false,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
