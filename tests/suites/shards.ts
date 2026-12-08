// The per-route checks run on every route of every city, so each is split over several test files
// that vitest runs on all cores at once. A city's routes sit side by side in ROUTES and its first is
// often the costliest, so routes are dealt out in a snake (0 1 2 3 3 2 1 0 0 1 ...), not in turn.
import { ROUTES } from '../../src/world/routes';

/** The file (of n) that the i-th item goes to. */
export const snake = (i: number, n: number) => {
  const m = i % (2 * n);
  return m < n ? m : 2 * n - 1 - m;
};

/** The routes that file k (counting from 0) of n checks. */
export const routeShard = (k: number, n: number, ids: string[] = Object.keys(ROUTES)) => ids.filter((_, i) => snake(i, n) === k);
