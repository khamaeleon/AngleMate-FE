import type { Template } from './types';
import { loadTemplates } from './validate';

/**
 * AngleMate-BE GET /v1/templates 응답 → 유효한 템플릿 목록.
 * 응답이 이상하거나 쓸 수 있는 템플릿이 하나도 없으면 null (번들 템플릿 유지).
 */
export function templatesFromSync(json: unknown, onInvalid?: (id: string, errors: string[]) => void): Template[] | null {
  if (!json || typeof json !== 'object') return null;
  const list = (json as { templates?: unknown }).templates;
  if (!Array.isArray(list)) return null;
  const templates = loadTemplates(list, onInvalid);
  return templates.length > 0 ? templates : null;
}
