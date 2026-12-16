import { CAMERA_ANGLES, TEMPLATE_ASPECTS, type Point, type Shape, type Template } from './types';

// 템플릿 JSON 검증. 번들 JSON과 서버에서 받은 JSON 모두 이걸 통과해야 쓴다.
// 잘못된 템플릿은 앱 전체를 죽이지 않고 걸러낸다.

const ID_RE = /^[a-z0-9_]+$/;
const STYLES = new Set(['solid', 'dashed']);
const MAX_HOWTO = 6;

const inUnit = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
const isPoint = (p: unknown): p is Point => Array.isArray(p) && p.length === 2 && inUnit(p[0]) && inUnit(p[1]);
const isStyle = (s: unknown) => typeof s === 'string' && STYLES.has(s);
const isRadius = (r: unknown) => typeof r === 'number' && r > 0 && r <= 1;

export function shapeError(s: unknown): string | null {
  if (!s || typeof s !== 'object') return 'shape is not an object';
  const shape = s as Shape;
  switch (shape.type) {
    case 'grid':
      return Number.isInteger(shape.rows) && Number.isInteger(shape.cols) && shape.rows >= 2 && shape.cols >= 2
        ? null
        : 'grid rows/cols must be integers >= 2';
    case 'point':
    case 'circle':
      if (!isPoint(shape.center)) return `${shape.type}.center out of range`;
      if (!isRadius(shape.r)) return `${shape.type}.r must be in (0, 1]`;
      return isStyle(shape.style) ? null : `${shape.type}.style invalid`;
    case 'line':
    case 'arrow':
      if (!isPoint(shape.from) || !isPoint(shape.to)) return `${shape.type} endpoints out of range`;
      return isStyle(shape.style) ? null : `${shape.type}.style invalid`;
    case 'roundRect': {
      const r = shape.rect;
      if (!Array.isArray(r) || r.length !== 4 || !r.every(inUnit)) return 'roundRect.rect out of range';
      if (r[2] <= 0 || r[3] <= 0 || r[0] + r[2] > 1.0001 || r[1] + r[3] > 1.0001) return 'roundRect exceeds frame';
      return isStyle(shape.style) ? null : 'roundRect.style invalid';
    }
    case 'polygon':
      if (!Array.isArray(shape.points) || shape.points.length < 2 || !shape.points.every(isPoint)) {
        return 'polygon needs >= 2 in-range points';
      }
      return isStyle(shape.style) ? null : 'polygon.style invalid';
    default:
      return `unknown shape type: ${(shape as { type?: unknown }).type}`;
  }
}

export function templateErrors(t: unknown): string[] {
  const errors: string[] = [];
  if (!t || typeof t !== 'object') return ['template is not an object'];
  const tpl = t as Template;
  if (typeof tpl.id !== 'string' || !ID_RE.test(tpl.id)) errors.push('id must be snake_case');
  if (!Number.isInteger(tpl.version) || tpl.version < 1) errors.push('version must be a positive integer');
  if (!tpl.name || typeof tpl.name.ko !== 'string' || typeof tpl.name.en !== 'string') errors.push('name.ko/en required');
  // 카테고리 목록은 서버가 관리한다. 형식만 보고, 존재 여부는 DB 외래키가 막는다
  if (typeof tpl.category !== 'string' || !ID_RE.test(tpl.category)) errors.push('category must be snake_case');
  if (typeof tpl.recommendedZoom !== 'number' || tpl.recommendedZoom < 0.5 || tpl.recommendedZoom > 10) {
    errors.push('recommendedZoom must be within 0.5..10');
  }
  if (!tpl.tip || typeof tpl.tip.ko !== 'string') errors.push('tip.ko required');
  if (!Array.isArray(tpl.examples) || !tpl.examples.every((u) => typeof u === 'string')) errors.push('examples must be string[]');
  if (typeof tpl.premium !== 'boolean') errors.push('premium must be boolean');
  // 선택 필드: 없으면 통과, 있으면 형식 검사
  if (tpl.aspect !== undefined && !TEMPLATE_ASPECTS.includes(tpl.aspect)) errors.push('aspect must be 3:4|1:1|9:16');
  if (tpl.angle !== undefined && !CAMERA_ANGLES.includes(tpl.angle)) errors.push('angle must be low|eye|high|top');
  if (tpl.howTo !== undefined) {
    const lines = (v: unknown) =>
      Array.isArray(v) && v.length <= MAX_HOWTO && v.every((s) => typeof s === 'string' && s.trim().length > 0);
    if (!tpl.howTo || typeof tpl.howTo !== 'object' || !lines(tpl.howTo.ko)) {
      errors.push(`howTo.ko must be 0..${MAX_HOWTO} non-empty strings`);
    } else if (tpl.howTo.en !== undefined && !lines(tpl.howTo.en)) {
      errors.push(`howTo.en must be 0..${MAX_HOWTO} non-empty strings`);
    }
  }
  if (!Array.isArray(tpl.shapes) || tpl.shapes.length === 0) {
    errors.push('shapes required');
  } else {
    tpl.shapes.forEach((s, i) => {
      const e = shapeError(s);
      if (e) errors.push(`shapes[${i}]: ${e}`);
    });
  }
  return errors;
}

/** 유효한 템플릿만 남긴다. id 중복은 먼저 나온 것을 쓴다. */
export function loadTemplates(raw: unknown, onInvalid?: (id: string, errors: string[]) => void): Template[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Template[] = [];
  for (const t of raw) {
    const errors = templateErrors(t);
    const id = (t as { id?: string })?.id ?? '?';
    if (errors.length === 0 && seen.has(id)) errors.push('duplicate id');
    if (errors.length > 0) {
      onInvalid?.(id, errors);
      continue;
    }
    seen.add(id);
    out.push(t as Template);
  }
  return out;
}
