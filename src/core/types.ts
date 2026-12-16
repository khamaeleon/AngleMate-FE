// 구도 템플릿 데이터 모델.
// 모든 좌표는 "저장되는 사진 프레임" 기준 0~1 정규화 값이다 (원점 = 좌상단, 세로 촬영 기준).
// 길이(r, radius)는 프레임 "너비" 대비 비율이다.

export type Point = [number, number];

export type StrokeStyle = 'solid' | 'dashed';

export type Shape =
  | { type: 'grid'; rows: number; cols: number }
  | {
      type: 'point';
      center: Point;
      r: number;
      style: StrokeStyle;
      role?: 'main' | 'sub';
      /** 2단계 실시간 피드백에서 피사체를 맞출 목표 지점 */
      target?: boolean;
    }
  | { type: 'circle'; center: Point; r: number; style: StrokeStyle }
  | { type: 'line'; from: Point; to: Point; style: StrokeStyle; emphasis?: boolean }
  | { type: 'arrow'; from: Point; to: Point; style: StrokeStyle }
  | {
      type: 'roundRect';
      /** [x, y, width, height] */
      rect: [number, number, number, number];
      style: StrokeStyle;
      target?: boolean;
    }
  | { type: 'polygon'; points: Point[]; style: StrokeStyle; closed?: boolean };

/** 카테고리 id (서버 categories.id). 목록은 서버가 관리하므로 앱에 고정하지 않는다 */
export type Category = string;

export type CategoryInfo = { id: Category; name: { ko: string; en: string } };

export type Template = {
  id: string;
  version: number;
  name: { ko: string; en: string };
  category: Category;
  /** 사용자에게 보이는 배율 (0.5x, 1x, 2x ...) */
  recommendedZoom: number;
  shapes: Shape[];
  tip: { ko: string; en?: string };
  /** 예시 사진 URL (원격). 비어 있으면 예시 오버레이를 숨긴다 */
  examples: string[];
  premium: boolean;
  /** 추천 사진 비율. 구도를 고르면 이 비율로 바뀐다 (없으면 지금 비율 유지) */
  aspect?: TemplateAspect;
  /** 카메라 높이·방향 (아래서 올려찍기 등) */
  angle?: CameraAngle;
  /** 촬영 방법 추가 설명 (순서대로 한 줄씩) */
  howTo?: { ko: string[]; en?: string[] };
};

/** 세로 촬영 기준 사진 비율 (frame.ts 의 ASPECTS 키와 같다) */
export type TemplateAspect = '3:4' | '1:1' | '9:16';
export const TEMPLATE_ASPECTS: TemplateAspect[] = ['3:4', '1:1', '9:16'];

/** low: 낮게 올려찍기 · eye: 눈높이 · high: 높이 들고 내려찍기 · top: 수직으로 내려찍기(탑뷰) */
export type CameraAngle = 'low' | 'eye' | 'high' | 'top';
export const CAMERA_ANGLES: CameraAngle[] = ['low', 'eye', 'high', 'top'];
export const CAMERA_ANGLE_LABEL: Record<CameraAngle, { ko: string; en: string }> = {
  low: { ko: '낮게 · 올려찍기', en: 'Low angle' },
  eye: { ko: '눈높이', en: 'Eye level' },
  high: { ko: '높이 · 내려찍기', en: 'High angle' },
  top: { ko: '수직 탑뷰', en: 'Top-down' },
};

export type Size = { width: number; height: number };
export type Rect = { x: number; y: number; width: number; height: number };
export type Vec = { x: number; y: number };
