import { Readable } from 'node:stream';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const httpsState = vi.hoisted(() => ({ gets: 0 }));
const parseStream = vi.hoisted(() => vi.fn());

vi.mock('https', () => {
  const get = (_url: string, callback: (response: Readable) => void) => {
    httpsState.gets += 1;
    const response = new Readable({
      read() {
        this.push(null);
      },
    });
    Object.assign(response, { statusCode: 200, headers: {} });
    callback(response);
    return { on: () => {} };
  };
  return { default: { get }, get };
});

vi.mock('music-metadata', () => ({
  parseStream: (...args: unknown[]) => parseStream(...args),
}));

import createSongsRouter from './songs.js';

const router = createSongsRouter({
  scope: () => ({
    findAll: async () => [],
    findByPk: async () => null,
  }),
});

const getImage = router.stack.find(
  (layer) =>
    layer.route &&
    layer.route.path === '/:songId/image' &&
    layer.route.methods.get
).route.stack[0].handle;

const ART_CACHE_CONTROL = 'public, max-age=86400';
const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]);

function mockRes() {
  return {
    headers: {} as Record<string, string>,
    body: undefined as unknown,
    redirected: undefined as string | undefined,
    set(name: string, value: string) {
      this.headers[name.toLowerCase()] = value;
      return this;
    },
    send(body: unknown) {
      this.body = body;
    },
    redirect(url: string) {
      this.redirected = url;
    },
  };
}

describe('GET /api/songs/:songId/image', () => {
  beforeEach(() => {
    httpsState.gets = 0;
    parseStream.mockReset();
  });

  it('redirects to the default cover when artwork cannot be read', async () => {
    parseStream.mockRejectedValue(new Error('metadata failed'));
    const res = mockRes();
    let forwarded: unknown = 'not-called';
    await getImage(
      { song: { id: 1, url: 'https://example.com/broken.mp3' } },
      res,
      (err: unknown) => {
        forwarded = err;
      }
    );
    expect(res.redirected).toBe('/default-album.jpg');
    expect(forwarded).toBe('not-called');
  });

  it('serves embedded art with Cache-Control and does not download the audio again', async () => {
    parseStream.mockResolvedValue({
      common: { picture: [{ format: 'image/jpeg', data: jpeg }] },
    });
    const song = { id: 2, url: 'https://example.com/has-art.mp3' };

    const first = mockRes();
    await getImage({ song }, first, () => {});
    expect(first.headers['content-type']).toBe('image/jpeg');
    expect(first.headers['cache-control']).toBe(ART_CACHE_CONTROL);
    expect(Buffer.from(jpeg).equals(first.body as Buffer)).toBe(true);

    const second = mockRes();
    await getImage({ song }, second, () => {});
    expect(second.headers['content-type']).toBe('image/jpeg');
    expect(second.headers['cache-control']).toBe(ART_CACHE_CONTROL);
    expect(Buffer.from(jpeg).equals(second.body as Buffer)).toBe(true);
    expect(httpsState.gets).toBe(1);
    expect(parseStream).toHaveBeenCalledTimes(1);
  });

  it('remembers a song with no embedded art and does not download it again', async () => {
    parseStream.mockResolvedValue({ common: { picture: [] } });
    const song = { id: 3, url: 'https://example.com/no-art.mp3' };

    const first = mockRes();
    await getImage({ song }, first, () => {});
    expect(first.redirected).toBe('/default-album.jpg');
    expect(first.headers['cache-control']).toBe(ART_CACHE_CONTROL);

    const second = mockRes();
    await getImage({ song }, second, () => {});
    expect(second.redirected).toBe('/default-album.jpg');
    expect(httpsState.gets).toBe(1);
    expect(parseStream).toHaveBeenCalledTimes(1);
  });

  it('retries after a failed read instead of caching the failure', async () => {
    const song = { id: 4, url: 'https://example.com/flaky.mp3' };
    parseStream.mockRejectedValueOnce(new Error('temporary'));
    const failed = mockRes();
    await getImage({ song }, failed, () => {});
    expect(failed.redirected).toBe('/default-album.jpg');

    parseStream.mockResolvedValueOnce({
      common: { picture: [{ format: 'image/jpeg', data: jpeg }] },
    });
    const recovered = mockRes();
    await getImage({ song }, recovered, () => {});
    expect(recovered.headers['content-type']).toBe('image/jpeg');
    expect(httpsState.gets).toBe(2);
  });
});
