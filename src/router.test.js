import { expect, test } from 'vitest';
import { costHash, listHash, parseHash, tripHash } from './router.js';

test('a trip address leads back to that trip', () => {
  expect(parseHash(tripHash('a b/c'))).toEqual({ view: 'trip', tripId: 'a b/c' });
});

test('the address of a new or an existing cost leads back to it', () => {
  expect(parseHash(costHash('t 1'))).toEqual({ view: 'cost', tripId: 't 1', costId: null });
  expect(parseHash(costHash('t 1', 'c/1'))).toEqual({ view: 'cost', tripId: 't 1', costId: 'c/1' });
});

test.each(['', '#', listHash(), '#/trip/', '#/nowhere', '#/trip/%E0'])('"%s" shows the list', (hash) => {
  expect(parseHash(hash)).toEqual({ view: 'list' });
});
