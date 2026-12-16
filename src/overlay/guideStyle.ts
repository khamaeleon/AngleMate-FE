import type { Weight } from '../core/layout';

// GuideCanvas(Skia)와 GuideSvg(웹 썸네일)가 같은 선 굵기·투명도·점선 간격을 쓰도록 한곳에 둔다.

export const STROKE: Record<Weight, number> = { grid: 1, normal: 1.75, strong: 2.5 };
export const OPACITY: Record<Weight, number> = { grid: 0.45, normal: 0.95, strong: 1 };
/** 피드백 강조 선 굵기 */
export const LIT_STROKE = 4;
/** 점선 [선, 빈칸] 길이 (scale 곱하기 전) */
export const DASH: [number, number] = [8, 6];
