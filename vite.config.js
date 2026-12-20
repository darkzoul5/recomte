import { defineConfig } from 'vite';
import {
  VITE_BUILD_PUBLIC_PATH,
  VITE_DEV_SERVER_URL,
  VITE_ENTRYPOINT
} from './src/utils/vite-config.js';

const devServer = new URL(VITE_DEV_SERVER_URL);
const appPorts = new Set([
  process.env.PORT || '3000',
  process.env.ADMIN_PORT || '3001'
]);
const allowedAppOrigins = [...appPorts].flatMap((port) => [
  `http://localhost:${port}`,
  `http://127.0.0.1:${port}`
]);

export default defineConfig(({ command }) => ({
  base: command === 'build' ? VITE_BUILD_PUBLIC_PATH : '/',
  publicDir: false,
  server: {
    host: devServer.hostname,
    port: Number(devServer.port),
    strictPort: true,
    cors: {
      origin: allowedAppOrigins
    }
  },
  input: VITE_ENTRYPOINT,
  build: {
    outDir: 'public/build',
    emptyOutDir: true,
    manifest: true,
    sourcemap: false
  }
}));
