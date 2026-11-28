import { test } from 'node:test';
import assert from 'node:assert/strict';
import raw from '../../templates/templates.json';
import { templatesFromSync } from '../sync';

test('valid API response yields its templates', () => {
  const res = templatesFromSync({ cursor: 15, templates: raw, removed: [] });
  assert.equal(res?.length, 15);
});

test('invalid entries are dropped, valid ones kept', () => {
  const dropped: string[] = [];
  const res = templatesFromSync({ templates: [raw[0], { id: 'broken' }] }, (id) => dropped.push(id));
  assert.equal(res?.length, 1);
  assert.deepEqual(dropped, ['broken']);
});

test('garbage or empty responses fall back (null)', () => {
  for (const json of [null, 'html', { error: 'x' }, { templates: [] }, { templates: [{ id: 'broken' }] }]) {
    assert.equal(templatesFromSync(json), null);
  }
});
