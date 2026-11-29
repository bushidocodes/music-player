import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { addSongToPlaylist, loadAllSongs } from '../action-creators/playlists';
import AddSong from '../components/AddSong';
import { useAppDispatch, useAppSelector } from '../hooks';
import type { Song } from '../types';
import { ApiError } from '../utils';

function selectedSongId(songs: Song[], songId: string): string {
  if (songs.some((song) => String(song.id) === songId)) return songId;
  return songs[0] ? String(songs[0].id) : '';
}

export default function AddSongContainer(props: Record<string, never>) {
  const songs = useAppSelector((state) => state.songs);
  const playlistId = useAppSelector((state) => state.playlists.selected.id);
  const dispatch = useAppDispatch();
  const [songId, setSongId] = useState('');
  const [error, setError] = useState(false);
  const selectedId = selectedSongId(songs, songId);

  useEffect(() => {
    dispatch(loadAllSongs());
  }, []);

  const handleChange = (evt: ChangeEvent<HTMLSelectElement>) => {
    setSongId(evt.target.value);
    setError(false);
  };

  const handleSubmit = (evt: FormEvent) => {
    evt.preventDefault();
    if (!selectedId) return;
    dispatch(addSongToPlaylist(playlistId, selectedId)).catch(
      (err: unknown) => {
        if (err instanceof ApiError && err.status === 409) {
          setError(true);
          return;
        }
        console.error('Failed to add song:', err);
      }
    );
  };

  return (
    <AddSong
      {...props}
      songs={songs}
      songId={selectedId}
      error={error}
      handleChange={handleChange}
      handleSubmit={handleSubmit}
    />
  );
}
