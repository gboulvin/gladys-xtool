import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STATUS, fetchStatus, parseStatus } from '../src/xtool.js';

const answer =
  (body, ok = true) =>
  async () => ({ ok, text: async () => body });

test('parseStatus understands bare text, numbers and JSON', () => {
  assert.equal(parseStatus('0'), STATUS.IDLE);
  assert.equal(parseStatus('1'), STATUS.WORKING);
  assert.equal(parseStatus('{"result":"ok","working":"2"}'), STATUS.PAUSED);
  assert.equal(parseStatus('{"status":"ERROR"}'), STATUS.ERROR);
  assert.equal(parseStatus('{"foo":1}'), STATUS.UNKNOWN);
  assert.equal(parseStatus('???'), STATUS.UNKNOWN);
});

test('fetchStatus calls the port of the model family', async () => {
  const urls = [];
  const spy = async (url) => {
    urls.push(url);
    return { ok: true, text: async () => '1' };
  };
  assert.equal(
    await fetchStatus({ host: '10.0.0.5', model_family: 'd_series' }, spy),
    STATUS.WORKING,
  );
  await fetchStatus({ host: '10.0.0.5', model_family: 'm_series' }, spy);
  assert.match(urls[0], /^http:\/\/10\.0\.0\.5:8080\//);
  assert.match(urls[1], /^http:\/\/10\.0\.0\.5:8087\//);
});

test('fetchStatus resolves offline on a network error, an HTTP error or no host', async () => {
  const config = { host: '10.0.0.5', model_family: 'd_series' };
  const boom = async () => {
    throw new Error('ECONNREFUSED');
  };
  assert.equal(await fetchStatus(config, boom), STATUS.OFFLINE);
  assert.equal(await fetchStatus(config, answer('', false)), STATUS.OFFLINE);
  assert.equal(await fetchStatus({ ...config, host: '' }, boom), STATUS.OFFLINE);
});
