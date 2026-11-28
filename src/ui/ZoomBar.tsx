import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatZoom } from '../core/zoom';
import { colors } from './theme';

type Props = {
  presets: number[];
  value: number;
  recommended?: number;
  onChange: (z: number) => void;
};

export function ZoomBar({ presets, value, recommended, onChange }: Props) {
  return (
    <View style={styles.row}>
      {presets.map((z) => {
        const active = z === value;
        return (
          <Pressable key={z} onPress={() => onChange(z)} style={[styles.btn, active && styles.btnActive]} hitSlop={4}>
            <Text style={[styles.txt, active && styles.txtActive]}>{formatZoom(z)}</Text>
            {z === recommended && !active ? <View style={styles.dot} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignSelf: 'center',
    gap: 6,
    padding: 4,
    borderRadius: 24,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  btn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  btnActive: { borderWidth: 1.5, borderColor: colors.accent },
  txt: { color: colors.text, fontSize: 12, fontWeight: '600' },
  txtActive: { color: colors.accent },
  dot: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2, backgroundColor: colors.accent },
});
