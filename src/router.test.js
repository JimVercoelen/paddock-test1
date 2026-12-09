import { expect, test } from 'vitest';
import { parseRoute } from './router.js';

test.each([
  ['', { screen: 'list' }],
  ['#/', { screen: 'list' }],
  ['#/new', { screen: 'new' }],
  ['#/trip/abc', { screen: 'trip', tripId: 'abc' }],
  ['#/trip/abc/cost/new', { screen: 'cost', tripId: 'abc', costId: null }],
  ['#/trip/abc/cost/xyz', { screen: 'cost', tripId: 'abc', costId: 'xyz' }],
  ['#/trip/abc/settle', { screen: 'settle', tripId: 'abc' }],
  ['#/nonsense', { screen: 'unknown' }],
])('reads the address "%s"', (hash, route) => {
  expect(parseRoute(hash)).toEqual(route);
});
