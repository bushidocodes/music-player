import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const OLD_GCS_BUCKET = 'juke-1379.appspot.com';

function repoPath(rel: string) {
  return path.join(root, rel);
}

function libraryUrls(xml: string) {
  return [...xml.matchAll(/https?:\/\/[^\s<"]+/g)].map(
    (match) => new URL(match[0])
  );
}

function usesOldGcsBucket(url: URL) {
  if (url.hostname === OLD_GCS_BUCKET) return true;
  return url.pathname
    .split('/')
    .some((part) => decodeURIComponent(part) === OLD_GCS_BUCKET);
}

describe('leftover review nits', () => {
  it('keeps database config only in server/env/index.ts', () => {
    expect(existsSync(repoPath('server/env/index.ts'))).toBe(true);
    expect(existsSync(repoPath('server/env/development.ts'))).toBe(false);
    expect(existsSync(repoPath('server/env/production.ts'))).toBe(false);
  });

  it('seeds through bin/seed.ts without a bin/seed symlink', () => {
    expect(existsSync(repoPath('bin/seed.ts'))).toBe(true);
    expect(existsSync(repoPath('bin/seed'))).toBe(false);
    const pkg = JSON.parse(readFileSync(repoPath('package.json'), 'utf8'));
    expect(pkg.scripts.seed).toBe('tsx ./bin/seed.ts');
  });

  it('recognizes the old GCS bucket as a host or a path segment', () => {
    const oldUrl = new URL(
      'https://storage.googleapis.com/juke-1379.appspot.com/juke-music/a.mp3'
    );
    expect(usesOldGcsBucket(oldUrl)).toBe(true);
    expect(
      usesOldGcsBucket(new URL('https://juke-1379.appspot.com/a.mp3'))
    ).toBe(true);
    expect(
      usesOldGcsBucket(new URL('https://archive.org/download/x/a.mp3'))
    ).toBe(false);
  });

  it('drops the one-shot URL rewrite once music.xml has no GCS links', () => {
    const urls = libraryUrls(readFileSync(repoPath('music.xml'), 'utf8'));
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.some(usesOldGcsBucket)).toBe(false);
    expect(existsSync(repoPath('scripts/fix-music-xml.ts'))).toBe(false);
    expect(existsSync(repoPath('scripts/migrate-urls.ts'))).toBe(false);
  });

  it('documents the React Router major installed in package.json', () => {
    const pkg = JSON.parse(readFileSync(repoPath('package.json'), 'utf8'));
    const declared = String(pkg.dependencies['react-router-dom']);
    const major = declared.match(/\d+/)?.[0];
    expect(major).toBe('7');

    const readme = readFileSync(repoPath('README.md'), 'utf8');
    const claude = readFileSync(repoPath('CLAUDE.md'), 'utf8');
    expect(readme).toContain(`react-router-dom@${major}`);
    expect(claude).toContain(`React Router v${major}`);
    expect(readme.includes('react-router-dom@6')).toBe(false);
    expect(claude.includes('React Router v6')).toBe(false);
  });
});
