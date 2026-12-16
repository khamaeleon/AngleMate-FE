import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { ASPECTS, cropRectForImage, fitAspect, nextAspect, previewSize, toView } from '../frame';

describe('fitAspect', () => {
  test('3:4 container + 3:4 aspect = whole container', () => {
    assert.deepEqual(fitAspect({ width: 390, height: 520 }, ASPECTS['3:4']), { x: 0, y: 0, width: 390, height: 520 });
  });

  test('1:1 inside 3:4 is a centered square', () => {
    assert.deepEqual(fitAspect({ width: 390, height: 520 }, ASPECTS['1:1']), { x: 0, y: 65, width: 390, height: 390 });
  });

  test('9:16 inside 3:4 keeps full height and trims sides', () => {
    const r = fitAspect({ width: 390, height: 520 }, ASPECTS['9:16']);
    assert.equal(r.height, 520);
    assert.equal(r.width, 292.5);
    assert.equal(r.x, 48.75);
    assert.equal(r.y, 0);
  });
});

test('toView maps normalized points into the frame rect', () => {
  const frame = { x: 10, y: 20, width: 300, height: 400 };
  assert.deepEqual(toView(frame, [0, 0]), { x: 10, y: 20 });
  assert.deepEqual(toView(frame, [1, 1]), { x: 310, y: 420 });
  assert.deepEqual(toView(frame, [1 / 3, 0.5]), { x: 110, y: 220 });
});

describe('cropRectForImage', () => {
  test('3:4 photo cropped to 1:1 takes the middle square', () => {
    assert.deepEqual(cropRectForImage({ width: 3024, height: 4032 }, ASPECTS['1:1']), { x: 0, y: 504, width: 3024, height: 3024 });
  });

  test('crop rect stays inside the image with integer pixels', () => {
    const img = { width: 3000, height: 4001 };
    const r = cropRectForImage(img, ASPECTS['9:16']);
    assert.ok(Number.isInteger(r.x) && Number.isInteger(r.width));
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= img.width && r.y + r.height <= img.height);
  });
});

test('nextAspect cycles 3:4 → 1:1 → 9:16 → 3:4', () => {
  assert.equal(nextAspect('3:4'), '1:1');
  assert.equal(nextAspect('1:1'), '9:16');
  assert.equal(nextAspect('9:16'), '3:4');
});

test('previewSize keeps 3:4 and leaves room for the controls', () => {
  // 높이가 넉넉하면 화면 폭 그대로
  assert.deepEqual(previewSize(390, 1000, 270), { width: 390, height: 520 });
  // 탭바 때문에 높이가 모자라면 줄이고 폭도 3:4로
  assert.deepEqual(previewSize(390, 717, 270), { width: 335, height: 447 });
  // 아직 레이아웃 전(0)이면 폭 기준
  assert.deepEqual(previewSize(390, 0, 270), { width: 390, height: 520 });
});
