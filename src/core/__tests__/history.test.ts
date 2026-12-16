import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyHistory, parseHistory, recordUse, resolveTemplates, topIds } from '../history';

describe('recordUse', () => {
  test('moves id to front without duplicates and counts', () => {
    let h = recordUse(emptyHistory(), 'a');
    h = recordUse(h, 'b');
    h = recordUse(h, 'a');
    assert.deepEqual(h.recent, ['a', 'b']);
    assert.deepEqual(h.counts, { a: 2, b: 1 });
  });

  test('keeps at most 10 recent ids', () => {
    let h = emptyHistory();
    for (let i = 0; i < 12; i++) h = recordUse(h, `t${i}`);
    assert.equal(h.recent.length, 10);
    assert.equal(h.recent[0], 't11');
  });

  test('does not mutate the input', () => {
    const h = emptyHistory();
    recordUse(h, 'a');
    assert.deepEqual(h, emptyHistory());
  });
});

describe('topIds', () => {
  test('orders by count, ties by recency', () => {
    let h = emptyHistory();
    for (const id of ['a', 'b', 'b', 'c', 'a']) h = recordUse(h, id);
    // a:2, b:2, c:1 — a 가 더 최근
    assert.deepEqual(topIds(h, 2), ['a', 'b']);
    assert.deepEqual(topIds(h, 5), ['a', 'b', 'c']);
  });
});

describe('parseHistory', () => {
  test('null or garbage gives empty', () => {
    assert.deepEqual(parseHistory(null), emptyHistory());
    assert.deepEqual(parseHistory('garbage'), emptyHistory());
    assert.deepEqual(parseHistory('{"recent":3}'), emptyHistory());
  });

  test('valid json round-trips', () => {
    const h = recordUse(emptyHistory(), 'a');
    assert.deepEqual(parseHistory(JSON.stringify(h)), h);
  });
});

describe('resolveTemplates', () => {
  test('skips ids that no longer exist, keeps order', () => {
    const ts = [{ id: 'a' }, { id: 'b' }];
    assert.deepEqual(resolveTemplates(['b', 'gone', 'a'], ts), [{ id: 'b' }, { id: 'a' }]);
  });
});
