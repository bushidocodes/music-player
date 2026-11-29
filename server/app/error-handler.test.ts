import { createServer, type Server } from 'node:http';
import type { Sequelize } from 'sequelize';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const secret =
  'password authentication failed for user "juke" near relation "secret_songs"';

let server: Server;
let baseUrl: string;
let db: Sequelize;

beforeAll(async () => {
  const realFetch = globalThis.fetch;
  // The lyrics route captures `fetch` when the app module loads. Restore the
  // real client afterward so the assertions can call the local server.
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new Error(secret);
    })
  );
  const [{ default: app }, dbModule] = await Promise.all([
    import('./index.js'),
    import('../db/db.js'),
  ]);
  vi.stubGlobal('fetch', realFetch);
  db = dbModule.default;

  server = createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('failed to bind test server');
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => (err ? reject(err) : resolve()));
  });
  await db.close();
  vi.unstubAllGlobals();
});

describe('error handler responses', () => {
  it('sends a generic body for 500s and logs the full error', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const res = await fetch(`${baseUrl}/api/lyrics/Adele/Hello`);
      expect(res.status).toBe(500);
      const body = await res.text();
      expect(body).toBe('Internal server error.');
      expect(body).not.toContain('secret_songs');
      expect(
        spy.mock.calls.some((call) =>
          call.some((part) => String(part).includes(secret))
        )
      ).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  it('keeps the message for an intentional 4xx', async () => {
    const res = await fetch(`${baseUrl}/api/playlists`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    expect(res.status).toBe(400);
    expect(await res.text()).toBe(
      'name is required and must be a non-empty string'
    );
  });
});
