import { Readable } from 'node:stream';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// On Linux, fileURLToPath('file:///C:/Users/...') equals
// decodeURIComponent(new URL(url).pathname) ("/C:/Users/..."). Prefix the
// real result so this fails if playback keeps using pathname. On Windows,
// fileURLToPath is the path sendFile and createReadStream can open.
const opened = vi.hoisted(() => ({ paths: [] as string[] }));

vi.mock('node:url', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:url')>();
  return {
    ...actual,
    fileURLToPath: (input: string | URL) =>
      `resolved:${actual.fileURLToPath(input)}`,
  };
});

vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  const createReadStream = (
    path: Parameters<typeof actual.createReadStream>[0]
  ) => {
    opened.paths.push(String(path));
    return new Readable({
      read() {
        this.push(null);
      },
    });
  };
  return {
    ...actual,
    createReadStream,
    default: { ...actual, createReadStream },
  };
});

import { fileURLToPath } from 'node:url';
import createSongsRouter from './songs.js';

const windowsUrl = 'file:///C:/Users/music/song.mp3';

const router = createSongsRouter({
  scope: () => ({
    findAll: async () => [],
    findByPk: async () => null,
  }),
});

function handler(method, path) {
  const layer = router.stack.find(
    (l) => l.route && l.route.path === path && l.route.methods[method]
  );
  return layer.route.stack[0].handle;
}

const getAudio = handler('get', '/:songId/audio');
const getImage = handler('get', '/:songId/image');

describe('local file URLs', () => {
  beforeEach(() => {
    opened.paths.length = 0;
  });

  it('sends a Windows file URL through fileURLToPath for audio', () => {
    let sentPath;
    getAudio(
      { song: { url: windowsUrl } },
      {
        sendFile: (p) => {
          sentPath = p;
        },
      }
    );
    expect(sentPath).toBe(fileURLToPath(windowsUrl));
  });

  it('opens a Windows file URL through fileURLToPath for artwork', async () => {
    await getImage(
      { song: { url: windowsUrl } },
      {
        set: () => {},
        send: () => {},
        redirect: () => {},
      },
      () => {}
    );
    expect(opened.paths).toContain(fileURLToPath(windowsUrl));
  });
});
