import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import raw from '../../templates/templates.json';
import { frameToPhoto, initialTracker, iou, mainTarget, targetError, track, type Box, type Target } from '../accuracy';
import { loadTemplates } from '../validate';

const close = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;
const PHOTO = 3 / 4;

describe('mainTarget', () => {
  const byId = Object.fromEntries(loadTemplates(raw).map((t) => [t.id, t]));

  test('two_point picks the main point, not the sub one', () => {
    const t = mainTarget(byId.two_point.shapes);
    assert.equal(t?.kind, 'point');
    assert.deepEqual(t?.kind === 'point' ? t.center : null, [0.3333, 0.6667]);
  });

  test('t_line uses the person box', () => {
    const t = mainTarget(byId.t_line.shapes);
    assert.equal(t?.kind, 'rect');
    assert.equal(t?.index, 3);
  });

  test('plain thirds has no target', () => assert.equal(mainTarget(byId.thirds.shapes), null));
});

describe('frameToPhoto', () => {
  test('same aspect as the photo = identity', () => {
    const b = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    assert.deepEqual(frameToPhoto(b, PHOTO, PHOTO), b);
  });

  test('9:16 analysis frame is the middle 75% of the 3:4 photo width', () => {
    const r = frameToPhoto({ x: 0, y: 0, width: 1, height: 1 }, 9 / 16, PHOTO);
    assert.ok(close(r.x, 0.125) && close(r.width, 0.75) && close(r.y, 0) && close(r.height, 1));
  });

  test('front camera is mirrored horizontally', () => {
    const r = frameToPhoto({ x: 0.1, y: 0, width: 0.2, height: 0.5 }, PHOTO, PHOTO, true);
    assert.ok(close(r.x, 0.7));
  });
});

test('iou', () => {
  const a = { x: 0, y: 0, width: 1, height: 1 };
  assert.equal(iou(a, a), 1);
  assert.equal(iou(a, { x: 2, y: 2, width: 1, height: 1 }), 0);
  assert.ok(close(iou(a, { x: 0.5, y: 0, width: 1, height: 1 }), 1 / 3));
});

describe('targetError', () => {
  const point: Target = { kind: 'point', index: 0, center: [0.5, 0.5], r: 0.1 };
  const boxAt = (cx: number, cy: number, s = 0.1): Box => ({ x: cx - s / 2, y: cy - s / 2, width: s, height: s });

  test('subject centered on the point is perfect', () => assert.ok(close(targetError(boxAt(0.5, 0.5), point, PHOTO), 0)));
  test('on the circle edge = 1 (green limit)', () => assert.ok(close(targetError(boxAt(0.6, 0.5), point, PHOTO), 1)));
  test('two radii away = 2 (yellow limit)', () => assert.ok(close(targetError(boxAt(0.7, 0.5), point, PHOTO), 2)));
  test('vertical distance is measured in width units', () => {
    // 세로 0.075 = 폭 단위 0.1 (3:4) → 반지름과 같음
    assert.ok(close(targetError(boxAt(0.5, 0.575), point, PHOTO), 1));
  });

  const rect: Target = { kind: 'rect', index: 0, rect: { x: 0.4, y: 0.4, width: 0.2, height: 0.4 } };
  test('rect: exact overlap = 0, IoU 0.6 = 1, IoU 0.3 = 2', () => {
    assert.ok(close(targetError(rect.rect, rect, PHOTO), 0));
    // 폭만 줄여서 IoU 0.6 / 0.3 만들기
    assert.ok(close(targetError({ ...rect.rect, width: 0.12 }, rect, PHOTO), 1));
    assert.ok(close(targetError({ ...rect.rect, width: 0.06 }, rect, PHOTO), 2));
  });
});

describe('track (smoothing + hysteresis)', () => {
  const feed = (errors: (number | null)[]) => errors.reduce((t, e) => track(t, e), initialTracker);

  test('steady good measurements → green', () => assert.equal(feed([0.3, 0.4, 0.2]).status, 'green'));
  test('far away → red', () => assert.equal(feed([3, 3, 3]).status, 'red'));
  test('one noisy frame does not flip green to red', () => assert.equal(feed([0.5, 0.5, 0.5, 0.5, 3]).status, 'green'));
  test('hovering just past the green edge stays green', () => assert.equal(feed([0.9, 1.1, 1.1, 1.1, 1.1]).status, 'green'));
  test('from yellow, needs clearly inside to turn green', () => {
    const yellow = feed([1.5, 1.5, 1.5, 1.5, 1.5]);
    assert.equal(yellow.status, 'yellow');
    assert.equal(feed([1.5, 1.5, 1.5, 1.5, 1.5, 0.95]).status, 'yellow');
  });
  test('subject lost for 3 frames → none', () => {
    assert.equal(feed([0.2, null, null]).status, 'green');
    assert.equal(feed([0.2, null, null, null]).status, 'none');
  });
});
