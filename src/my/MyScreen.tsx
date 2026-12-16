import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import appJson from '../../app.json';
import { OPACITY_CHOICES, useAppData } from '../app/AppData';
import { resolveTemplates, topIds } from '../core/history';
import { PhotoViewer } from '../ui/PhotoViewer';
import { TemplateCard } from '../ui/TemplateCard';
import { colors } from '../ui/theme';

const PAD = 16;
const GAP = 3;
const GRID_MAX = 30;

export function MyScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { templates, history, photos, settings, setExampleOpacity, select, setTab } = useAppData();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const favorites = resolveTemplates(topIds(history, 5), templates);
  const cell = (width - PAD * 2 - GAP * 2) / 3;

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 24 }}>
      <Text style={styles.title}>마이</Text>

      <Text style={styles.section}>
        내가 찍은 사진 <Text style={styles.count}>{photos.length > 0 ? photos.length : ''}</Text>
      </Text>
      {photos.length === 0 ? (
        <Text style={styles.empty}>AngleMate로 찍은 사진이 여기에 모여요.</Text>
      ) : (
        <View style={styles.grid}>
          {photos.slice(0, GRID_MAX).map((uri, i) => (
            <Pressable key={uri} onPress={() => setViewerIndex(i)} accessibilityLabel={`사진 ${i + 1} 보기`}>
              <Image source={{ uri }} style={{ width: cell, height: cell, backgroundColor: colors.surfaceHigh }} resizeMode="cover" />
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.section}>자주 쓴 구도</Text>
      {favorites.length === 0 ? (
        <Text style={styles.empty}>사진을 찍으면 많이 쓴 구도가 여기에 보여요.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {favorites.map((t) => (
            <TemplateCard
              key={t.id}
              template={t}
              width={96}
              caption={`${history.counts[t.id]}회`}
              onPress={() => {
                select(t.id);
                setTab('camera');
              }}
            />
          ))}
        </ScrollView>
      )}

      <Text style={styles.section}>설정</Text>
      <View style={styles.card}>
        <Text style={styles.label}>예시 사진 기본 투명도</Text>
        <View style={styles.chips}>
          {OPACITY_CHOICES.map((o) => {
            const on = Math.abs(o - settings.exampleOpacity) < 0.001;
            return (
              <Pressable key={o} onPress={() => setExampleOpacity(o)} style={[styles.chip, on && styles.chipOn]}>
                <Text style={[styles.chipTxt, on && styles.chipTxtOn]}>{Math.round(o * 100)}%</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.divider} />
        <View style={styles.line}>
          <Text style={styles.label}>앱 버전</Text>
          <Text style={styles.value}>{appJson.expo.version}</Text>
        </View>
      </View>

      <PhotoViewer photos={photos} index={viewerIndex} onClose={() => setViewerIndex(null)} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', paddingHorizontal: PAD },
  section: { color: colors.text, fontSize: 18, fontWeight: '700', paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  count: { color: colors.accent, fontSize: 15 },
  empty: { color: colors.textDim, fontSize: 14, paddingHorizontal: PAD },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, paddingHorizontal: PAD },
  row: { paddingHorizontal: PAD, gap: 12 },
  card: { marginHorizontal: PAD, padding: 16, borderRadius: 14, backgroundColor: colors.surface },
  label: { color: colors.text, fontSize: 15 },
  value: { color: colors.textDim, fontSize: 15 },
  chips: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 14, height: 34, borderRadius: 17, backgroundColor: colors.surfaceHigh, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent },
  chipTxt: { color: colors.text, fontSize: 14, fontWeight: '600' },
  chipTxtOn: { color: '#000' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.surfaceHigh, marginVertical: 16 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
