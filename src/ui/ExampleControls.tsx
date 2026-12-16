import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from './theme';
import { useLang } from '../app/Lang';

type Props = {
  count: number;
  index: number | null;
  opacity: number;
  onIndex: (i: number | null) => void;
  onOpacity: (o: number) => void;
};

const STEP = 0.25;

/** 예시 사진 1~3장 중 하나를 프리뷰에 반투명으로 겹친다. 예시가 없는 템플릿에서는 렌더링하지 않는다. */
export function ExampleControls({ count, index, opacity, onIndex, onOpacity }: Props) {
  const { t } = useLang();
  if (count === 0) return null;
  return (
    <View style={styles.row}>
      <View style={styles.pill}>
        <Text style={styles.label}>{t('example.label')}</Text>
        <Pressable onPress={() => onIndex(null)} style={[styles.chip, index === null && styles.chipOn]}>
          <Text style={styles.chipTxt}>✕</Text>
        </Pressable>
        {Array.from({ length: Math.min(count, 3) }, (_, i) => (
          <Pressable key={i} onPress={() => onIndex(i)} style={[styles.chip, index === i && styles.chipOn]}>
            <Text style={styles.chipTxt}>{i + 1}</Text>
          </Pressable>
        ))}
      </View>
      {index !== null ? (
        <View style={styles.pill}>
          <Pressable onPress={() => onOpacity(Math.max(STEP, opacity - STEP))} hitSlop={8}>
            <Text style={styles.chipTxt}>−</Text>
          </Pressable>
          <Text style={styles.value}>{Math.round(opacity * 100)}%</Text>
          <Pressable onPress={() => onOpacity(Math.min(1 - STEP, opacity + STEP))} hitSlop={8}>
            <Text style={styles.chipTxt}>+</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.surfaceHigh,
  },
  label: { color: colors.text, fontWeight: '700', fontSize: 13 },
  chip: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent },
  chipTxt: { color: colors.text, fontSize: 14 },
  value: { color: colors.text, fontSize: 13, minWidth: 40, textAlign: 'center' },
});
