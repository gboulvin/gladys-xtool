import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, cleanHost, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('cleanHost keeps a bare host and strips scheme, port and path', () => {
  assert.equal(cleanHost('192.168.1.50'), '192.168.1.50');
  assert.equal(cleanHost(' http://xtool.local:8080/system?x=1 '), 'xtool.local');
  assert.equal(cleanHost('bad host/../'), '');
  assert.equal(cleanHost(undefined), '');
});

test('normalizeConfig coerces and clamps the refresh interval', () => {
  assert.equal(normalizeConfig({ poll_frequency: '60' }).poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 1 }).poll_frequency, 10);
  assert.equal(normalizeConfig({ poll_frequency: 99999 }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 30);
});

test('normalizeConfig falls back to the default model family', () => {
  assert.equal(normalizeConfig({ model_family: 'm_series' }).model_family, 'm_series');
  assert.equal(normalizeConfig({ model_family: 'nope' }).model_family, 'd_series');
});
