#!/usr/bin/env node
import { Client } from 'pg';

const client = new Client({
  connectionString: 'postgres://localhost:5432/postgres',
});

try {
  await client.connect();
  const existing = await client.query(
    'SELECT 1 FROM pg_database WHERE datname = $1',
    ['juke']
  );
  if (existing.rowCount) {
    console.log('Database juke already exists');
  } else {
    await client.query('CREATE DATABASE juke');
    console.log('Created database juke');
  }

  const role = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [
    'juke',
  ]);
  if (role.rowCount) {
    await client.query('ALTER DATABASE juke OWNER TO juke');
  }
} catch (err) {
  console.error(err instanceof Error && err.message ? err.message : err);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
