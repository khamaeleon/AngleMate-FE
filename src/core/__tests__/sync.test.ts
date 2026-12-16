import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import raw from '../../templates/templates.json';
import { applyTemplateSync, categoriesFromSync, categoryLabel, categoryTabs, type TemplateSet } from '../sync';
import type { Template } from '../types';
import { loadTemplates } from '../validate';

const all = loadTemplates(raw);
const bundled: TemplateSet = { cursor: 0, templates: all };
const ids = (s: TemplateSet | null) => s?.templates.map((t) => t.id);
const edit = (t: Template, over: Partial<Template>): Template => ({ ...t, ...over });

describe('applyTemplateSync: full (since=0)', () => {
  test('full response follows order too', () => {
    const res = applyTemplateSync(bundled, { cursor: 15, templates: raw.slice(0, 2), removed: [], order: [all[1].id, all[0].id] });
    assert.deepEqual(ids(res), [all[1].id, all[0].id]);
  });

  test('valid response replaces the list and takes the cursor', () => {
    const res = applyTemplateSync(bundled, { cursor: 15, templates: raw.slice(0, 3), removed: [] });
    assert.equal(res?.cursor, 15);
    assert.deepEqual(ids(res), all.slice(0, 3).map((t) => t.id));
  });

  test('invalid entries are dropped, valid ones kept', () => {
    const dropped: string[] = [];
    const res = applyTemplateSync(bundled, { cursor: 1, templates: [raw[0], { id: 'broken' }] }, (id) => dropped.push(id));
    assert.equal(res?.templates.length, 1);
    assert.deepEqual(dropped, ['broken']);
  });

  test('garbage or empty responses keep the current list (null)', () => {
    for (const json of [null, 'html', { error: 'x' }, { templates: raw }, { cursor: -1, templates: raw }, { cursor: 3, templates: [] }]) {
      assert.equal(applyTemplateSync(bundled, json), null);
    }
  });
});

describe('applyTemplateSync: incremental', () => {
  const cached: TemplateSet = { cursor: 20, templates: all.slice(0, 3) };
  const [a, b, c] = cached.templates;

  test('changed replaced in place, new appended, removed dropped', () => {
    const fresh = edit(all[5], {});
    const res = applyTemplateSync(cached, {
      cursor: 25,
      templates: [edit(b, { version: 2, recommendedZoom: 3 }), fresh],
      removed: [a.id],
    });
    assert.equal(res?.cursor, 25);
    assert.deepEqual(ids(res), [b.id, c.id, fresh.id]);
    assert.equal(res?.templates[0].recommendedZoom, 3);
  });

  test('no changes keeps the same templates and cursor', () => {
    const res = applyTemplateSync(cached, { cursor: 20, templates: [], removed: [] });
    assert.deepEqual(res, cached);
  });

  test('cursor never goes backwards', () => {
    assert.equal(applyTemplateSync(cached, { cursor: 5, templates: [], removed: [] })?.cursor, 20);
  });

  test('an invalid update keeps the old version', () => {
    const res = applyTemplateSync(cached, { cursor: 21, templates: [{ ...b, shapes: [{ type: 'hexagon' }] }], removed: [] });
    assert.deepEqual(res?.templates[1], b);
  });

  test('removing everything returns null', () => {
    assert.equal(applyTemplateSync(cached, { cursor: 30, templates: [], removed: [a.id, b.id, c.id] }), null);
  });

  test('order-only response reorders the cached list', () => {
    const res = applyTemplateSync(cached, { cursor: 20, templates: [], removed: [], order: [c.id, a.id, b.id] });
    assert.deepEqual(ids(res), [c.id, a.id, b.id]);
    assert.equal(res?.cursor, 20);
  });

  test('order: unknown ids ignored, ids missing from order keep relative position at the end', () => {
    const fresh = all[5];
    const res = applyTemplateSync(cached, { cursor: 21, templates: [fresh], removed: [], order: ['ghost', b.id, fresh.id] });
    assert.deepEqual(ids(res), [b.id, fresh.id, a.id, c.id]);
  });

  test('malformed order is ignored', () => {
    for (const order of ['x', [1, 2], null]) {
      const res = applyTemplateSync(cached, { cursor: 20, templates: [], removed: [], order });
      assert.deepEqual(ids(res), [a.id, b.id, c.id]);
    }
  });
});

const CATS = [
  { id: 'basic', name: { ko: '기본', en: 'Basic' } },
  { id: 'cafe', name: { ko: '카페', en: 'Cafe' } },
  { id: 'night', name: { ko: '야경', en: 'Night' } },
];

test('categoriesFromSync keeps only well-formed entries', () => {
  const res = categoriesFromSync({ categories: [...CATS, { id: 'Bad Id', name: { ko: 'x', en: 'x' } }, { id: 'x' }] });
  assert.deepEqual(res, CATS);
  for (const json of [null, {}, { categories: [] }, { categories: [{ id: 'x' }] }]) assert.equal(categoriesFromSync(json), null);
});

test('categoryTabs: all + used categories in list order, unknown ones appended by id', () => {
  const templates = [edit(all[0], { category: 'cafe' }), edit(all[1], { category: 'basic' }), edit(all[2], { category: 'new_cat' })];
  assert.deepEqual(categoryTabs(CATS, templates), [
    { key: 'all', label: '전체' },
    { key: 'basic', label: '기본' },
    { key: 'cafe', label: '카페' },
    { key: 'new_cat', label: 'new_cat' },
  ]);
});

test('categoryLabel falls back to the id', () => {
  assert.equal(categoryLabel(CATS, 'night'), '야경');
  assert.equal(categoryLabel(CATS, 'unknown'), 'unknown');
});
