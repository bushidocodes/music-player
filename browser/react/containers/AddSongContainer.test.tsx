// @vitest-environment happy-dom

import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { receivePlaylist } from '../action-creators/playlists';
import rootReducer from '../reducers/root-reducer';
import type { Song } from '../types';
import AddSongContainer from './AddSongContainer';

(
  globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const songs: Song[] = [
  { id: 7, name: 'First shown', genre: 'Rock', albumId: 1 },
  { id: 1, name: 'Not the first row', genre: 'Pop', albumId: 1 },
];

function jsonResponse(body: unknown, status = 200) {
  const statusText =
    status === 409 ? 'Conflict' : status === 500 ? 'Error' : 'OK';
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    json: async () => body,
  };
}

describe('AddSongContainer', () => {
  let root: Root | undefined;
  let el: HTMLDivElement | undefined;
  let fetchMock: ReturnType<typeof vi.fn>;

  afterEach(() => {
    if (root) {
      act(() => {
        root?.unmount();
      });
    }
    el?.remove();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function renderForm(postStatus = 201, postBody: unknown = songs[0]) {
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/songs') return jsonResponse(songs);
      if (init?.method === 'POST') return jsonResponse(postBody, postStatus);
      throw new Error(`unexpected ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    const store = configureStore({ reducer: rootReducer });
    store.dispatch(receivePlaylist({ id: 4, name: 'Queue', songs: [] }));
    el = document.createElement('div');
    document.body.appendChild(el);
    root = createRoot(el);
    await act(async () => {
      root?.render(
        <Provider store={store}>
          <AddSongContainer />
        </Provider>
      );
    });
  }

  function postedSongId() {
    const call = fetchMock.mock.calls.find(
      (entry) => entry[1]?.method === 'POST'
    );
    if (!call || typeof call[1]?.body !== 'string') return undefined;
    return String(JSON.parse(call[1].body).id);
  }

  it('submits the song shown in the select, not id 1', async () => {
    await renderForm();
    const select = el?.querySelector('select');
    expect(select?.value).toBe('7');
    await act(async () => {
      el?.querySelector('button[type="submit"]')?.dispatchEvent(
        new MouseEvent('click', { bubbles: true })
      );
    });
    expect(postedSongId()).toBe(select?.value);
  });

  it('submits the song the user picks from the list', async () => {
    await renderForm();
    const select = el?.querySelector('select');
    await act(async () => {
      if (!select) return;
      select.value = '1';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await act(async () => {
      el?.querySelector('button[type="submit"]')?.dispatchEvent(
        new MouseEvent('click', { bubbles: true })
      );
    });
    expect(select?.value).toBe('1');
    expect(postedSongId()).toBe('1');
  });

  it('shows the duplicate message when the server returns 409', async () => {
    await renderForm(409, 'Song is already in the playlist.');
    await act(async () => {
      el?.querySelector('button[type="submit"]')?.dispatchEvent(
        new MouseEvent('click', { bubbles: true })
      );
    });
    expect(el?.textContent).toContain('Song is a duplicate');
  });

  it('does not call any other rejection a duplicate', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await renderForm(500, { error: 'missing song' });
    await act(async () => {
      el?.querySelector('button[type="submit"]')?.dispatchEvent(
        new MouseEvent('click', { bubbles: true })
      );
    });
    expect(el?.textContent).not.toContain('Song is a duplicate');
  });
});
