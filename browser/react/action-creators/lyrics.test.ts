import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppDispatch, RootState } from '../store';
import type { AppAction } from '../types';
import { searchLyrics, setLyrics } from './lyrics';

function dispatchOf(actions: AppAction[]): AppDispatch {
  return ((action: AppAction) => {
    actions.push(action);
    return action;
  }) as AppDispatch;
}

describe('searchLyrics', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('encodes the artist and title and clears the previous lyric first', async () => {
    let release: (response: unknown) => void = () => {};
    const fetchMock = vi.fn(
      () =>
        new Promise((resolve) => {
          release = resolve;
        })
    );
    vi.stubGlobal('fetch', fetchMock);
    const actions: AppAction[] = [];

    const pending = searchLyrics('AC/DC', 'Back in Black')(
      dispatchOf(actions),
      () => ({}) as RootState,
      undefined
    );

    expect(actions).toEqual([setLyrics(null)]);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/lyrics/AC%2FDC/Back%20in%20Black',
      expect.objectContaining({
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      })
    );

    release({
      ok: true,
      statusText: 'OK',
      json: async () => ({ lyric: 'Highway to Hell' }),
    });
    await pending;
    expect(actions).toEqual([setLyrics(null), setLyrics('Highway to Hell')]);
  });

  it('drops the previous lyric when the search fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 500,
        statusText: 'Server Error',
      }))
    );
    const actions: AppAction[] = [];

    await searchLyrics('Adele', 'Hello')(
      dispatchOf(actions),
      () => ({}) as RootState,
      undefined
    );

    expect(actions).toEqual([setLyrics(null)]);
  });
});
