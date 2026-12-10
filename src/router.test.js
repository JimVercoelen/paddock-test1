import { expect, test } from 'vitest';
import { listHash, parseHash, tripHash } from './router.js';

test('a trip address leads back to that trip', () => {
  expect(parseHash(tripHash('a b/c'))).toEqual({ view: 'trip', tripId: 'a b/c' });
});

test.each(['', '#', listHash(), '#/trip/', '#/nowhere', '#/trip/%E0'])('"%s" shows the list', (hash) => {
  expect(parseHash(hash)).toEqual({ view: 'list' });
});
