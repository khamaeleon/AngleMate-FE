import type { Category, Template } from '../core/types';
import { loadTemplates } from '../core/validate';
import raw from './templates.json';

// MVP: 앱에 번들된 JSON만 사용. 1.1에서 AngleMate-BE의 GET /templates 동기화로 교체한다.
export const TEMPLATES: Template[] = loadTemplates(raw, (id, errors) => {
  if (__DEV__) console.warn(`[templates] ${id} skipped:`, errors);
});

export const CATEGORY_LABELS: { key: Category | 'all'; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'basic', label: '기본' },
  { key: 'cafe', label: '카페' },
  { key: 'portrait', label: '인물' },
  { key: 'landscape', label: '풍경' },
];
