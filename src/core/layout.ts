import { lengthToView, toView } from './frame';
import type { Rect, Shape, Vec } from './types';

// 템플릿 도형을 화면 픽셀 단위의 그리기 명령으로 바꾼다.
// 렌더러(Skia)는 이 결과만 그리면 되므로 좌표 계산은 전부 여기서 테스트한다.

export type Weight = 'grid' | 'normal' | 'strong';

export type Primitive = (
  | { kind: 'line'; a: Vec; b: Vec; dashed: boolean; weight: Weight }
  | { kind: 'circle'; c: Vec; r: number; dashed: boolean; weight: Weight }
  | { kind: 'poly'; pts: Vec[]; closed: boolean; dashed: boolean; weight: Weight }
  | { kind: 'rrect'; rect: Rect; radius: number; dashed: boolean; weight: Weight }
) & {
  /** 이 그리기 명령을 만든 템플릿 도형의 index (피드백 색칠 대상 찾기용) */
  src?: number;
};

/**
 * 꼭짓점 목록 → SVG 경로 문자열 ("M x y L x y ... Z").
 * Skia 의 Path 빌더 API 는 버전마다 바뀌므로, 모든 버전이 받는 SVG 문자열로 그린다.
 */
export function svgPath(pts: Vec[], closed: boolean): string {
  if (pts.length === 0) return '';
  const r = (n: number) => Math.round(n * 100) / 100;
  const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${r(p.x)} ${r(p.y)}`).join(' ');
  return closed ? `${d} Z` : d;
}

/** 화살표 머리 두 끝점 (to 에서 뒤로 len 만큼, ±angle) */
export function arrowHead(from: Vec, to: Vec, len: number, angle = Math.PI / 7): [Vec, Vec] {
  const theta = Math.atan2(to.y - from.y, to.x - from.x);
  const left = theta + Math.PI - angle;
  const right = theta + Math.PI + angle;
  return [
    { x: to.x + len * Math.cos(left), y: to.y + len * Math.sin(left) },
    { x: to.x + len * Math.cos(right), y: to.y + len * Math.sin(right) },
  ];
}

export function layoutShapes(shapes: Shape[], frame: Rect): Primitive[] {
  const out: Primitive[] = [];
  const unit = frame.width;
  shapes.forEach((s, index) => {
    const start = out.length;
    switch (s.type) {
      case 'grid': {
        for (let i = 1; i < s.cols; i++) {
          const x = frame.x + (frame.width * i) / s.cols;
          out.push({ kind: 'line', a: { x, y: frame.y }, b: { x, y: frame.y + frame.height }, dashed: false, weight: 'grid' });
        }
        for (let i = 1; i < s.rows; i++) {
          const y = frame.y + (frame.height * i) / s.rows;
          out.push({ kind: 'line', a: { x: frame.x, y }, b: { x: frame.x + frame.width, y }, dashed: false, weight: 'grid' });
        }
        break;
      }
      case 'point':
        out.push({
          kind: 'circle',
          c: toView(frame, s.center),
          r: lengthToView(frame, s.r),
          dashed: s.style === 'dashed',
          weight: s.role === 'main' || s.target ? 'strong' : 'normal',
        });
        break;
      case 'circle':
        out.push({ kind: 'circle', c: toView(frame, s.center), r: lengthToView(frame, s.r), dashed: s.style === 'dashed', weight: 'normal' });
        break;
      case 'line':
        out.push({
          kind: 'line',
          a: toView(frame, s.from),
          b: toView(frame, s.to),
          dashed: s.style === 'dashed',
          weight: s.emphasis ? 'strong' : 'normal',
        });
        break;
      case 'arrow': {
        const a = toView(frame, s.from);
        const b = toView(frame, s.to);
        out.push({ kind: 'line', a, b, dashed: s.style === 'dashed', weight: 'normal' });
        const [l, r] = arrowHead(a, b, unit * 0.05);
        out.push({ kind: 'poly', pts: [l, b, r], closed: false, dashed: false, weight: 'normal' });
        break;
      }
      case 'roundRect': {
        const [x, y, w, h] = s.rect;
        const tl = toView(frame, [x, y]);
        out.push({
          kind: 'rrect',
          rect: { x: tl.x, y: tl.y, width: w * frame.width, height: h * frame.height },
          radius: unit * 0.04,
          dashed: s.style === 'dashed',
          weight: s.target ? 'strong' : 'normal',
        });
        break;
      }
      case 'polygon':
        out.push({
          kind: 'poly',
          pts: s.points.map((p) => toView(frame, p)),
          closed: s.closed !== false,
          dashed: s.style === 'dashed',
          weight: 'normal',
        });
        break;
    }
    for (let k = start; k < out.length; k++) out[k].src = index;
  });
  return out;
}
