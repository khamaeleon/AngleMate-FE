import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { searchTemplates } from '../search';

const items = [
  { id: 'thirds', name: { ko: '3분할', en: 'Rule of thirds' }, tip: { ko: '교차점에 두세요' } },
  { id: 'triangle', name: { ko: '삼각형', en: 'Triangle' }, tip: { ko: '소품 세 개를 꼭짓점에' } },
  { id: 'top_tri', name: { ko: '탑뷰 삼각형', en: 'Top-down triangle' }, tip: { ko: '위에서 내려다보며' } },
  { id: 'one_point', name: { ko: '원 포인트', en: 'One point' }, tip: { ko: '컵을 교차점 원에', en: 'cup on the circle' } },
];
const ids = (q: string) => searchTemplates(items, q).map((t) => t.id);

describe('searchTemplates', () => {
  test('empty or blank query gives nothing', () => {
    assert.deepEqual(ids(''), []);
    assert.deepEqual(ids('   '), []);
  });

  test('matches Korean and English names, ignoring case and spaces', () => {
    assert.deepEqual(ids('삼각형'), ['triangle', 'top_tri']);
    assert.deepEqual(ids('TRIANGLE'), ['triangle', 'top_tri']);
    assert.deepEqual(ids('3 분할'), ['thirds']);
  });

  test('name matches come before tip-only matches', () => {
    assert.deepEqual(ids('교차점'), ['thirds', 'one_point']);
    assert.deepEqual(ids('원'), ['one_point']);
    assert.deepEqual(ids('cup'), ['one_point']);
  });
});
