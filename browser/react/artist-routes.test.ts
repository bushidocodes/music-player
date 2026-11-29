// @vitest-environment happy-dom

import { createRoutesFromElements, matchRoutes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { appRouteElement } from './index';

describe('artist routes', () => {
  it('opens an artist on the albums tab instead of an empty page', () => {
    const matches = matchRoutes(
      createRoutesFromElements(appRouteElement()),
      '/artists/5'
    );
    expect(matches).not.toBeNull();
    const leaf = matches!.at(-1);
    const element = leaf?.route.element as {
      props?: { to?: string; replace?: boolean };
    } | null;
    expect(leaf?.route.index).toBe(true);
    expect(element?.props?.to).toBe('albums');
    expect(element?.props?.replace).toBe(true);
  });
});
