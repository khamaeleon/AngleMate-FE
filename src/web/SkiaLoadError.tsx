import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../ui/theme';

/** 웹: canvaskit.wasm 을 못 불러왔을 때 빈 화면 대신 보여 주는 안내 (index.ts) */
export default function SkiaLoadError() {
  return (
    <View style={styles.root}>
      <Text style={styles.txt}>그래픽 엔진(canvaskit.wasm)을 불러오지 못했어요 — npm run web:prepare 를 확인하세요</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  txt: { color: colors.text, fontSize: 15, textAlign: 'center' },
});
