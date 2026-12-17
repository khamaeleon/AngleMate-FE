import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppData } from '../app/AppData';
import { useLang } from '../app/Lang';
import { dailyPick } from '../core/daily';
import { resolveTemplates } from '../core/history';
import { searchTemplates } from '../core/search';
import type { Template } from '../core/types';
import { GuideThumb } from '../overlay/GuideThumb';
import { exampleSources, exampleThumb } from '../templates/exampleSources';
import { TemplateCard } from '../ui/TemplateCard';
import { colors } from '../ui/theme';

const PAD = 16;
const GAP = 12;
const ALL = 'all';
const RECENT_SIZE = 72;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { templates, categories, history, select, setTab } = useAppData();
  const { t, pick } = useLang();
  const [cat, setCat] = useState(ALL);
  /** null 이면 검색 안 하는 중 */
  const [query, setQuery] = useState<string | null>(null);
  const results = useMemo(() => (query ? searchTemplates(templates, query) : []), [templates, query]);

  const recent = resolveTemplates(history.recent, templates);
  const today = useMemo(() => dailyPick(templates, new Date()), [templates]);
  const sections = categories
    .map((c) => ({ id: c.id, name: pick(c.name), items: templates.filter((x) => x.category === c.id) }))
    .filter((s) => s.items.length > 0);
  const shown = cat === ALL ? sections : sections.filter((s) => s.id === cat);
  const chips = [{ id: ALL, name: t('category.all') }, ...sections.map((s) => ({ id: s.id, name: s.name }))];

  const colW = (width - PAD * 2 - GAP) / 2;
  const heroW = width - PAD * 2;
  const heroH = Math.round(heroW * 1.17);

  const open = (x: Template) => {
    select(x.id);
    setTab('camera');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 32 }}>
      {query === null ? (
        <View style={styles.header}>
          <View style={styles.brand}>
            <Image source={require('../../assets/icon.png')} style={styles.logo} />
            <Text style={styles.brandName}>AngleMate</Text>
          </View>
          <Pressable
            onPress={() => setQuery('')}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel={t('home.search')}
          >
            <Ionicons name="search" size={20} color={colors.text} />
          </Pressable>
        </View>
      ) : (
        <View style={styles.header}>
          <View style={styles.searchBox}>
            <Ionicons name="search" size={18} color={colors.textDim} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              autoFocus
              placeholder={t('home.searchPlaceholder')}
              placeholderTextColor={colors.textDim}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel={t('home.search')}
              style={styles.searchInput}
            />
          </View>
          <Pressable onPress={() => setQuery(null)} style={styles.cancel} accessibilityRole="button">
            <Text style={styles.cancelText}>{t('home.searchCancel')}</Text>
          </Pressable>
        </View>
      )}

      {query !== null ? (
        query.trim() === '' ? null : results.length === 0 ? (
          <Text style={styles.empty}>{t('home.searchEmpty', { q: query.trim() })}</Text>
        ) : (
          <>
            <Text style={styles.count}>{t('home.searchCount', { n: results.length })}</Text>
            <View style={styles.grid}>
              {results.map((x) => (
                <TemplateCard key={x.id} template={x} width={colW} showTip onPress={() => open(x)} />
              ))}
            </View>
          </>
        )
      ) : (
        <>
          <Text style={styles.title}>{t('home.greeting')}</Text>
          <Text style={styles.subtitle}>{t('home.subtitle')}</Text>

          {today ? <Hero template={today} width={heroW} height={heroH} onPress={() => open(today)} /> : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {chips.map((c) => {
              const on = c.id === cat;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCat(c.id)}
                  style={[styles.chip, on && styles.chipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.chipText, on && styles.chipTextOn]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {recent.length > 0 ? (
            <>
              <Text style={styles.section}>{t('home.recent')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
                {recent.map((x, i) => (
                  <RecentItem key={x.id} template={x} first={i === 0} onPress={() => open(x)} />
                ))}
              </ScrollView>
            </>
          ) : null}

          {shown.map((s) => (
            <View key={s.id}>
              <Text style={styles.section}>{s.name}</Text>
              <View style={styles.grid}>
                {s.items.map((x) => (
                  <TemplateCard key={x.id} template={x} width={colW} showTip onPress={() => open(x)} />
                ))}
              </View>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

/** 맨 위 큰 카드: 오늘의 구도 예시 사진 + 가이드 + 바로 촬영 버튼 */
function Hero({ template, width, height, onPress }: { template: Template; width: number; height: number; onPress: () => void }) {
  const { t, pick } = useLang();
  const photo = exampleSources(template)[0];
  const name = pick(template.name);
  return (
    <View style={[styles.hero, { width, height }]}>
      {photo ? <Image source={photo} resizeMode="cover" style={{ position: 'absolute', width, height }} /> : null}
      <GuideThumb shapes={template.shapes} width={width} height={height} scale={0.8} />
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{t('home.today')}</Text>
      </View>
      <View style={styles.heroInfo}>
        <Text style={styles.heroName}>{name}</Text>
        <Text style={styles.heroTip} numberOfLines={2}>
          {pick(template.tip)}
        </Text>
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.shoot, pressed && { opacity: 0.85 }]}
          accessibilityRole="button"
          accessibilityLabel={t('card.a11y', { name })}
        >
          <Ionicons name="camera-outline" size={20} color={colors.onAccent} />
          <Text style={styles.shootText}>{t('info.shoot')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function RecentItem({ template, first, onPress }: { template: Template; first: boolean; onPress: () => void }) {
  const { t, pick } = useLang();
  const name = pick(template.name);
  const thumb = exampleThumb(template);
  return (
    <Pressable onPress={onPress} style={styles.recent} accessibilityLabel={t('card.a11y', { name })}>
      <View style={[styles.recentPhoto, first && styles.recentPhotoFirst]}>
        {thumb ? <Image source={thumb} resizeMode="cover" style={{ width: RECENT_SIZE, height: RECENT_SIZE }} /> : null}
      </View>
      <Text style={styles.recentName} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: PAD, height: 48 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flex: 1,
    height: 44,
    borderRadius: 14,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, color: colors.text, fontSize: 15, paddingVertical: 0 },
  cancel: { height: 44, justifyContent: 'center', paddingLeft: 4 },
  cancelText: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  count: { color: colors.textDim, fontSize: 13, paddingHorizontal: PAD, marginTop: 16, marginBottom: 12 },
  empty: { color: colors.textDim, fontSize: 14, textAlign: 'center', marginTop: 48, paddingHorizontal: PAD },
  logo: { width: 28, height: 28, borderRadius: 8 },
  brandName: { color: colors.text, fontSize: 17, fontWeight: '700' },
  title: { color: colors.text, fontSize: 24, lineHeight: 32, fontWeight: '800', paddingHorizontal: PAD, marginTop: 14 },
  subtitle: { color: colors.textDim, fontSize: 14, paddingHorizontal: PAD, marginTop: 4, marginBottom: 16 },
  hero: { marginHorizontal: PAD, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surface },
  badge: {
    position: 'absolute',
    top: 16,
    left: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  badgeText: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  heroInfo: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    paddingTop: 16,
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  heroName: { color: colors.text, fontSize: 26, fontWeight: '800' },
  heroTip: { color: 'rgba(255,255,255,0.8)', fontSize: 14, lineHeight: 20 },
  shoot: {
    marginTop: 10,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shootText: { color: colors.onAccent, fontSize: 16, fontWeight: '700' },
  chips: { paddingHorizontal: PAD, gap: 8, marginTop: 24 },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.text, borderColor: colors.text },
  chipText: { color: colors.text, fontSize: 14, fontWeight: '500' },
  chipTextOn: { color: colors.bg, fontWeight: '700' },
  section: { color: colors.text, fontSize: 18, fontWeight: '700', paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  row: { paddingHorizontal: PAD, gap: GAP },
  recent: { width: RECENT_SIZE + 8, alignItems: 'center', gap: 6 },
  recentPhoto: {
    width: RECENT_SIZE + 4,
    height: RECENT_SIZE + 4,
    borderRadius: (RECENT_SIZE + 4) / 2,
    borderWidth: 2,
    borderColor: colors.border,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceHigh,
  },
  recentPhotoFirst: { borderColor: colors.accent },
  recentName: { color: colors.text, fontSize: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: PAD, columnGap: GAP, rowGap: 20 },
});
