import type { Template } from './types';
import { templateErrors } from './validate';

// 어드민 웹 페이지가 iframe 으로 보내는 postMessage 의 type 값
export const PREVIEW_MESSAGE_TYPE = 'anglemate-preview';

export type PreviewMessage =
  | { kind: 'select'; templateId: string }
  | { kind: 'draft'; template: Template | null };

/**
 * 앱 → 어드민: 메시지 리스너를 붙였으니 마지막 선택·초안을 다시 보내 달라는 신호.
 * (웹은 그래픽 엔진 wasm 을 받은 뒤에야 리스너가 붙어서, 그 전에 온 메시지는 사라진다)
 */
export function readyMessage(): { type: typeof PREVIEW_MESSAGE_TYPE; ready: true } {
  return { type: PREVIEW_MESSAGE_TYPE, ready: true };
}

// `?preview=1` 일 때만 미리보기 모드
export function parsePreviewFlag(search: string): boolean {
  return new URLSearchParams(search).get('preview') === '1';
}

// 받은 메시지는 전부 신뢰하지 않는다. 허용 origin 이 아니거나 형식이 이상하면 null.
// templateId 와 draft 키가 함께 있으면 draft 키가 있는 쪽을 우선한다(편집 중 초안이 선택보다 최신).
export function parsePreviewMessage(data: unknown, origin: string, allowedOrigin: string | null): PreviewMessage | null {
  if (allowedOrigin === null || origin !== allowedOrigin) return null;
  if (typeof data !== 'object' || data === null) return null;
  const m = data as Record<string, unknown>;
  if (m.type !== PREVIEW_MESSAGE_TYPE) return null;
  // 준비 신호는 앱 → 어드민 방향뿐. 앱이 받는 명령이 아니다
  if ('ready' in m) return null;
  if ('draft' in m) {
    if (m.draft === null) return { kind: 'draft', template: null };
    return templateErrors(m.draft).length === 0 ? { kind: 'draft', template: m.draft as Template } : null;
  }
  if (typeof m.templateId === 'string' && m.templateId !== '') return { kind: 'select', templateId: m.templateId };
  return null;
}

// 같은 id 는 제자리 교체, 없으면 맨 앞에 추가. 입력 배열은 바꾸지 않는다.
export function withDraft(templates: Template[], draft: Template | null): Template[] {
  if (draft === null) return templates;
  const i = templates.findIndex((t) => t.id === draft.id);
  if (i < 0) return [draft, ...templates];
  return templates.map((t, k) => (k === i ? draft : t));
}

// 어드민이 고른 템플릿(대기 중인 id)을 지금 목록에 적용할지 정한다.
// 목록에 있으면 그 id 를 적용하고 대기를 끝내고, 아직 없으면(서버 동기화 전) 대기를 유지해 목록이 바뀔 때 다시 본다.
export function resolvePendingSelect(
  pendingId: string | null,
  templates: Template[],
): { apply: string | null; pending: string | null } {
  if (pendingId === null) return { apply: null, pending: null };
  if (templates.some((t) => t.id === pendingId)) return { apply: pendingId, pending: null };
  return { apply: null, pending: pendingId };
}
