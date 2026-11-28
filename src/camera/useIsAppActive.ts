import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** 앱이 백그라운드로 가면 카메라를 멈춘다 (Camera 는 언마운트하지 않고 isActive 만 토글). */
export function useIsAppActive(): boolean {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setActive(s === 'active'));
    return () => sub.remove();
  }, []);
  return active;
}
