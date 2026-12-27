import { defineConfig } from 'vitest/config';
import { framePlugin } from './tools/frame-plugin.mjs';

export default defineConfig({
  // Not Vite's usual 5173, so the game does not collide with other projects. If 5400 is taken, Vite moves on and prints the address.
  server: { port: 5400, host: '127.0.0.1' },
  plugins: [framePlugin()],
  test: { include: ['src/**/*.test.ts'] },
});
