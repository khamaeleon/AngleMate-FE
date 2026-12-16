import { useEffect, useState } from 'react';
import { applyTemplateSync, categoriesFromSync, type TemplateSet } from '../core/sync';
import type { CategoryInfo, Template } from '../core/types';
import { catalogStore } from './catalogStore';
import { DEFAULT_CATEGORIES, TEMPLATES } from './index';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const TIMEOUT_MS = 5000;

/**
 * 템플릿 검증 규칙(core/validate.ts)이나 저장 형식이 바뀌면 올린다.
 * 버전이 다른 캐시는 버리고 전체(since=0)를 다시 받는다 — 예전 앱이 건너뛴 템플릿을 새 앱이 받을 수 있도록.
 */
const CACHE_VERSION = 1;

type Cache = TemplateSet & { version: number; categories: CategoryInfo[] };
export type Catalog = { templates: Template[]; categories: CategoryInfo[] };

const BUNDLED: Catalog = { templates: TEMPLATES, categories: DEFAULT_CATEGORIES };

async function readCache(): Promise<Cache | null> {
  try {
    const text = await catalogStore().read();
    if (text === null) return null;
    const c = JSON.parse(text) as Partial<Cache>;
    if (c.version !== CACHE_VERSION || typeof c.cursor !== 'number' || !Array.isArray(c.templates)) return null;
    if (c.templates.length === 0 || !Array.isArray(c.categories)) return null;
    return c as Cache;
  } catch {
    return null;
  }
}

async function writeCache(c: Cache): Promise<void> {
  try {
    await catalogStore().write(JSON.stringify(c));
  } catch (e) {
    if (__DEV__) console.warn('[catalog] cache write failed', e);
  }
}

async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  const r = await fetch(`${API_URL}${path}`, { signal });
  return r.ok ? r.json() : null;
}

/**
 * 템플릿·카테고리 목록.
 * 1) 번들로 바로 시작 → 2) 저장해 둔 캐시가 있으면 교체 → 3) AngleMate-BE 에서 since=cursor 로 바뀐 것만 받아 반영·저장.
 * API 주소가 없거나 실패하면(오프라인 등) 1·2 단계 결과를 그대로 쓴다.
 * `cache: false`(어드민 미리보기)면 캐시를 읽지도 쓰지도 않고 since=0 으로 서버 전체를 받는다.
 */
export function useCatalog(options?: { cache?: boolean }): Catalog {
  const useCache = options?.cache ?? true;
  const [catalog, setCatalog] = useState<Catalog>(BUNDLED);

  useEffect(() => {
    const ctrl = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    (async () => {
      const cached = useCache ? await readCache() : null;
      if (ctrl.signal.aborted) return;
      if (cached) setCatalog({ templates: cached.templates, categories: cached.categories });
      if (!API_URL) return;

      const current: TemplateSet = cached ?? { cursor: 0, templates: TEMPLATES };
      timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
      const [tplJson, catJson] = await Promise.all([
        getJson(`/v1/templates?since=${current.cursor}`, ctrl.signal),
        getJson('/v1/categories', ctrl.signal).catch(() => null),
      ]);
      const next = applyTemplateSync(current, tplJson, (id, errors) => {
        if (__DEV__) console.warn(`[catalog] remote ${id} skipped:`, errors);
      });
      const categories = categoriesFromSync(catJson) ?? cached?.categories ?? DEFAULT_CATEGORIES;
      if (ctrl.signal.aborted) return;

      const templates = next ? next.templates : current.templates;
      setCatalog({ templates, categories });
      if (next && useCache) await writeCache({ version: CACHE_VERSION, cursor: next.cursor, templates, categories });
    })()
      .catch(() => {})
      .finally(() => clearTimeout(timer));

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [useCache]);

  return catalog;
}
