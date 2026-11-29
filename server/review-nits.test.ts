import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function repoPath(rel: string) {
  return path.join(root, rel);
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

  it('drops the one-shot URL rewrite once music.xml has no GCS links', () => {
    const xml = readFileSync(repoPath('music.xml'), 'utf8');
    expect(xml.includes('juke-1379.appspot.com')).toBe(false);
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
