import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { WIDGETS, ZONES_STATUS_WIDGET, refreshWidgets } from '../src/widgets.js';
import { createService, rawZone } from './helpers.js';

const widget = WIDGETS[ZONES_STATUS_WIDGET];

test('the content is rendered exactly as sent', async () => {
  const { service } = await createService([
    rawZone(),
    rawZone({ mac: 'AA:BB:CC:02', name: 'Bedroom', mode: 3, boiler: 0 }),
  ]);
  await service.refresh();
  for (const language of ['en', 'fr', 'de', 'es']) {
    assert.deepEqual(
      validateWidgetContent(await widget.get(service, { settings: {}, language })),
      [],
    );
  }
});

test('the live tiles reference features of the discovered devices', async () => {
  const { gladys, service } = await createService([rawZone()]);
  const devices = await service.discover();
  const ids = new Set(devices.flatMap((d) => d.features.map((f) => f.external_id)));
  const tiles = (await widget.get(service, { language: 'en' })).components.filter(
    (c) => c.device_feature,
  );
  assert.equal(tiles.length, 1);
  assert.ok(ids.has(tiles[0].device_feature));
  assert.ok(gladys);
});

test('without zones the widget explains what to do', async () => {
  const { service } = await createService([]);
  const content = await widget.get(service, { language: 'en' });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button reads the zones and answers a short toast', async () => {
  const { service } = await createService([rawZone()]);
  const toast = await widget.action(service, { actionKey: 'refresh' });
  assert.ok(toast.en && toast.en.length <= 200);
  assert.equal(service.zones.size, 1);
});

test('an unknown widget action fails', async () => {
  const { service } = await createService([]);
  await assert.rejects(widget.action(service, { actionKey: 'x' }), /Unknown widget action/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
