import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'https://musee-2046.test/' } },
    include: ['tests/**/*.test.js'],
    restoreMocks: true,
    coverage: {
      enabled: true,
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: ['js/**/*.js', 'pingu/**/*.js', 'casse/**/*.js'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 }
    }
  }
});
