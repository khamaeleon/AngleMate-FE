// VisionCamera의 raw zoom 과 사용자에게 보이는 배율(displayable)은 다를 수 있다.
// 초광각이 있는 iPhone 가상 디바이스는 raw 1 = 0.5x, raw 2 = 1x 이다.
// scale = raw / displayable 로 두고 모든 변환을 이 값 하나로 처리한다.

export const ZOOM_PRESETS = [0.5, 1, 2, 3, 5];

const EPS = 0.01;

export function zoomScale(rawZoom: number | undefined, displayable: number | undefined): number {
  if (!rawZoom || !displayable || rawZoom <= 0 || displayable <= 0) return 1;
  return rawZoom / displayable;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(Math.max(v, min), max);
}

export function toRaw(displayable: number, scale: number, minRaw: number, maxRaw: number): number {
  return clamp(displayable * scale, minRaw, maxRaw);
}

/** 디바이스가 지원하는 범위 안의 프리셋 배율 */
export function availablePresets(minRaw: number, maxRaw: number, scale: number): number[] {
  const minD = minRaw / scale;
  const maxD = maxRaw / scale;
  const list = ZOOM_PRESETS.filter((z) => z >= minD - EPS && z <= maxD + EPS);
  return list.length > 0 ? list : [1];
}

/** 템플릿 추천 배율과 가장 가까운 사용 가능한 프리셋 */
export function nearestPreset(target: number, presets: number[]): number {
  return presets.reduce((best, z) => (Math.abs(z - target) < Math.abs(best - target) ? z : best), presets[0]);
}

export function formatZoom(z: number): string {
  return z < 1 ? `.${Math.round(z * 10)}` : `${Number.isInteger(z) ? z : z.toFixed(1)}x`;
}
