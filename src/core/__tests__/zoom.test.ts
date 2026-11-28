import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { availablePresets, formatZoom, nearestPreset, toRaw, zoomScale } from '../zoom';

describe('iPhone with ultra-wide (raw 1 = 0.5x)', () => {
  const scale = zoomScale(1, 0.5);

  test('scale is 2', () => assert.equal(scale, 2));
  test('2x displayable = raw 4', () => assert.equal(toRaw(2, scale, 1, 30), 4));
  test('presets include 0.5x', () => assert.deepEqual(availablePresets(1, 30, scale), [0.5, 1, 2, 3, 5]));
});

describe('device without ultra-wide', () => {
  const scale = zoomScale(1, 1);

  test('presets start at 1x', () => assert.deepEqual(availablePresets(1, 8, scale), [1, 2, 3, 5]));
  test('0.5x recommendation falls back to 1x', () => assert.equal(nearestPreset(0.5, availablePresets(1, 8, scale)), 1));
  test('raw zoom is clamped to device max', () => assert.equal(toRaw(5, scale, 1, 4), 4));
});

test('missing controller values fall back to scale 1', () => {
  assert.equal(zoomScale(undefined, undefined), 1);
  assert.equal(zoomScale(0, 1), 1);
});

test('front camera with a fixed lens still offers 1x', () => {
  assert.deepEqual(availablePresets(1, 1, 1), [1]);
});

test('formatZoom', () => {
  assert.equal(formatZoom(0.5), '.5');
  assert.equal(formatZoom(2), '2x');
});
