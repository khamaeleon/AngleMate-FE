import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../ui/theme';
import type { Tab } from './AppData';
import { useLang } from './Lang';
import type { StringKey } from '../core/i18n';

const TABS: { key: Tab; label: StringKey; icon: keyof typeof Ionicons.glyphMap; iconOn: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'home', label: 'tab.home', icon: 'home-outline', iconOn: 'home' },
  { key: 'camera', label: 'tab.camera', icon: 'camera-outline', iconOn: 'camera' },
  { key: 'my', label: 'tab.my', icon: 'person-outline', iconOn: 'person' },
];

const CAMERA_SIZE = 60;

/** 홈·마이 아래 탭바. 카메라는 가운데 위로 튀어나온 큰 버튼 (카메라 탭은 전체화면이라 탭바가 없다) */
export function TabBar({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const insets = useSafeAreaInsets();
  const { t: tr } = useLang();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {TABS.map((t) => {
        const on = t.key === tab;
        if (t.key === 'camera') {
          return (
            <View key={t.key} style={styles.item}>
              <Pressable
                onPress={() => onTab(t.key)}
                style={({ pressed }) => [styles.camera, pressed && { opacity: 0.85 }]}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={tr(t.label)}
              >
                <Ionicons name="camera-outline" size={26} color={colors.onAccent} />
              </Pressable>
            </View>
          );
        }
        return (
          <Pressable
            key={t.key}
            onPress={() => onTab(t.key)}
            style={styles.item}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={tr(t.label)}
          >
            <Ionicons name={on ? t.iconOn : t.icon} size={24} color={on ? colors.accent : colors.textDim} />
            <Text style={[styles.label, on && styles.labelOn]}>{tr(t.label)}</Text>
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
  camera: {
    width: CAMERA_SIZE,
    height: CAMERA_SIZE,
    borderRadius: CAMERA_SIZE / 2,
    marginTop: -24,
    backgroundColor: colors.accent,
    borderWidth: 4,
    borderColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { color: colors.textDim, fontSize: 11 },
  labelOn: { color: colors.accent, fontWeight: '600' },
});
