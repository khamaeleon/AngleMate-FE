import type { Point, Rect, Size, Vec } from './types';

/** 세로 촬영 기준 비율 (width / height). 센서 원본은 3:4. */
export const ASPECTS = {
  '3:4': 3 / 4,
  '1:1': 1,
  '9:16': 9 / 16,
} as const;

export type AspectKey = keyof typeof ASPECTS;

export const ASPECT_ORDER: AspectKey[] = ['3:4', '1:1', '9:16'];

export function nextAspect(current: AspectKey): AspectKey {
  const i = ASPECT_ORDER.indexOf(current);
  return ASPECT_ORDER[(i + 1) % ASPECT_ORDER.length];
}

/** container 안에 들어가는 가장 큰 가운데 정렬 사각형 (비율 = width/height). */
export function fitAspect(container: Size, aspect: number): Rect {
  const containerAspect = container.width / container.height;
  let width: number;
  let height: number;
  if (containerAspect > aspect) {
    height = container.height;
    width = height * aspect;
  } else {
    width = container.width;
    height = width / aspect;
  }
  return {
    x: (container.width - width) / 2,
    y: (container.height - height) / 2,
    width,
    height,
  };
}

/** 정규화 좌표 → frame 사각형 안의 픽셀 좌표 */
export function toView(frame: Rect, p: Point): Vec {
  return { x: frame.x + p[0] * frame.width, y: frame.y + p[1] * frame.height };
}

/** 정규화 길이(프레임 너비 대비) → 픽셀 */
export function lengthToView(frame: Rect, r: number): number {
  return r * frame.width;
}

/** 촬영된 이미지(픽셀)에서 선택한 비율로 가운데를 자를 영역. 정수 픽셀로 내림. */
export function cropRectForImage(image: Size, aspect: number): Rect {
  const r = fitAspect(image, aspect);
  const width = Math.floor(r.width);
  const height = Math.floor(r.height);
  return {
    x: Math.floor((image.width - width) / 2),
    y: Math.floor((image.height - height) / 2),
    width,
    height,
  };
}

/**
 * 카메라 프리뷰 크기(센서 비율 3:4 유지). 화면 폭을 다 쓰되, 아래 조작부(캐러셀·셔터)가 들어갈
 * 높이(controlsMin)를 남기지 못하면 높이에 맞춰 줄이고 폭도 비율대로 줄인다.
 * availableH 를 아직 모르면(0) 폭 기준 크기를 돌려준다.
 */
export function previewSize(screenW: number, availableH: number, controlsMin: number): Size {
  const fullH = Math.round((screenW * 4) / 3);
  if (availableH <= 0) return { width: screenW, height: fullH };
  const height = Math.max(0, Math.min(fullH, Math.floor(availableH - controlsMin)));
  return { width: height === fullH ? screenW : Math.round((height * 3) / 4), height };
}
