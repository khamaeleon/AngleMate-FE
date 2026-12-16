import type { Point, Shape } from './types';

// 실시간 구도 피드백: 검출된 피사체 위치가 템플릿 목표에 얼마나 맞는지 계산한다.
// 좌표는 모두 0~1 정규화. "photo" = 저장되는 사진 프레임(= 가이드가 그려지는 좌표계).

export type Box = { x: number; y: number; width: number; height: number };
export type Status = 'none' | 'red' | 'yellow' | 'green';

export type Target =
  | { kind: 'point'; index: number; center: Point; r: number }
  | { kind: 'rect'; index: number; rect: Box };

/** 피드백 기준이 되는 목표 하나: role 'main' 인 target 우선, 없으면 첫 target. */
export function mainTarget(shapes: Shape[]): Target | null {
  const toTarget = (s: Shape, index: number): Target | null => {
    if (s.type === 'point' && s.target) return { kind: 'point', index, center: s.center, r: s.r };
    if (s.type === 'roundRect' && s.target) {
      const [x, y, width, height] = s.rect;
      return { kind: 'rect', index, rect: { x, y, width, height } };
    }
    return null;
  };
  const mainIdx = shapes.findIndex((s) => s.type === 'point' && s.target && s.role === 'main');
  if (mainIdx >= 0) return toTarget(shapes[mainIdx], mainIdx);
  for (let i = 0; i < shapes.length; i++) {
    const t = toTarget(shapes[i], i);
    if (t) return t;
  }
  return null;
}

/** 센서(세로 기준 3:4)에서 비율 a 인 가장 큰 가운데 영역. 센서 폭·높이 = 1 기준. */
function cropOfSensor(a: number, sensorAspect: number): Box {
  if (a < sensorAspect) {
    const width = a / sensorAspect;
    return { x: (1 - width) / 2, y: 0, width, height: 1 };
  }
  const height = sensorAspect / a;
  return { x: 0, y: (1 - height) / 2, width: 1, height };
}

/**
 * 분석 프레임(세로로 돌린 상태) 좌표 → 사진 프레임 좌표.
 * 분석 스트림은 16:9 등 사진과 비율이 다를 수 있어서, 둘 다 센서의 가운데 영역이라고 보고 변환한다.
 * mirrored=true 는 box 가 반전되지 않은 영상 기준일 때 프리뷰(반전) 기준으로 뒤집는다.
 * 지금 네이티브 검출기는 이미 프리뷰 기준으로 돌려주므로 앱에서는 false 로 쓴다.
 */
export function frameToPhoto(
  box: Box,
  frameAspect: number,
  photoAspect: number,
  mirrored = false,
  sensorAspect = 3 / 4,
): Box {
  const f = cropOfSensor(frameAspect, sensorAspect);
  const p = cropOfSensor(photoAspect, sensorAspect);
  let x = (f.x + box.x * f.width - p.x) / p.width;
  const y = (f.y + box.y * f.height - p.y) / p.height;
  const width = (box.width * f.width) / p.width;
  const height = (box.height * f.height) / p.height;
  if (mirrored) x = 1 - x - width;
  return { x, y, width, height };
}

export function iou(a: Box, b: Box): number {
  const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const inter = ix * iy;
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

/** 판정 기준 (실기기 테스트로 조정) */
export const THRESHOLDS = {
  /** 원 목표: 중심 거리 / 반지름 */
  pointGreen: 1,
  pointYellow: 2,
  /** 박스 목표: 겹침(IoU) */
  rectGreen: 0.6,
  rectYellow: 0.3,
  /** 색 경계에서 깜빡이지 않게 두는 여유 (오차 단위) */
  hysteresis: 0.15,
  /** 평균 낼 최근 측정 수 */
  window: 5,
  /** 이 횟수만큼 연속으로 못 찾으면 'none' */
  missesToNone: 3,
};

/**
 * 오차: 0 = 완벽, 1 이하 = 초록, 2 이하 = 노랑, 그 이상 = 빨강 (두 목표 종류 공통 척도).
 * photoAspect = 사진 폭/높이. 원 반지름은 폭 기준이라 세로 거리를 폭 단위로 맞춘다.
 */
export function targetError(box: Box, target: Target, photoAspect: number): number {
  if (target.kind === 'point') {
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    const dx = cx - target.center[0];
    const dy = (cy - target.center[1]) / photoAspect;
    const ratio = Math.hypot(dx, dy) / target.r;
    // pointGreen..pointYellow 구간을 1..2 로 선형 변환
    const { pointGreen: g, pointYellow: y } = THRESHOLDS;
    return ratio <= g ? ratio / g : 1 + (ratio - g) / (y - g);
  }
  const v = iou(box, target.rect);
  const { rectGreen: g, rectYellow: y } = THRESHOLDS;
  return v >= g ? (1 - v) / (1 - g) : 1 + (g - v) / (g - y);
}

function statusFor(error: number, prev: Status): Status {
  const h = THRESHOLDS.hysteresis;
  // 지금 색을 유지하기 쉽게: 경계를 현재 색 쪽으로 h 만큼 넓힌다
  const greenMax = prev === 'green' ? 1 + h : 1 - (prev === 'none' ? 0 : h);
  const yellowMax = prev === 'red' ? 2 - h : 2 + (prev === 'green' || prev === 'yellow' ? h : 0);
  if (error <= greenMax) return 'green';
  if (error <= yellowMax) return 'yellow';
  return 'red';
}

export type Tracker = { errors: number[]; misses: number; status: Status };
export const initialTracker: Tracker = { errors: [], misses: 0, status: 'none' };

/** 측정 하나(null = 이번 프레임에 피사체 없음)를 반영한 다음 상태 */
export function track(t: Tracker, error: number | null): Tracker {
  if (error === null) {
    const misses = t.misses + 1;
    return misses >= THRESHOLDS.missesToNone ? { errors: [], misses, status: 'none' } : { ...t, misses };
  }
  const errors = [...t.errors, error].slice(-THRESHOLDS.window);
  const avg = errors.reduce((s, e) => s + e, 0) / errors.length;
  return { errors, misses: 0, status: statusFor(avg, t.status) };
}
