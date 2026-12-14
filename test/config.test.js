import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig trims the e-mail and coerces the interval', () => {
  const config = normalizeConfig({
    email: ' me@example.com ',
    password: 'x',
    poll_frequency: '300',
  });
  assert.equal(config.email, 'me@example.com');
  assert.equal(config.poll_frequency, 300);
});

test('the refresh interval never goes under one minute', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 60);
  assert.equal(
    normalizeConfig({ poll_frequency: 'abc' }).poll_frequency,
    DEFAULT_CONFIG.poll_frequency,
  );
});
