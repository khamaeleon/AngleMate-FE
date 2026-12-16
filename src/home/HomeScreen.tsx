import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppData } from '../app/AppData';
import { resolveTemplates } from '../core/history';
import type { Template } from '../core/types';
import { TemplateCard } from '../ui/TemplateCard';
import { colors } from '../ui/theme';
import { useLang } from '../app/Lang';

const PAD = 16;
const GAP = 12;

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { templates, categories, history, select, setTab } = useAppData();
  const { t, pick } = useLang();

  const recent = resolveTemplates(history.recent, templates);
  const sections = categories
    .map((c) => ({ id: c.id, name: pick(c.name), items: templates.filter((t) => t.category === c.id) }))
    .filter((s) => s.items.length > 0);
  const colW = (width - PAD * 2 - GAP) / 2;

  const open = (t: Template) => {
    select(t.id);
    setTab('camera');
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 24 }}>
      <Text style={styles.title}>AngleMate</Text>
      <Text style={styles.subtitle}>{t('home.subtitle')}</Text>

      {recent.length > 0 ? (
        <>
          <Text style={styles.section}>{t('home.recent')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
            {recent.map((t) => (
              <TemplateCard key={t.id} template={t} width={96} onPress={() => open(t)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      {sections.map((s) => (
        <View key={s.id}>
          <Text style={styles.section}>{s.name}</Text>
          <View style={styles.grid}>
            {s.items.map((t) => (
              <TemplateCard key={t.id} template={t} width={colW} showTip onPress={() => open(t)} />
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', paddingHorizontal: PAD },
  subtitle: { color: colors.textDim, fontSize: 14, paddingHorizontal: PAD, marginTop: 4 },
  section: { color: colors.text, fontSize: 18, fontWeight: '700', paddingHorizontal: PAD, marginTop: 28, marginBottom: 12 },
  row: { paddingHorizontal: PAD, gap: GAP },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: PAD, columnGap: GAP, rowGap: 20 },
});
