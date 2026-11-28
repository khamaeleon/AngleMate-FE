import { test } from 'node:test';
import assert from 'node:assert/strict';
import raw from '../../templates/templates.json';
import { loadTemplates, templateErrors } from '../validate';

test('every bundled template is valid', () => {
  for (const t of raw as unknown[]) {
    assert.deepEqual(templateErrors(t), [], (t as { id: string }).id);
  }
});

test('15 bundled templates load with unique ids', () => {
  assert.equal(loadTemplates(raw).length, 15);
});

test('every template except plain thirds has a target for phase-2 feedback', () => {
  for (const t of loadTemplates(raw)) {
    if (t.id === 'thirds' || t.id === 'two_thirds') continue;
    assert.ok(
      t.shapes.some((s) => (s.type === 'point' || s.type === 'roundRect') && s.target),
      `${t.id} has no target`,
    );
  }
});
