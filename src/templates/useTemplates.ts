import { useEffect, useState } from 'react';
import { templatesFromSync } from '../core/sync';
import type { Template } from '../core/types';
import { TEMPLATES } from './index';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
const TIMEOUT_MS = 5000;

/**
 * 번들 템플릿으로 바로 시작하고, AngleMate-BE 에서 최신 목록을 받으면 교체한다.
 * API 주소가 없거나 실패하면(오프라인 등) 번들 템플릿을 그대로 쓴다.
 * 템플릿이 15개 수준이라 지금은 매번 전체(since=0)를 받는다. 로컬 캐시는 이후 단계.
 */
export function useTemplates(): Template[] {
  const [templates, setTemplates] = useState<Template[]>(TEMPLATES);

  useEffect(() => {
    if (!API_URL) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    fetch(`${API_URL}/v1/templates`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const remote = templatesFromSync(json, (id, errors) => {
          if (__DEV__) console.warn(`[templates] remote ${id} skipped:`, errors);
        });
        if (remote) setTemplates(remote);
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, []);

  return templates;
}
