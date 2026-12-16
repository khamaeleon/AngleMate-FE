import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ASPECTS, fitAspect, nextAspect, type AspectKey } from '../core/frame';
import { resolvePendingSelect, withDraft } from '../core/preview';
import { categoryLabel, categoryTabs } from '../core/sync';
import type { Category, Template } from '../core/types';
import { FrameMask } from '../overlay/FrameOverlays';
import { GuideCanvas } from '../overlay/GuideCanvas';
import { exampleSources } from '../templates/exampleSources';
import { useCatalog } from '../templates/useCatalog';
import { ExampleControls } from '../ui/ExampleControls';
import { InfoSheet } from '../ui/InfoSheet';
import { useLang } from '../app/Lang';
import { TemplateCarousel } from '../ui/TemplateCarousel';
import { colors } from '../ui/theme';
import { isPreview } from './previewMode';
import { usePreviewMessages } from './usePreviewMessages';

// 데스크톱 브라우저에서도 휴대폰 화면 폭으로 보이게
const MAX_WIDTH = 480;

/**
 * 웹 버전 화면. 카메라 화면과 같은 배치에서 카메라 대신 예시 사진 위에 같은 GuideCanvas 를 그린다.
 * 셔터·배율·카메라 전환·검출은 없다.
 * 미리보기 모드(?preview=1)면 캐시 없이 서버 기준으로 시작하고, 어드민 메시지(템플릿 선택·초안)를 반영한다.
 */
export function WebScreen() {
  const { width: windowW } = useWindowDimensions();
  const camW = Math.min(windowW, MAX_WIDTH);
  const camH = Math.round((camW * 4) / 3);

  const catalog = useCatalog({ cache: !isPreview });
  const { selectId, selectSeq, draft } = usePreviewMessages(isPreview);
  const templates = useMemo(() => withDraft(catalog.templates, draft), [catalog.templates, draft]);
  const { categories } = catalog;
  const { t: tr, lang } = useLang();
  const tabs = useMemo(() => categoryTabs(categories, templates, lang), [categories, templates, lang]);

  const [selectedId, setSelectedId] = useState<string>(templates[0].id);
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [aspect, setAspect] = useState<AspectKey>('3:4');
  const [infoOpen, setInfoOpen] = useState(false);
  // 카메라가 없으니 예시 사진을 진하게 깔아 둔다
  const [exampleIndex, setExampleIndex] = useState<number | null>(0);
  const [exampleOpacity, setExampleOpacity] = useState(0.75);

  // 목록에서 없어진 id 면 첫 번째로
  const template: Template = templates.find((t) => t.id === selectedId) ?? templates[0];

  useEffect(() => {
    if (!tabs.some((t) => t.key === category)) setCategory('all');
  }, [tabs, category]);

  // 어드민이 고른 템플릿 / 편집 중인 초안으로 이동할 id. 목록에 아직 없으면(서버 동기화 전) 생길 때까지 기다린다.
  // 메시지를 받을 때만 정해지므로, 목록이 갱신돼도 사용자가 고른 카드를 어드민 선택으로 되돌리지 않는다.
  const [pendingId, setPendingId] = useState<string | null>(null);
  useEffect(() => {
    if (selectSeq > 0) setPendingId(selectId);
  }, [selectSeq, selectId]);
  const draftId = draft?.id ?? null;
  useEffect(() => {
    if (draftId !== null) setPendingId(draftId);
  }, [draftId]);

  useEffect(() => {
    const { apply, pending } = resolvePendingSelect(pendingId, templates);
    if (pending !== pendingId) setPendingId(pending);
    if (apply === null) return;
    const t = templates.find((x) => x.id === apply)!;
    setSelectedId(apply);
    setExampleIndex((prev) => (prev === null ? null : 0));
    setCategory((c) => (c === 'all' || c === t.category ? c : 'all'));
  }, [pendingId, templates]);

  const selectTemplate = (t: Template) => {
    setSelectedId(t.id);
    setExampleIndex((prev) => (prev === null ? null : 0));
  };

  // 구도에 추천 비율이 있으면 그 비율로 (카메라 화면과 같은 규칙)
  useEffect(() => {
    if (template.aspect) setAspect(template.aspect);
  }, [template.id, template.aspect]);

  const frame = useMemo(() => fitAspect({ width: camW, height: camH }, ASPECTS[aspect]), [camW, camH, aspect]);
  const examples = exampleSources(template);
  const exampleSource = exampleIndex !== null ? examples[exampleIndex] : undefined;
  const showingDraft = draft !== null && template.id === draft.id;

  return (
    <View style={styles.root}>
      <View style={{ width: camW, flex: 1 }}>
        <View style={[styles.preview, { width: camW, height: camH }]}>
          {exampleSource ? (
            <Image
              source={exampleSource}
              resizeMode="cover"
              style={{
                position: 'absolute',
                left: frame.x,
                top: frame.y,
                width: frame.width,
                height: frame.height,
                opacity: exampleOpacity,
                pointerEvents: 'none',
              }}
            />
          ) : null}

          <FrameMask frame={frame} />

          <View pointerEvents="none" style={{ position: 'absolute', left: frame.x, top: frame.y }}>
            <GuideCanvas shapes={template.shapes} width={frame.width} height={frame.height} />
          </View>

          {showingDraft ? (
            <View pointerEvents="none" style={[styles.badge, { top: frame.y + 60 }]}>
              <Text style={styles.badgeTxt}>{tr('web.draft')}</Text>
            </View>
          ) : null}

          <View style={styles.topBar}>
            <Pressable onPress={() => setAspect(nextAspect(aspect))} style={styles.topBtn} accessibilityLabel={tr('camera.a11yAspect')}>
              <Text style={styles.topTxt}>{aspect}</Text>
            </Pressable>
            <Pressable onPress={() => setInfoOpen(true)} style={styles.topBtn} accessibilityLabel={tr('camera.a11yInfo')}>
              <Ionicons name="information-circle-outline" size={30} color={colors.text} style={styles.topIcon} />
            </Pressable>
          </View>
        </View>

        <View style={styles.controls}>
          <ExampleControls
            count={examples.length}
            index={exampleIndex}
            opacity={exampleOpacity}
            onIndex={setExampleIndex}
            onOpacity={setExampleOpacity}
          />
          <TemplateCarousel
            templates={templates}
            tabs={tabs}
            selectedId={template.id}
            category={category}
            onCategory={setCategory}
            onSelect={selectTemplate}
          />
        </View>
      </View>

      <InfoSheet
        template={template}
        categoryLabel={categoryLabel(categories, template.category, lang)}
        visible={infoOpen}
        onClose={() => setInfoOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center' },
  preview: { overflow: 'hidden', backgroundColor: colors.surface },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  topIcon: { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  topBtn: { minWidth: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  topTxt: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  badge: {
    position: 'absolute',
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: colors.accent,
  },
  badgeTxt: { color: '#000', fontSize: 13, fontWeight: '700' },
  controls: { flex: 1, justifyContent: 'space-evenly', paddingTop: 8, paddingBottom: 12 },
});
