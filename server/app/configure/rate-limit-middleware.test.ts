import { createServer } from 'node:http';
import express from 'express';
import { describe, expect, it } from 'vitest';
import configureRateLimit from './rate-limit-middleware.js';

const API_RATE_LIMIT = 500;

// Static files are served by this same process. They must not consume the
// API budget, or a few Albums reloads (covers, Bootstrap, icons, fonts)
// return 429.
async function withServer(
  run: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = express();
  configureRateLimit(app);
  app.get('/bootstrap/app.css', (_req, res) => {
    res.type('text/css').send('body{}');
  });
  app.get('/api/ping', (_req, res) => {
    res.send('pong');
  });

  const server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('failed to bind test server');
  }
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  }
}

async function statusOf(url: string): Promise<number> {
  const res = await fetch(url);
  await res.arrayBuffer();
  return res.status;
}

describe('configureRateLimit', () => {
  it('does not count non-API files toward the API limit', async () => {
    await withServer(async (baseUrl) => {
      for (let i = 0; i < API_RATE_LIMIT; i++) {
        expect(await statusOf(`${baseUrl}/bootstrap/app.css`)).toBe(200);
      }
      expect(await statusOf(`${baseUrl}/api/ping`)).toBe(200);
    });
  }, 30_000);

  it('still limits requests under /api', async () => {
    await withServer(async (baseUrl) => {
      for (let i = 0; i < API_RATE_LIMIT; i++) {
        expect(await statusOf(`${baseUrl}/api/ping`)).toBe(200);
      }
      expect(await statusOf(`${baseUrl}/api/ping`)).toBe(429);
    });
  }, 30_000);
});
