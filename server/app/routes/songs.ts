import { fileURLToPath } from 'node:url';
import type { Response } from 'express';
import express from 'express';
import fs from 'fs';
import http from 'http';
import https from 'https';
import { parseStream } from 'music-metadata';
import { PassThrough, Readable } from 'stream';
import type { SongRepository } from '../../db/models/types.js';
import { HttpError } from '../http-error.js';

const ART_CACHE_CONTROL = 'public, max-age=86400';

type CachedArt =
  | { kind: 'image'; format: string; data: Buffer }
  | { kind: 'none' };

function sendArt(res: Response, art: CachedArt) {
  res.set('Cache-Control', ART_CACHE_CONTROL);
  if (art.kind === 'image') {
    res.set('Content-Type', art.format).send(art.data);
    return;
  }
  res.redirect('/default-album.jpg');
}

const MAX_REDIRECTS = 10;
function open(url: string): Readable {
  const parsed = new URL(url);
  if (parsed.protocol === 'file:') {
    // pathname keeps a leading slash on a Windows drive letter (`/C:/...`).
    return fs.createReadStream(fileURLToPath(parsed));
  }
  const pass = new PassThrough();
  function fetch(currentUrl: string, redirectCount: number) {
    if (redirectCount > MAX_REDIRECTS) {
      pass.destroy(new Error(`Too many redirects (max ${MAX_REDIRECTS})`));
      return;
    }
    const get: typeof http.get = currentUrl.startsWith('https:')
      ? https.get
      : http.get;
    get(currentUrl, (response) => {
      const { statusCode, headers } = response;
      if (
        statusCode &&
        statusCode >= 300 &&
        statusCode < 400 &&
        headers.location
      ) {
        response.resume();
        fetch(headers.location, redirectCount + 1);
      } else {
        response.pipe(pass);
      }
    }).on('error', (err) => pass.destroy(err));
  }
  fetch(url, 0);
  return pass;
}

export default function createSongsRouter(Song: SongRepository) {
  const router = express.Router();
  const artBySongId = new Map<number, CachedArt>();

  router.get('/', async (req, res, next) => {
    try {
      const songs = await Song.scope('defaultScope', 'populated').findAll();
      res.json(songs);
    } catch (err) {
      next(err);
    }
  });

  router.param('songId', async (req, res, next, id) => {
    try {
      const song = await Song.scope('defaultScope', 'populated').findByPk(id);
      if (!song) {
        return next(new HttpError('Song not found', 404));
      }
      req.song = song;
      next();
    } catch (err) {
      next(err);
    }
  });

  router.get('/:songId', (req, res) => res.json(req.song));

  router.get('/:songId/image', async (req, res) => {
    const cached = artBySongId.get(req.song.id);
    if (cached) {
      sendArt(res, cached);
      return;
    }

    let stream: Readable | undefined;
    try {
      stream = open(req.song.url);
      const metadata = await parseStream(stream, undefined, {
        duration: false,
      });
      stream.destroy();
      const pic = metadata.common.picture?.[0];
      const art: CachedArt = pic
        ? {
            kind: 'image',
            format: pic.format,
            data: Buffer.from(pic.data),
          }
        : { kind: 'none' };
      artBySongId.set(req.song.id, art);
      sendArt(res, art);
    } catch {
      stream?.destroy();
      res.redirect('/default-album.jpg');
    }
  });

  router.get('/:songId/audio', (req, res) => {
    const parsedUrl = new URL(req.song.url);
    parsedUrl.protocol === 'file:'
      ? res.sendFile(fileURLToPath(parsedUrl))
      : res.redirect(req.song.url);
  });

  return router;
}
