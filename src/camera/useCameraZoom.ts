import { useCallback, useMemo, useState, type RefObject } from 'react';
import type { CameraDevice, CameraRef } from 'react-native-vision-camera';
import { availablePresets, nearestPreset, toRaw, zoomScale } from '../core/zoom';

/**
 * 표시 배율(0.5x/1x/2x…) 상태와 VisionCamera raw zoom 변환.
 * controller 는 onStarted 이후에만 생기므로 raw ↔ 표시 배율 비율도 그때 읽는다.
 * 카메라가 돌기 전에 zoom 을 보내면 Android 에서 취소되므로, 시작된 뒤에만 zoom 을 넘긴다(cameraZoom).
 */
export function useCameraZoom(device: CameraDevice | undefined, camera: RefObject<CameraRef | null>) {
  const [zoom, setZoom] = useState(1);
  const [scale, setScale] = useState(1);
  const [started, setStarted] = useState(false);

  const minRaw = device?.minZoom ?? 1;
  const maxRaw = device?.maxZoom ?? 1;
  const presets = useMemo(() => availablePresets(minRaw, maxRaw, scale), [minRaw, maxRaw, scale]);
  const rawZoom = toRaw(zoom, scale, minRaw, maxRaw);

  const onStarted = useCallback(() => {
    const c = camera.current?.controller;
    setScale(zoomScale(c?.zoom, c?.displayableZoomFactor));
    setStarted(true);
  }, [camera]);
  const onStopped = useCallback(() => setStarted(false), []);

  /** 템플릿 추천 배율에 가장 가까운 프리셋으로 맞추고 그 값을 돌려준다 */
  const applyRecommended = useCallback(
    (recommended: number) => {
      const z = nearestPreset(recommended, presets);
      setZoom(z);
      return z;
    },
    [presets],
  );

  /** 카메라 전환 시: 새 디바이스의 비율은 onStarted 에서 다시 읽는다 */
  const reset = useCallback(() => {
    setZoom(1);
    setScale(1);
  }, []);

  return {
    zoom,
    setZoom,
    presets,
    cameraZoom: started ? rawZoom : undefined,
    onStarted,
    onStopped,
    applyRecommended,
    reset,
  };
}
