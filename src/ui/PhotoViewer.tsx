import { Ionicons } from '@expo/vector-icons';
import { FlatList, Image, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from './theme';
import { useLang } from '../app/Lang';

type Props = { photos: string[]; index: number | null; onClose: () => void };

/** 앱에서 찍은 사진을 크게 보는 화면. 좌우로 넘긴다. index 가 null 이면 닫힘 */
export function PhotoViewer({ photos, index, onClose }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  return (
    <Modal visible={index !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        {index !== null ? (
          <FlatList
            data={photos}
            horizontal
            pagingEnabled
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            keyExtractor={(uri) => uri}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => <Image source={{ uri: item }} style={{ width, height }} resizeMode="contain" />}
          />
        ) : null}
        <Pressable
          onPress={onClose}
          style={[styles.close, { top: insets.top + 8 }]}
          accessibilityLabel={t('viewer.close')}
          hitSlop={8}
        >
          <Ionicons name="close" size={28} color={colors.text} />
        </Pressable>
        {photos.length === 0 ? <Text style={styles.empty}>{t('viewer.empty')}</Text> : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center' },
  close: {
    position: 'absolute',
    right: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { color: colors.textDim, textAlign: 'center' },
});
