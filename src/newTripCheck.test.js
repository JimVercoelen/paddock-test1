import { expect, test } from 'vitest';
import { checkNewTrip } from './newTripCheck.js';

test('accepts a name and 3 people, trimmed, ignoring empty fields', () => {
  const result = checkNewTrip(' Texel ', ['Anna', ' Ben ', '', 'Cas']);
  expect(result.ok).toBe(true);
  expect(result.name).toBe('Texel');
  expect(result.names).toEqual(['Anna', 'Ben', 'Cas']);
});

test('refuses an empty trip name', () => {
  const result = checkNewTrip('  ', ['Anna', 'Ben', 'Cas']);
  expect(result.ok).toBe(false);
  expect(result.errors.name).toBe('Give the trip a name.');
});

test('refuses the same name twice, whatever the capitals', () => {
  const result = checkNewTrip('Texel', ['Anna', 'Ben', 'anna']);
  expect(result.ok).toBe(false);
  expect(result.errors.people).toEqual(['', '', 'There is already an anna. Make the names different.']);
});

test('refuses fewer than 3 people, at the first empty field', () => {
  const result = checkNewTrip('Texel', ['Anna', 'Ben', '']);
  expect(result.ok).toBe(false);
  expect(result.errors.people).toEqual(['', '', 'A trip needs at least 3 people.']);
});
