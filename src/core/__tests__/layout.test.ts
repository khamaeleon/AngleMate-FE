import { test } from 'node:test';
import assert from 'node:assert/strict';
import { arrowHead, layoutShapes, svgPath } from '../layout';

test('svgPath builds an SVG path string, closing only when asked', () => {
  const pts = [{ x: 0, y: 0 }, { x: 10.123, y: 5 }, { x: 3, y: 8 }];
  assert.equal(svgPath(pts, true), 'M0 0 L10.12 5 L3 8 Z');
  assert.equal(svgPath(pts, false), 'M0 0 L10.12 5 L3 8');
  assert.equal(svgPath([], true), '');
});

const frame = { x: 0, y: 0, width: 300, height: 400 };
const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

test('3x3 grid becomes 4 lines on the thirds', () => {
  const p = layoutShapes([{ type: 'grid', rows: 3, cols: 3 }], frame);
  assert.equal(p.length, 4);
  const xs = p.filter((l) => l.kind === 'line' && l.a.x === l.b.x).map((l) => (l.kind === 'line' ? l.a.x : 0));
  assert.deepEqual(xs, [100, 200]);
});

test('point radius is relative to frame width; main point is strong', () => {
  const [c] = layoutShapes([{ type: 'point', center: [1 / 3, 0.5], r: 0.1, style: 'dashed', role: 'main' }], frame);
  assert.equal(c.kind, 'circle');
  if (c.kind !== 'circle') return;
  assert.ok(close(c.c.x, 100) && close(c.c.y, 200));
  assert.equal(c.r, 30);
  assert.equal(c.dashed, true);
  assert.equal(c.weight, 'strong');
});

test('arrow = shaft + head whose tip is the arrow end', () => {
  const p = layoutShapes([{ type: 'arrow', from: [0, 0.5], to: [1, 0.5], style: 'dashed' }], frame);
  assert.equal(p.length, 2);
  const head = p[1];
  assert.equal(head.kind, 'poly');
  if (head.kind !== 'poly') return;
  assert.deepEqual(head.pts[1], { x: 300, y: 200 });
  assert.equal(head.dashed, false);
});

test('arrowHead points back from the tip, symmetric around the shaft', () => {
  const [l, r] = arrowHead({ x: 0, y: 0 }, { x: 10, y: 0 }, 2);
  assert.ok(l.x < 10 && r.x < 10);
  assert.ok(close(l.y, -r.y));
});

test('roundRect maps x,y,w,h into pixels', () => {
  const [r] = layoutShapes([{ type: 'roundRect', rect: [0.4, 0.38, 0.2, 0.5], style: 'solid', target: true }], frame);
  assert.equal(r.kind, 'rrect');
  if (r.kind !== 'rrect') return;
  assert.ok(close(r.rect.x, 120) && close(r.rect.y, 152) && close(r.rect.width, 60) && close(r.rect.height, 200));
  assert.equal(r.weight, 'strong');
});

test('each primitive remembers which template shape it came from', () => {
  const p = layoutShapes(
    [
      { type: 'grid', rows: 3, cols: 3 },
      { type: 'arrow', from: [0, 0], to: [1, 1], style: 'solid' },
    ],
    frame,
  );
  assert.deepEqual(p.map((x) => x.src), [0, 0, 0, 0, 1, 1]);
});
