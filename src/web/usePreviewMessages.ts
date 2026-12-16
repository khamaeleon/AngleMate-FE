import { useEffect, useState } from 'react';
import { parsePreviewMessage, readyMessage } from '../core/preview';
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
 * - templateId → 그 템플릿 선택 (selectId). 같은 id 를 다시 보내도 반응하도록 받을 때마다 selectSeq 를 올린다
 * - draft → 검증을 통과한 초안만 반영, null 이면 초안 해제. 검증 실패한 초안은 무시하고 마지막 정상 초안을 유지한다.
 * 리스너를 붙인 직후 부모(어드민) 창에 준비 신호를 보낸다. targetOrigin 은 허용 origin 으로 고정.
 */
export function usePreviewMessages(enabled: boolean): {
  selectId: string | null;
  selectSeq: number;
  draft: Template | null;
} {
  const [select, setSelect] = useState<{ id: string | null; seq: number }>({ id: null, seq: 0 });
  const [draft, setDraft] = useState<Template | null>(null);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const allowed = adminOrigin();
    if (allowed === null) return;
    const onMessage = (e: MessageEvent) => {
      const msg = parsePreviewMessage(e.data, e.origin, allowed);
      if (msg === null) return;
      if (msg.kind === 'select') setSelect((p) => ({ id: msg.templateId, seq: p.seq + 1 }));
      else setDraft(msg.template);
    };
    window.addEventListener('message', onMessage);
    // 이제 받을 수 있다고 어드민에 알린다 → 어드민이 마지막 선택·초안을 다시 보낸다 (그 전 메시지는 사라졌을 수 있음)
    if (window.parent !== window) window.parent.postMessage(readyMessage(), allowed);
    return () => window.removeEventListener('message', onMessage);
  }, [enabled]);

  return { selectId: select.id, selectSeq: select.seq, draft };
}
