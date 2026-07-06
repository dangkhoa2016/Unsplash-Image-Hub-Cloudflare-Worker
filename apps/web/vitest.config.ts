import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

export default defineConfig({
  plugins: [vue()],
  test: {
    globals: true,
    environment: 'happy-dom',
    include: ['src/**/*.test.ts'],
    root: resolve(__dirname),
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: [
        'src/env.d.ts',
        'src/style.css',
        'src/main.ts',
        'src/App.vue',
        'src/pages/Dashboard.vue',
        'src/pages/BulkDownload.vue',
        'src/pages/Users.vue',
        'src/components/SettingsPanel.vue',
        '**/*.test.ts',
        '**/*.spec.ts',
      ],
      reporter: ['text', 'lcov'],
      reportsDirectory: './coverage',
      thresholds: {
        branches: 100,
        functions: 100,
        lines: 100,
        statements: 100,
      },
    },
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
