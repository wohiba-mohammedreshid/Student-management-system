import assert from 'node:assert/strict';
import test from 'node:test';
import { isValidInitialPassword } from '../src/profileAccounts.js';

test('initial passwords must be between 12 and 256 characters', () => {
  assert.equal(isValidInitialPassword('x'.repeat(11)), false);
  assert.equal(isValidInitialPassword('x'.repeat(12)), true);
  assert.equal(isValidInitialPassword('x'.repeat(256)), true);
  assert.equal(isValidInitialPassword('x'.repeat(257)), false);
  assert.equal(isValidInitialPassword(null), false);
});
