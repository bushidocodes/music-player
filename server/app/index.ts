import type { ErrorRequestHandler } from 'express';
import express from 'express';
import path from 'path';
import configure from './configure/index.js';
import { HttpError } from './http-error.js';
import apiRouter from './routes/index.js';
import type { ConfiguredApp } from './types.js';

const app = express() as unknown as ConfiguredApp;
export default app;

configure(app);

app.use('/api', apiRouter);

app.use((req, res, next) => {
  if (path.extname(req.path).length > 0) {
    res.status(404).end();
  } else {
    next(null);
  }
});

app.get('/{*path}', (req, res) => {
  res.sendFile(app.get('indexHTMLPath'));
});

const errorHandler: ErrorRequestHandler = (err: unknown, req, res, next) => {
  console.error(err instanceof Error ? err.stack : err);
  const status = err instanceof HttpError ? err.status : 500;
  const message =
    err instanceof HttpError && status >= 400 && status < 500
      ? err.message
      : 'Internal server error.';
  res.status(status).send(message);
};
app.use(errorHandler);
