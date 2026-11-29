import { rateLimit } from 'express-rate-limit';
import type { ConfiguredApp } from '../types.js';

export default function (app: ConfiguredApp) {
  // Static files (Bootstrap, icons, fonts, the default cover) are served by
  // this same process. Counting them against the API budget makes an Albums
  // page trip 429 after a few reloads. The lyrics proxy is the route that
  // needs the limit.
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 500,
      standardHeaders: 'draft-8',
      legacyHeaders: false,
    })
  );
}
