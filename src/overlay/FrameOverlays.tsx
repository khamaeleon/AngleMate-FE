import { StyleSheet, View, type ViewStyle } from 'react-native';
import type { Box } from '../core/accuracy';
import type { Rect } from '../core/types';
import { colors } from '../ui/theme';

/** 선택한 비율(frame) 바깥을 어둡게 덮는다 */
export function FrameMask({ frame }: { frame: Rect }) {
  return (
    <>
      {frame.y > 0 ? (
        <>
          <View pointerEvents="none" style={[styles.mask, { top: 0, left: 0, right: 0, height: frame.y }]} />
          <View pointerEvents="none" style={[styles.mask, { bottom: 0, left: 0, right: 0, height: frame.y }]} />
        </>
      ) : null}
      {frame.x > 0 ? (
        <>
          <View pointerEvents="none" style={[styles.mask, { top: 0, bottom: 0, left: 0, width: frame.x }]} />
          <View pointerEvents="none" style={[styles.mask, { top: 0, bottom: 0, right: 0, width: frame.x }]} />
        </>
      ) : null}
    </>
  );
}

/** 사진 프레임 기준 0~1 박스를 frame 위에 테두리로 그린다 (검출 결과·시뮬레이터 표시용) */
export function BoxOutline({ frame, box, variant }: { frame: Rect; box: Box; variant: 'detected' | 'simulated' }) {
  const pos: ViewStyle = {
    left: frame.x + box.x * frame.width,
    top: frame.y + box.y * frame.height,
    width: box.width * frame.width,
    height: box.height * frame.height,
  };
  return <View pointerEvents="none" style={[styles[variant], pos]} />;
}

const styles = StyleSheet.create({
  mask: { position: 'absolute', backgroundColor: colors.mask },
  detected: { position: 'absolute', borderWidth: 1, borderColor: '#00E5FF', borderRadius: 4 },
  simulated: { position: 'absolute', borderWidth: 2, borderStyle: 'dashed', borderColor: '#FF2D95', borderRadius: 6 },
});
