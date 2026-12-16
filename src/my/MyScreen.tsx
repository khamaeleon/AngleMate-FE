import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import appJson from '../../app.json';
import { OPACITY_CHOICES, useAppData } from '../app/AppData';
import { resolveTemplates, topIds } from '../core/history';
import { PhotoViewer } from '../ui/PhotoViewer';
import { TemplateCard } from '../ui/TemplateCard';
import { colors } from '../ui/theme';
import { useLang } from '../app/Lang';
import { LANGS, LANG_LABEL } from '../core/i18n';

const PAD = 16;
const GAP = 3;
const GRID_MAX = 30;

export function MyScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { templates, history, photos, settings, setExampleOpacity, select, setTab } = useAppData();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const { t, lang, setLang } = useLang();

  const favorites = resolveTemplates(topIds(history, 5), templates);
  const cell = (width - PAD * 2 - GAP * 2) / 3;

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 24 }}>
      <Text style={styles.title}>{t('my.title')}</Text>

      <Text style={styles.section}>
        {t('my.photos')} <Text style={styles.count}>{photos.length > 0 ? photos.length : ''}</Text>
      </Text>
      {photos.length === 0 ? (
        <Text style={styles.empty}>{t('my.photosEmpty')}</Text>
      ) : (
        <View style={styles.grid}>
          {photos.slice(0, GRID_MAX).map((uri, i) => (
            <Pressable key={uri} onPress={() => setViewerIndex(i)} accessibilityLabel={t('my.photoA11y', { n: i + 1 })}>
              <Image source={{ uri }} style={{ width: cell, height: cell, backgroundColor: colors.surfaceHigh }} resizeMode="cover" />
            </Pressable>
          ))}
        </View>
      )}

      <Text style={styles.section}>{t('my.favorites')}</Text>
      {favorites.length === 0 ? (
        <Text style={styles.empty}>{t('my.favoritesEmpty')}</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
          {favorites.map((tpl) => (
            <TemplateCard
              key={tpl.id}
              template={tpl}
              width={96}
              caption={t('my.useCount', { n: history.counts[tpl.id] })}
              onPress={() => {
                select(tpl.id);
                setTab('camera');
              }}
            />
          ))}
        </ScrollView>
      )}

      <Text style={styles.section}>{t('my.settings')}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>{t('my.language')}</Text>
        <View style={styles.chips}>
          {LANGS.map((l) => {
            const on = l === lang;
            return (
              <Pressable key={l} onPress={() => setLang(l)} style={[styles.chip, on && styles.chipOn]} accessibilityState={{ selected: on }}>
                <Text style={[styles.chipTxt, on && styles.chipTxtOn]}>{LANG_LABEL[l]}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.divider} />
        <Text style={styles.label}>{t('my.opacity')}</Text>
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
          <Text style={styles.label}>{t('my.version')}</Text>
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
