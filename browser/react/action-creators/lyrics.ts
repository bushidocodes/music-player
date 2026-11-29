import { SET_LYRICS } from '../constants';
import type { AppThunk } from '../store';
import type { AppAction } from '../types';
import { apiFetch } from '../utils';

export const setLyrics = (text: string | null): AppAction => ({
  type: SET_LYRICS,
  text,
});

export const searchLyrics =
  (artist: string, song: string): AppThunk<Promise<void>> =>
  async (dispatch) => {
    dispatch(setLyrics(null));
    try {
      const data = await apiFetch<{ lyric: string | null }>(
        `/api/lyrics/${encodeURIComponent(artist)}/${encodeURIComponent(song)}`
      );
      dispatch(setLyrics(data.lyric));
    } catch (err) {
      console.error('Failed to load lyrics:', err);
    }
  };
