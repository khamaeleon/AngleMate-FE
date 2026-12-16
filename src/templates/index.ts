import type { CategoryInfo, Template } from '../core/types';
import { loadTemplates } from '../core/validate';
import raw from './templates.json';

// 앱에 번들된 기본값. 처음 실행·오프라인일 때 쓰고, AngleMate-BE 동기화 결과가 있으면 그걸 쓴다 (useCatalog).
export const TEMPLATES: Template[] = loadTemplates(raw, (id, errors) => {
  if (__DEV__) console.warn(`[templates] ${id} skipped:`, errors);
});

/** 번들 카테고리 (AngleMate-BE seed/categories.json 과 같은 목록) */
export const DEFAULT_CATEGORIES: CategoryInfo[] = [
  { id: 'basic', name: { ko: '기본', en: 'Basic' } },
  { id: 'cafe', name: { ko: '카페', en: 'Cafe' } },
  { id: 'portrait', name: { ko: '인물', en: 'Portrait' } },
  { id: 'landscape', name: { ko: '풍경', en: 'Landscape' } },
];
