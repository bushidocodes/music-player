import { describe, expect, it } from 'vitest';
import { artistNameMatches } from './artist-name-match';

describe('artistNameMatches', () => {
  it('matches a normal substring without regard to case', () => {
    expect(artistNameMatches('The Beatles', 'beat')).toBe(true);
    expect(artistNameMatches('The Beatles', 'BEATLES')).toBe(true);
    expect(artistNameMatches('The Beatles', 'stones')).toBe(false);
  });

  it('treats special characters as literal text', () => {
    expect(() => artistNameMatches('The Beatles', '(')).not.toThrow();
    expect(() => artistNameMatches('The Beatles', '*')).not.toThrow();
    expect(artistNameMatches('The Beatles', '(')).toBe(false);
    expect(artistNameMatches('The Beatles', '*')).toBe(false);
    expect(artistNameMatches('The Beatles', '.')).toBe(false);
    expect(artistNameMatches('Panic! at the Disco (Live)', '(')).toBe(true);
    expect(artistNameMatches('Star*', '*')).toBe(true);
  });

  it('matches every name when the query is empty or only whitespace', () => {
    expect(artistNameMatches('The Beatles', '')).toBe(true);
    expect(artistNameMatches('The Beatles', '   ')).toBe(true);
  });
});
