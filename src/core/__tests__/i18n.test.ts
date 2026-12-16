import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLang, pick, pickLines, tr } from '../i18n';
import { categoryLabel, categoryTabs } from '../sync';

test('tr fills placeholders per language', () => {
  assert.equal(tr('ko', 'my.useCount', { n: 3 }), '3회');
  assert.equal(tr('en', 'card.a11y', { name: 'Thirds' }), 'Shoot with Thirds');
});

test('pick falls back to Korean when English is missing or blank', () => {
  assert.equal(pick('en', { ko: '3분할', en: 'Thirds' }), 'Thirds');
  assert.equal(pick('en', { ko: '3분할' }), '3분할');
  assert.equal(pick('en', { ko: '3분할', en: ' ' }), '3분할');
  assert.equal(pick('ko', { ko: '3분할', en: 'Thirds' }), '3분할');
  assert.deepEqual(pickLines('en', { ko: ['가'] }), ['가']);
  assert.deepEqual(pickLines('en', { ko: ['가'], en: ['a'] }), ['a']);
});

test('parseLang defaults to Korean', () => {
  assert.equal(parseLang('en'), 'en');
  assert.equal(parseLang('fr'), 'ko');
  assert.equal(parseLang(undefined), 'ko');
});

test('category tabs and labels follow the language', () => {
  const cats = [{ id: 'cafe', name: { ko: '카페', en: 'Cafe' } }];
  const tpl = [{ category: 'cafe' }] as any;
  assert.deepEqual(categoryTabs(cats, tpl, 'en'), [{ key: 'all', label: 'All' }, { key: 'cafe', label: 'Cafe' }]);
  assert.equal(categoryLabel(cats, 'cafe', 'en'), 'Cafe');
  assert.equal(categoryLabel(cats, 'cafe'), '카페');
});
