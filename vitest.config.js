import { defineConfig } from 'vitest/config';
import { resolve } from 'node:path';

const firebaseStub = resolve(__dirname, 'tests/vitest/firebase-stub.js');

export default defineConfig({
  resolve: {
    alias: {
      'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js': firebaseStub,
      'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js': firebaseStub,
      'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js': firebaseStub,
    },
  },
  test: {
    environment: 'jsdom',
    environmentOptions: {
      jsdom: {
        url: 'http://localhost:8788/',
      },
    },
    include: ['tests/vitest/**/*.spec.js'],
    globals: true,
    testTimeout: 15000,
  },
});
