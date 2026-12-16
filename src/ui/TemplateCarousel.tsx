import { FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { CategoryTab } from '../core/sync';
import type { Category, Template } from '../core/types';
import { GuideCanvas } from '../overlay/GuideCanvas';
import { exampleSources } from '../templates/exampleSources';
import { colors } from './theme';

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
          const thumb = exampleSources(item)[0];
          return (
            <Pressable onPress={() => onSelect(item)} style={styles.item} accessibilityLabel={`${item.name.ko} 구도`}>
              <View style={[styles.card, selected && styles.cardSelected]}>
                {thumb ? (
                  <>
                    {/* resizeMethod="resize": 안드로이드에서 원본(1086×1448)을 썸네일 크기로 디코딩해 메모리 절약 */}
                    <Image source={thumb} style={StyleSheet.absoluteFill} resizeMode="cover" resizeMethod="resize" />
                    <View style={[StyleSheet.absoluteFill, styles.dim]} />
                  </>
                ) : null}
                <GuideCanvas shapes={item.shapes} width={CARD_W} height={CARD_H} scale={0.5} />
              </View>
              <Text style={[styles.label, selected && styles.labelSelected]} numberOfLines={1}>
                {item.name.ko}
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
  dim: { backgroundColor: 'rgba(0,0,0,0.25)' },
  label: { color: colors.textDim, fontSize: 11, marginTop: 4 },
  labelSelected: { color: colors.text, fontWeight: '600' },
});
