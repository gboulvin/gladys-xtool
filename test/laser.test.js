import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  SCENE_TRIGGER_KEYS,
  buildDiscoveredDevices,
} from '../src/devices/index.js';
import { TRIGGERS, laser, resetLaserState, triggersFor } from '../src/devices/laser.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { LASER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { STATUS } from '../src/xtool.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ host: '10.0.0.5' });
const machine = (body) => async () => ({ ok: true, text: async () => body });
const down = async () => {
  throw new Error('offline');
};

beforeEach(() => resetLaserState());

test('Gladys accepts the discovery payload and every feature is complete', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const feature of devices.flatMap((d) => d.features)) {
    assert.ok(feature.name);
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('triggersFor maps the status transitions to scene triggers', () => {
  assert.deepEqual(triggersFor(null, STATUS.WORKING), []);
  assert.deepEqual(triggersFor(STATUS.IDLE, STATUS.IDLE), []);
  assert.deepEqual(triggersFor(STATUS.IDLE, STATUS.WORKING), [TRIGGERS.JOB_STARTED]);
  assert.deepEqual(triggersFor(STATUS.WORKING, STATUS.IDLE), [TRIGGERS.JOB_FINISHED]);
  assert.deepEqual(triggersFor(STATUS.WORKING, STATUS.PAUSED), []);
  assert.deepEqual(triggersFor(STATUS.IDLE, STATUS.ERROR), [TRIGGERS.MACHINE_ERROR]);
  assert.deepEqual(triggersFor(STATUS.IDLE, STATUS.OFFLINE), [TRIGGERS.MACHINE_OFFLINE]);
});

test('refresh publishes the states, and fires events only on a change', async () => {
  const gladys = createFakeGladys();
  await laser.refresh(gladys, config, { fetchImpl: machine('0') });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is no transition');

  const { status, changed } = await laser.refresh(gladys, config, { fetchImpl: machine('1') });
  assert.deepEqual({ status, changed }, { status: STATUS.WORKING, changed: true });
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [TRIGGERS.JOB_STARTED],
  );
  assert.equal(gladys.fake.states.at(-2).state, 1, 'working = 1');

  await laser.refresh(gladys, config, { fetchImpl: machine('1') });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no repeat while nothing changes');

  await laser.refresh(gladys, config, { fetchImpl: down });
  assert.equal(gladys.fake.sceneEvents.at(-1).key, TRIGGERS.MACHINE_OFFLINE);
});

test('scene event data only carries declared keys, with primitive values', async () => {
  const gladys = createFakeGladys();
  await laser.refresh(gladys, config, { fetchImpl: machine('0') });
  await laser.refresh(gladys, config, { fetchImpl: machine('1') });
  const [{ key, data }] = gladys.fake.sceneEvents;
  const trigger = manifest.scene_triggers.find((entry) => entry.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const [name, value] of Object.entries(data)) {
    assert.ok(declared.includes(name), `data.${name} is not declared`);
    assert.equal(typeof value, 'string');
  }
  assert.equal(data.device, laser.deviceExternalId(gladys));
});

test('every trigger the code fires is declared, and vice versa', () => {
  const declared = manifest.scene_triggers.map((entry) => entry.key).sort();
  assert.deepEqual([...SCENE_TRIGGER_KEYS].sort(), declared);
});

test('refresh_status returns the declared outputs and fires no event', async () => {
  const gladys = createFakeGladys();
  await laser.refresh(gladys, config, { fetchImpl: machine('0') });
  const outputs = await SCENE_ACTIONS.refresh_status(gladys, { config, fetchImpl: machine('1') });
  assert.deepEqual(outputs, { status: STATUS.WORKING, working: true, online: true });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs).sort(), [...declared].sort());
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a scene event');
  // The transition is still reported by the next periodic read.
  await laser.refresh(gladys, config, { fetchImpl: machine('1') });
  assert.equal(gladys.fake.sceneEvents[0].key, TRIGGERS.JOB_STARTED);
});

test('the widget content is valid and follows the last status read', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[LASER_STATUS_WIDGET];
  const get = () => widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });
  assert.deepEqual(validateWidgetContent(await get()), []);

  await laser.refresh(gladys, config, { fetchImpl: machine('2') });
  const content = await get();
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].items[0].color, 'warning');
});

test('the widget refresh button answers a toast, and an unknown action fails', async () => {
  const gladys = createFakeGladys();
  const widget = WIDGETS[LASER_STATUS_WIDGET];
  const message = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    config,
    fetchImpl: machine('0'),
  });
  assert.ok(message.en);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});

test('startPush reads at once, then at the configured interval, until cleanup', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const gladys = createFakeGladys();
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    calls.push(url);
    return { ok: true, text: async () => '0' };
  };
  const stop = laser.startPush(gladys, normalizeConfig({ host: '10.0.0.5', poll_frequency: 30 }));
  try {
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls.length, 1);
    t.mock.timers.tick(30_000);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(calls.length, 2);
  } finally {
    stop();
    globalThis.fetch = original;
  }
  t.mock.timers.tick(60_000);
  assert.equal(calls.length, 2, 'no read after cleanup');
});
