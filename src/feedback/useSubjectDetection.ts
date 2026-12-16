import { useCallback, useRef } from 'react';
import { createSubjectDetector, type DetectedSubject } from 'react-native-anglemate-detector';
import { useFrameOutput } from 'react-native-vision-camera';
import { scheduleOnRN } from 'react-native-worklets';
import { frameToPhoto, type Box } from '../core/accuracy';

// 네이티브 검출기 (재빌드 전이라 모듈이 없으면 null → 피드백 기능만 꺼진다)
const detector = createSubjectDetector();

/** 검출 간격. 초당 약 6~7회면 손 떨림에도 충분히 빠르고 발열이 적다 */
const MIN_INTERVAL_MS = 150;

/**
 * 카메라 프레임에서 피사체를 찾아 onBox 로 넘긴다.
 * box 는 "선택한 비율의 사진 프레임" 기준 0~1 좌표 (가이드와 같은 좌표계), 못 찾으면 null.
 * 회전·좌우 반전은 네이티브 검출기가 프레임의 orientation / isMirrored 로 처리해서,
 * 결과가 이미 프리뷰에 보이는 방향(전면 카메라면 반전된 화면) 기준이다.
 * 반환값은 Camera 의 outputs 에 추가할 frame output (검출기가 없으면 null).
 */
export function useSubjectDetection(photoAspect: number, onBox: (box: Box | null) => void) {
  // onFrame 은 한 번만 만들고, 바뀌는 값은 ref 로 읽는다 (output 이 다시 만들어지며 카메라가 재설정되는 것 방지)
  const params = useRef({ photoAspect, onBox });
  params.current = { photoAspect, onBox };

  const handle = useCallback((r: DetectedSubject) => {
    const { photoAspect: pa, onBox: cb } = params.current;
    if (!r.found || r.frameHeight <= 0) {
      cb(null);
      return;
    }
    cb(frameToPhoto({ x: r.x, y: r.y, width: r.width, height: r.height }, r.frameWidth / r.frameHeight, pa));
  }, []);

  const frameOutput = useFrameOutput({
    pixelFormat: 'yuv',
    onFrame(frame) {
      'worklet';
      try {
        const result = detector?.detect(frame, MIN_INTERVAL_MS);
        if (result !== undefined) scheduleOnRN(handle, result);
      } finally {
        frame.dispose();
      }
    },
  });

  return detector ? frameOutput : null;
}
