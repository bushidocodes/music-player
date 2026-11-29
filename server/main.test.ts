import { beforeEach, describe, expect, it, vi } from 'vitest';

const listen = vi.hoisted(() =>
  vi.fn((...args: unknown[]) => {
    const callback = args.find((arg) => typeof arg === 'function') as
      | (() => void)
      | undefined;
    callback?.();
  })
);

vi.mock('http', () => ({
  default: {
    createServer: () => ({
      listen,
      on: vi.fn(),
    }),
  },
}));

vi.mock('./db/index.js', () => ({
  default: Promise.resolve(),
}));

vi.mock('./app/index.js', () => ({
  default: () => {},
}));

async function loadMain() {
  vi.resetModules();
  listen.mockClear();
  await import('./main.js');
  await vi.waitFor(() => {
    expect(listen).toHaveBeenCalled();
  });
}

describe('API bind host', () => {
  beforeEach(() => {
    delete process.env.HOST;
  });

  it('defaults to 127.0.0.1', async () => {
    await loadMain();
    expect(listen).toHaveBeenCalledWith(
      expect.anything(),
      '127.0.0.1',
      expect.any(Function)
    );
  });

  it('uses HOST when it is set', async () => {
    process.env.HOST = '0.0.0.0';
    try {
      await loadMain();
      expect(listen).toHaveBeenCalledWith(
        expect.anything(),
        '0.0.0.0',
        expect.any(Function)
      );
    } finally {
      delete process.env.HOST;
    }
  });
});
