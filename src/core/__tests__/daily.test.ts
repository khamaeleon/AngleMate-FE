import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyPick } from '../daily';

describe('dailyPick', () => {
  test('returns undefined for an empty list', () => {
    assert.equal(dailyPick([], new Date(2026, 11, 17)), undefined);
  });

  test('same local day gives the same item', () => {
    const items = ['a', 'b', 'c'];
    assert.equal(dailyPick(items, new Date(2026, 11, 17, 0, 1)), dailyPick(items, new Date(2026, 11, 17, 23, 59)));
  });

  test('next day moves to the next item', () => {
    const items = ['a', 'b', 'c'];
    const today = dailyPick(items, new Date(2026, 11, 17, 12))!;
    const tomorrow = dailyPick(items, new Date(2026, 11, 18, 12))!;
    assert.equal(items.indexOf(tomorrow), (items.indexOf(today) + 1) % items.length);
  });
});
