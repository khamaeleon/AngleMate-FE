import { Image, Modal, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import type { Template } from '../core/types';
import { formatZoom } from '../core/zoom';
import { GuideThumb } from '../overlay/GuideThumb';
import { colors } from './theme';

type Props = {
  template: Template;
  categoryLabel: string;
  /** 구도 예시 사진. 있으면 가이드 선 아래에 깔아 보여준다 */
  example?: ImageSourcePropType;
  visible: boolean;
  onClose: () => void;
};

const THUMB_W = 120;
const THUMB_H = 160;

export function InfoSheet({ template, categoryLabel, example, visible, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.row}>
          <View style={styles.thumb}>
            {example ? <Image source={example} resizeMode="cover" style={styles.photo} /> : null}
            <GuideThumb shapes={template.shapes} width={THUMB_W} height={THUMB_H} scale={0.8} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.meta}>
              {categoryLabel} · 추천 배율 {formatZoom(template.recommendedZoom)}
            </Text>
            <Text style={styles.title}>{template.name.ko}</Text>
            <Text style={styles.tip}>{template.tip.ko}</Text>
          </View>
        </View>
        <Pressable style={styles.close} onPress={onClose}>
          <Text style={styles.closeTxt}>이 구도로 찍기</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: colors.surface, padding: 20, paddingBottom: 36, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: colors.surfaceHigh, marginBottom: 16 },
  row: { flexDirection: 'row', gap: 16 },
  thumb: { width: THUMB_W, height: THUMB_H, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surfaceHigh },
  photo: { position: 'absolute', left: 0, top: 0, width: THUMB_W, height: THUMB_H },
  meta: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  title: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 4 },
  tip: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginTop: 8 },
  close: { marginTop: 20, height: 48, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#000', fontSize: 15, fontWeight: '700' },
});
