import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Template } from '../core/types';
import { formatZoom } from '../core/zoom';
import { GuideCanvas } from '../overlay/GuideCanvas';
import { CATEGORY_LABELS } from '../templates';
import { colors } from './theme';

export function InfoSheet({ template, visible, onClose }: { template: Template; visible: boolean; onClose: () => void }) {
  const category = CATEGORY_LABELS.find((c) => c.key === template.category)?.label ?? '';
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.row}>
          <View style={styles.thumb}>
            <GuideCanvas shapes={template.shapes} width={90} height={120} scale={0.7} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.meta}>
              {category} · 추천 배율 {formatZoom(template.recommendedZoom)}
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
  thumb: { width: 90, height: 120, borderRadius: 10, overflow: 'hidden', backgroundColor: colors.surfaceHigh },
  meta: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  title: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 4 },
  tip: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginTop: 8 },
  close: { marginTop: 20, height: 48, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#000', fontSize: 15, fontWeight: '700' },
});
