import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { initialTracker, mainTarget, targetError, track, type Box, type Status, type Target } from '../core/accuracy';
import type { Template } from '../core/types';

export const STATUS_COLORS: Record<Exclude<Status, 'none'>, string> = {
  green: '#34C759',
  yellow: '#FFCC00',
  red: '#FF3B30',
};

/**
 * 템플릿의 목표 하나에 대해 피사체 위치를 받아 빨강/노랑/초록 상태를 관리한다.
 * report(box): box 는 "선택한 비율의 사진 프레임" 기준 0~1 좌표. 피사체가 없으면 null.
 * 초록이 되는 순간 한 번 진동한다.
 */
export function useTargetFeedback(template: Template, frameAspect: number) {
  const target: Target | null = useMemo(() => mainTarget(template.shapes), [template]);
  const [tracker, setTracker] = useState(initialTracker);

  useEffect(() => setTracker(initialTracker), [template.id, frameAspect]);

  const report = useCallback(
    (box: Box | null) => {
      if (!target) return;
      setTracker((t) => track(t, box ? targetError(box, target, frameAspect) : null));
    },
    [target, frameAspect],
  );

  /** 피사체 없음 상태로 즉시 되돌린다 (검출 소스가 꺼질 때) */
  const reset = useCallback(() => setTracker(initialTracker), []);

  const prev = useRef<Status>('none');
  useEffect(() => {
    if (tracker.status === 'green' && prev.current !== 'green') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    prev.current = tracker.status;
  }, [tracker.status]);

  const highlight =
    target && tracker.status !== 'none' ? { index: target.index, color: STATUS_COLORS[tracker.status] } : undefined;

  return { target, status: tracker.status, report, reset, highlight };
}
