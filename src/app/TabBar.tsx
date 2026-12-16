import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../ui/theme';
import type { Tab } from './AppData';

const TABS: { key: Tab; label: string; icon: keyof typeof Ionicons.glyphMap; iconOn: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'home', label: '홈', icon: 'home-outline', iconOn: 'home' },
  { key: 'camera', label: '카메라', icon: 'camera-outline', iconOn: 'camera' },
  { key: 'my', label: '마이', icon: 'person-outline', iconOn: 'person' },
];

export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((t) => {
        const on = t.key === tab;
        return (
          <Pressable
            key={t.key}
            onPress={() => onTab(t.key)}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={t.label}
          >
            <Ionicons name={on ? t.iconOn : t.icon} size={24} color={on ? colors.accent : colors.textDim} />
            <Text style={[styles.label, on && styles.labelOn]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.surfaceHigh,
    paddingTop: 6,
  },
  item: { flex: 1, alignItems: 'center', gap: 2 },
  label: { color: colors.textDim, fontSize: 11 },
  labelOn: { color: colors.accent, fontWeight: '600' },
});
