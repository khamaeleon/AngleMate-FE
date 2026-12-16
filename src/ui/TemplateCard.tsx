import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Template } from '../core/types';
import { useLang } from '../app/Lang';
import { GuideThumb } from '../overlay/GuideThumb';
import { exampleThumb } from '../templates/exampleSources';
import { colors } from './theme';

type Props = { template: Template; width: number; caption?: string; showTip?: boolean; onPress: () => void };

/** 홈·마이에서 쓰는 큰 구도 카드: 예시 사진 + 가이드 선 + 이름 (+ 팁) */
export function TemplateCard({ template, width, caption, showTip, onPress }: Props) {
  const height = Math.round((width * 4) / 3);
  const thumb = exampleThumb(template);
  const { t, pick } = useLang();
  const name = pick(template.name);
  return (
    <Pressable onPress={onPress} style={{ width }} accessibilityLabel={t('card.a11y', { name })}>
      <View style={[styles.photo, { width, height }]}>
        {/* 안드로이드에서 absoluteFill 이면 cover 가 안 먹어서 크기를 직접 준다 */}
        {thumb ? <Image source={thumb} resizeMode="cover" style={{ position: 'absolute', width, height }} /> : null}
        <GuideThumb shapes={template.shapes} width={width} height={height} scale={0.6} />
      </View>
      <Text style={styles.name} numberOfLines={1}>
        {name}
        {caption ? <Text style={styles.caption}>  {caption}</Text> : null}
      </Text>
      {showTip ? (
        <Text style={styles.tip} numberOfLines={2}>
          {pick(template.tip)}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  photo: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.surfaceHigh },
  name: { color: colors.text, fontSize: 14, fontWeight: '600', marginTop: 6 },
  caption: { color: colors.accent, fontSize: 12, fontWeight: '600' },
  tip: { color: colors.textDim, fontSize: 12, lineHeight: 16, marginTop: 2 },
});
