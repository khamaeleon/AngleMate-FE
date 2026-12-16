import type { Category, CategoryInfo, Template } from './types';
import { DEFAULT_LANG, pick, tr, type Lang } from './i18n';
import { loadTemplates } from './validate';

// AngleMate-BE 동기화 응답 처리 (순수 로직).
// 앱은 템플릿 목록과 cursor 를 로컬에 저장해 두고, 다음 실행 때 since=cursor 로 바뀐 것만 받는다.

/** 로컬에 저장하는 템플릿 목록. cursor 0 = 서버에서 받은 적 없음 (번들) */
export type TemplateSet = { cursor: number; templates: Template[] };

type OnInvalid = (id: string, errors: string[]) => void;

const ID_RE = /^[a-z0-9_]+$/;
const isCursor = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

/**
 * GET /v1/templates?since=<current.cursor> 응답을 current 에 반영한다.
 * - since=0(전체) 응답이면 목록을 통째로 바꾼다.
 * - 증분 응답이면 바뀐 것은 제자리 교체, 새것은 뒤에 추가, removed 는 뺀다.
 * - 응답에 order(공개 템플릿 id 전체의 표시 순서)가 있으면 그 순서로 정렬한다. 순서만 바꾼 경우는
 *   바뀐 행이 없어 order 로만 알 수 있다. order 에 없는 id 는 원래 상대 순서대로 맨 뒤에 둔다.
 * 응답 형식이 이상하거나 결과가 비면 null (지금 목록 유지).
 *
 * 검증에 실패한 템플릿(새 도형 타입 등)은 건너뛴다. 앱이 업데이트돼 검증 규칙이 바뀌면
 * 캐시 버전을 올려 전체를 다시 받는다 (useTemplates 의 CACHE_VERSION).
 */
export function applyTemplateSync(current: TemplateSet, json: unknown, onInvalid?: OnInvalid): TemplateSet | null {
  if (!json || typeof json !== 'object') return null;
  const res = json as { cursor?: unknown; templates?: unknown; removed?: unknown; order?: unknown };
  if (!isCursor(res.cursor) || !Array.isArray(res.templates)) return null;
  const changed = loadTemplates(res.templates, onInvalid);

  if (current.cursor === 0) {
    return changed.length > 0 ? { cursor: res.cursor, templates: sortByOrder(changed, res.order) } : null;
  }

  const removed = new Set(Array.isArray(res.removed) ? res.removed.filter((id) => typeof id === 'string') : []);
  const byId = new Map(changed.map((t) => [t.id, t]));
  const merged = current.templates.filter((t) => !removed.has(t.id)).map((t) => byId.get(t.id) ?? t);
  const known = new Set(merged.map((t) => t.id));
  for (const t of changed) if (!known.has(t.id)) merged.push(t);
  return merged.length > 0 ? { cursor: Math.max(current.cursor, res.cursor), templates: sortByOrder(merged, res.order) } : null;
}

/** order(id 배열) 순으로 정렬. order 가 이상하면 그대로. order 에 없는 것은 원래 순서대로 뒤에 (안정 정렬) */
function sortByOrder(templates: Template[], order: unknown): Template[] {
  if (!Array.isArray(order) || !order.every((id) => typeof id === 'string')) return templates;
  const rank = new Map(order.map((id: string, i) => [id, i]));
  const at = (t: Template) => rank.get(t.id) ?? Infinity;
  // 둘 다 order 밖이면 Infinity - Infinity = NaN → 0 (원래 순서 유지)
  return [...templates].sort((a, b) => at(a) - at(b) || 0);
}

/** GET /v1/categories 응답 → 카테고리 목록. 이상하면 null */
export function categoriesFromSync(json: unknown): CategoryInfo[] | null {
  if (!json || typeof json !== 'object') return null;
  const list = (json as { categories?: unknown }).categories;
  if (!Array.isArray(list)) return null;
  const out = list.filter(
    (c): c is CategoryInfo =>
      !!c &&
      typeof c.id === 'string' &&
      ID_RE.test(c.id) &&
      !!c.name &&
      typeof c.name.ko === 'string' &&
      typeof c.name.en === 'string',
  );
  return out.length > 0 ? out : null;
}

export type CategoryTab = { key: Category | 'all'; label: string };

/**
 * 캐러셀 탭: '전체' + 템플릿이 하나라도 있는 카테고리 (카테고리 목록 순서).
 * 목록에 없는 카테고리의 템플릿이 오면 id 를 이름으로 써서 뒤에 붙인다.
 */
export function categoryTabs(categories: CategoryInfo[], templates: Template[], lang: Lang = DEFAULT_LANG): CategoryTab[] {
  const used = new Set(templates.map((t) => t.category));
  const tabs: CategoryTab[] = [{ key: 'all', label: tr(lang, 'category.all') }];
  for (const c of categories) {
    if (used.delete(c.id)) tabs.push({ key: c.id, label: pick(lang, c.name) });
  }
  for (const id of used) tabs.push({ key: id, label: id });
  return tabs;
}

export function categoryLabel(categories: CategoryInfo[], id: Category, lang: Lang = DEFAULT_LANG): string {
  const c = categories.find((x) => x.id === id);
  return c ? pick(lang, c.name) : id;
}
