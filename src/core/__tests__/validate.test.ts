import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTemplates, templateErrors } from '../validate';

const valid = {
  id: 'one_point',
  version: 1,
  name: { ko: '1 point', en: '1 point' },
  category: 'cafe',
  recommendedZoom: 2,
  shapes: [
    { type: 'grid', rows: 3, cols: 3 },
    { type: 'point', center: [0.67, 0.33], r: 0.16, style: 'dashed', target: true },
  ],
  tip: { ko: '주인공을 교차점에' },
  examples: [],
  premium: false,
};

test('a valid template has no errors', () => {
  assert.deepEqual(templateErrors(valid), []);
});

test('out-of-range coordinates are rejected', () => {
  const bad = { ...valid, shapes: [{ type: 'point', center: [1.2, 0.3], r: 0.1, style: 'dashed' }] };
  assert.deepEqual(templateErrors(bad), ['shapes[0]: point.center out of range']);
});

test('unknown shape types are rejected', () => {
  const bad = { ...valid, shapes: [{ type: 'hexagon' }] };
  assert.equal(templateErrors(bad)[0], 'shapes[0]: unknown shape type: hexagon');
});

test('loadTemplates drops invalid and duplicate entries and reports them', () => {
  const reported: string[] = [];
  const out = loadTemplates([valid, { ...valid }, { ...valid, id: 'Bad-ID' }], (id) => reported.push(id));
  assert.equal(out.length, 1);
  assert.deepEqual(reported, ['one_point', 'Bad-ID']);
});

test('non-array input yields no templates', () => {
  assert.deepEqual(loadTemplates({ foo: 1 }), []);
});

test('any snake_case category is accepted (list is server-managed), malformed ones are not', () => {
  assert.deepEqual(templateErrors({ ...valid, category: 'night_view' }), []);
  for (const category of ['Night', '', 3, undefined]) {
    assert.deepEqual(templateErrors({ ...valid, category }), ['category must be snake_case'], String(category));
  }
});

test('aspect, angle and howTo are optional and accepted when well formed', () => {
  const t = { ...valid, aspect: '9:16', angle: 'low', howTo: { ko: ['폰을 무릎 높이로', '발끝을 아래 선에'] } };
  assert.deepEqual(templateErrors(t), []);
});

test('bad aspect, angle and howTo are rejected', () => {
  assert.deepEqual(templateErrors({ ...valid, aspect: '4:3' }), ['aspect must be 3:4|1:1|9:16']);
  assert.deepEqual(templateErrors({ ...valid, angle: 'side' }), ['angle must be low|eye|high|top']);
  assert.deepEqual(templateErrors({ ...valid, howTo: { ko: ['ok', ' '] } }), ['howTo.ko must be 0..6 non-empty strings']);
  assert.deepEqual(templateErrors({ ...valid, howTo: { ko: Array(7).fill('x') } }), ['howTo.ko must be 0..6 non-empty strings']);
  assert.deepEqual(templateErrors({ ...valid, howTo: { ko: ['a'], en: [1] } }), ['howTo.en must be 0..6 non-empty strings']);
});
