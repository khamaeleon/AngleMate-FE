import { useEffect, useState } from 'react';
import { parsePreviewMessage } from '../core/preview';
import type { Template } from '../core/types';

/** 어드민 = API 서버와 같은 origin. 주소가 없거나 잘못됐으면 null (아무 메시지도 받지 않음) */
function adminOrigin(): string | null {
  try {
    return new URL((process.env.EXPO_PUBLIC_API_URL ?? '').trim()).origin;
  } catch {
    return null;
  }
}

/**
 * 어드민이 iframe 으로 보내는 postMessage 를 받는다.
 * - templateId → 그 템플릿 선택 (selectId)
 * - draft → 검증을 통과한 초안만 반영, null 이면 초안 해제. 검증 실패한 초안은 무시하고 마지막 정상 초안을 유지한다.
 */
export function usePreviewMessages(enabled: boolean): { selectId: string | null; draft: Template | null } {
  const [selectId, setSelectId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Template | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const allowed = adminOrigin();
    if (allowed === null) return;
    const onMessage = (e: MessageEvent) => {
      const msg = parsePreviewMessage(e.data, e.origin, allowed);
      if (msg === null) return;
      if (msg.kind === 'select') setSelectId(msg.templateId);
      else setDraft(msg.template);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [enabled]);

  return { selectId, draft };
}
