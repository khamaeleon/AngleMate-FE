import { Image, Modal, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import type { Template } from '../core/types';
import { useLang } from '../app/Lang';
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
  const { t, pick, pickLines } = useLang();
  const steps = template.howTo ? pickLines(template.howTo) : [];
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
              {categoryLabel} · {t('info.zoom', { zoom: formatZoom(template.recommendedZoom) })}
              {template.aspect ? ` · ${t('info.aspect', { aspect: template.aspect })}` : ''}
            </Text>
            <Text style={styles.title}>{pick(template.name)}</Text>
            {template.angle ? (
              <View style={styles.angle}>
                <Text style={styles.angleTxt}>{t('info.angle', { angle: t(`angle.${template.angle}`) })}</Text>
              </View>
            ) : null}
            <Text style={styles.tip}>{pick(template.tip)}</Text>
          </View>
        </View>
        {steps.length > 0 ? (
          <View style={styles.howTo}>
            <Text style={styles.howToTitle}>{t('info.howTo')}</Text>
            {steps.map((line, i) => (
              <View key={i} style={styles.step}>
                <Text style={styles.stepNo}>{i + 1}</Text>
                <Text style={styles.stepTxt}>{line}</Text>
              </View>
            ))}
          </View>
        ) : null}
        <Pressable style={styles.close} onPress={onClose}>
          <Text style={styles.closeTxt}>{t('info.shoot')}</Text>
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
  angle: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: colors.surfaceHigh },
  angleTxt: { color: colors.text, fontSize: 12, fontWeight: '600' },
  howTo: { marginTop: 16, gap: 6 },
  howToTitle: { color: colors.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  step: { flexDirection: 'row', gap: 8 },
  stepNo: { color: colors.accent, fontSize: 13, fontWeight: '700', width: 14 },
  stepTxt: { flex: 1, color: colors.textDim, fontSize: 13, lineHeight: 19 },
  close: { marginTop: 20, height: 48, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  closeTxt: { color: '#000', fontSize: 15, fontWeight: '700' },
});
