import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CategoryTab } from '../core/sync';
import type { Category, Template } from '../core/types';
import { GuideThumb } from '../overlay/GuideThumb';
import { exampleThumb } from '../templates/exampleSources';
import { colors } from './theme';
import { useLang } from '../app/Lang';

const CARD_W = 60;
const CARD_H = 80;

type Props = {
  templates: Template[];
  /** '전체' + 카테고리 탭 (core/sync categoryTabs) */
  tabs: CategoryTab[];
  selectedId: string;
  category: Category | 'all';
  onCategory: (c: Category | 'all') => void;
  onSelect: (t: Template) => void;
};

export function TemplateCarousel({ templates, tabs, selectedId, category, onCategory, onSelect }: Props) {
  const list = category === 'all' ? templates : templates.filter((t) => t.category === category);
  const { t, pick } = useLang();

  return (
    <View>
      <View style={styles.tabs}>
        {tabs.map((c) => (
          <Pressable key={c.key} onPress={() => onCategory(c.key)} hitSlop={6}>
            <Text style={[styles.tab, c.key === category && styles.tabActive]}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        horizontal
        data={list}
        keyExtractor={(t) => t.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const selected = item.id === selectedId;
          const thumb = exampleThumb(item);
          return (
            <Pressable onPress={() => onSelect(item)} style={styles.item} accessibilityLabel={t('carousel.a11y', { name: pick(item.name) })}>
              <View style={[styles.card, selected && styles.cardSelected]}>
                {thumb ? (
                  <>
                    {/* absoluteFill 로 두면 안드로이드에서 cover 가 적용되지 않아 왼쪽 위만 크게 보인다 → 크기를 직접 준다 */}
                    <Image source={thumb} style={styles.photo} resizeMode="cover" />
                    <View style={[StyleSheet.absoluteFill, styles.dim]} />
                  </>
                ) : null}
                <GuideThumb shapes={item.shapes} width={CARD_W} height={CARD_H} scale={0.5} />
              </View>
              <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
                {pick(item.name)}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 16, paddingHorizontal: 16, paddingBottom: 8 },
  tab: { color: colors.textDim, fontSize: 13, fontWeight: '600' },
  tabActive: { color: colors.text },
  list: { paddingHorizontal: 12, gap: 10 },
  item: { alignItems: 'center', width: CARD_W + 4 },
  card: {
    width: CARD_W + 4,
    height: CARD_H + 4,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cardSelected: { borderColor: colors.accent },
  photo: { position: 'absolute', left: 0, top: 0, width: CARD_W, height: CARD_H },
  dim: { backgroundColor: 'rgba(0,0,0,0.25)' },
  label: { color: colors.textDim, fontSize: 11, marginTop: 4 },
  labelSelected: { color: colors.text, fontWeight: '600' },
});
