import { useEffect, useState } from 'react';
import type { GestureResponderEvent } from 'react-native';
import type { Box } from '../core/accuracy';
import type { Rect } from '../core/types';

/**
 * 개발 모드 검출 시뮬레이터: 프리뷰를 길게 누르면 가짜 피사체가 생기고, 탭하면 그 위치로 옮겨진다.
 * 네이티브 검출기 없이 색 전환·진동을 확인하기 위한 것 (다시 길게 누르면 꺼짐). 릴리스 빌드에서는 동작하지 않는다.
 *
 * report: 켜져 있는 동안 주기적으로 가짜 박스를 넘긴다. reset: 꺼질 때 피드백 상태를 비운다.
 */
export function useDetectionSimulator(frame: Rect, report: (box: Box | null) => void, reset: () => void) {
  const [box, setBox] = useState<Box | null>(null);

  const boxAt = (x: number, y: number): Box => {
    const width = 0.2;
    const height = (0.2 * frame.width) / frame.height;
    return { x: (x - frame.x) / frame.width - width / 2, y: (y - frame.y) / frame.height - height / 2, width, height };
  };

  useEffect(() => {
    if (!box) return;
    const id = setInterval(() => report(box), 150);
    return () => {
      clearInterval(id);
      reset();
    };
  }, [box, report, reset]);

  const onLongPress = (e: GestureResponderEvent) => {
    if (!__DEV__) return;
    const { locationX: x, locationY: y } = e.nativeEvent;
    setBox((b) => (b ? null : boxAt(x, y)));
  };

  /** 시뮬레이터가 켜져 있으면 탭 위치로 옮기고 true (초점 맞추기 대신) */
  const onTap = (e: GestureResponderEvent): boolean => {
    if (!box) return false;
    setBox(boxAt(e.nativeEvent.locationX, e.nativeEvent.locationY));
    return true;
  };

  return { box, onLongPress, onTap };
}
