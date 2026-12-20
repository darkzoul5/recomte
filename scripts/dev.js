import 'dotenv/config';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const startFastify = () => spawn(
  process.execPath,
  [fileURLToPath(new URL('../src/server/index.js', import.meta.url))],
  {
    env: {
      ...process.env,
      NODE_ENV: 'development',
      VITE_DEV_SERVER_ENABLED: 'true'
    },
    stdio: 'inherit',
    windowsHide: true
  }
);

const waitForExit = async (child, timeoutMs) => {
  if (child.exitCode !== null || child.signalCode !== null || child.pid === undefined) {
    return true;
  }

  let timeout;
  const exited = once(child, 'exit').then(() => true);
  const timedOut = new Promise((resolve) => {
    timeout = setTimeout(() => resolve(false), timeoutMs);
    timeout.unref();
  });
  const result = await Promise.race([exited, timedOut]);
  clearTimeout(timeout);
  return result;
};

const main = async () => {
  const vite = await createServer();
  let fastify;
  let stopping = false;
  let stopPromise;

  const stop = (exitCode, signal = 'SIGTERM') => {
    if (stopPromise) return stopPromise;
    stopping = true;
    process.exitCode = exitCode;
    stopPromise = (async () => {
      if (fastify?.pid && fastify.exitCode === null && fastify.signalCode === null) {
        fastify.kill(signal);
        const exited = await waitForExit(fastify, 5000);
        if (!exited) {
          fastify.kill('SIGKILL');
          await waitForExit(fastify, 1000);
        }
      }
      await vite.close();
    })();
    return stopPromise;
  };

  try {
    await vite.listen();
    vite.printUrls();
    vite.httpServer?.once('error', (error) => {
      if (stopping) return;
      console.error('Vite development server failed:', error);
      void stop(1);
    });
    vite.httpServer?.once('close', () => {
      if (stopping) return;
      console.error('Vite development server closed unexpectedly');
      void stop(1);
    });
    fastify = startFastify();
    fastify.once('error', (error) => {
      console.error('Unable to start Fastify:', error);
      void stop(1);
    });
    fastify.once('exit', (code, signal) => {
      if (stopping) return;
      void stop(code ?? (signal ? 1 : 0));
    });
    process.once('SIGINT', () => void stop(0));
    process.once('SIGTERM', () => void stop(0));
  } catch (error) {
    await vite.close();
    throw error;
  }
};

main().catch((error) => {
  console.error('Failed to start development servers:', error);
  process.exitCode = 1;
});
