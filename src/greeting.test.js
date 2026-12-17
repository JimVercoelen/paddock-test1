import { expect, test } from 'vitest';
import { greeting } from './greeting.js';

test('greeting returns the name', () => {
  expect(greeting('Starter')).toBe('Starter');
});
