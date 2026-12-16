import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
  type CameraRef,
  type DeviceFilter,
} from 'react-native-vision-camera';
import { useAppData } from '../app/AppData';
import type { Box } from '../core/accuracy';
import { isTransientCameraError } from '../core/cameraErrors';
import { ASPECTS, fitAspect, nextAspect, previewSize, type AspectKey } from '../core/frame';
import { categoryLabel, categoryTabs } from '../core/sync';
import type { Category, Template, Vec } from '../core/types';
import { formatZoom, nearestPreset } from '../core/zoom';
import { useDetectionSimulator } from '../feedback/useDetectionSimulator';
import { useSubjectDetection } from '../feedback/useSubjectDetection';
import { useTargetFeedback } from '../feedback/useTargetFeedback';
import { BoxOutline, FrameMask } from '../overlay/FrameOverlays';
import { GuideCanvas } from '../overlay/GuideCanvas';
import { exampleSources } from '../templates/exampleSources';
import { ExampleControls } from '../ui/ExampleControls';
import { InfoSheet } from '../ui/InfoSheet';
import { useLang } from '../app/Lang';
import { PhotoViewer } from '../ui/PhotoViewer';
import { TemplateCarousel } from '../ui/TemplateCarousel';
import { Toast, useToast } from '../ui/Toast';
import { ZoomBar } from '../ui/ZoomBar';
import { colors } from '../ui/theme';
import { PhotoPermissionError, saveCapturedPhoto } from './capture';
import { useCameraZoom } from './useCameraZoom';
import { useIsAppActive } from './useIsAppActive';

type Position = 'back' | 'front';

// 초광각·광각·망원을 묶은 가상 디바이스를 요청해야 배율 전환 시 렌즈가 자동으로 바뀐다.
// 프리뷰 아래 조작부(예시 토글·구도 캐러셀·셔터 줄)에 필요한 최소 높이
const CONTROLS_MIN_H = 270;

const BACK_LENSES: DeviceFilter = { physicalDevices: ['ultra-wide-angle', 'wide-angle', 'telephoto'] };

export function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  // 이 화면이 실제로 받은 높이 (하단 탭바를 뺀 높이)
  const [rootH, setRootH] = useState(0);
  // 프리뷰 영역 = 센서 원본 비율(3:4). 사진 프레임과 프리뷰가 1:1로 대응한다.
  // 아래 조작부가 탭바에 가려지지 않도록 높이가 모자라면 프리뷰를 줄인다.
  // 카메라 탭은 탭바가 없는 전체화면이라 아래 안전영역(홈 인디케이터)도 직접 비운다
  const { width: camW, height: camH } = previewSize(screenW, rootH - insets.top - insets.bottom, CONTROLS_MIN_H);

  const [position, setPosition] = useState<Position>('back');
  const device = useCameraDevice(position, position === 'back' ? BACK_LENSES : undefined);
  const { hasPermission, requestPermission } = useCameraPermission();
  const photoOutput = usePhotoOutput();
  const camera = useRef<CameraRef>(null);
  const isActive = useIsAppActive();
  const zoom = useCameraZoom(device, camera);

  const app = useAppData();
  const { t: tr, pick, lang } = useLang();
  const goHome = useCallback(() => app.setTab('home'), [app.setTab]);
  // 안드로이드 뒤로가기: 앱을 닫지 않고 홈으로
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goHome();
      return true;
    });
    return () => sub.remove();
  }, [goHome]);
  const { templates, categories, selected: template } = app;
  const tabs = useMemo(() => categoryTabs(categories, templates, lang), [categories, templates, lang]);
  const [category, setCategory] = useState<Category | 'all'>('all');
  useEffect(() => {
    if (!tabs.some((t) => t.key === category)) setCategory('all');
  }, [tabs, category]);
  const [aspect, setAspect] = useState<AspectKey>('3:4');
  const [toast, showToast] = useToast();
  const [infoOpen, setInfoOpen] = useState(false);
  // 예시 사진은 기본으로 켜 둔다(반투명). ✕를 누르면 템플릿을 바꿔도 꺼진 상태를 유지한다.
  const [exampleIndex, setExampleIndex] = useState<number | null>(0);
  const [exampleOpacity, setExampleOpacity] = useState(app.settings.exampleOpacity);
  // 마이 > 설정에서 바꾼 기본 투명도를 따른다
  useEffect(() => setExampleOpacity(app.settings.exampleOpacity), [app.settings.exampleOpacity]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [focus, setFocus] = useState<Vec | null>(null);
  const [busy, setBusy] = useState(false);
  const flash = useRef(new Animated.Value(0)).current;
  const focusTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!hasPermission) requestPermission();
  }, [hasPermission, requestPermission]);

  useEffect(() => () => {
    if (focusTimer.current) clearTimeout(focusTimer.current);
  }, []);

  // 구도에 추천 비율이 있으면 그 비율로 바꾼다 (사용자가 바꾼 비율은 다음 구도를 고를 때까지 유지)
  useEffect(() => {
    if (template.aspect) setAspect(template.aspect);
  }, [template.id, template.aspect]);

  const frame = useMemo(() => fitAspect({ width: camW, height: camH }, ASPECTS[aspect]), [camW, camH, aspect]);

  const onCameraError = useCallback((e: Error) => {
    if (isTransientCameraError(e)) return;
    if (__DEV__) console.warn('[camera]', e);
  }, []);

  const selectTemplate = (t: Template) => {
    app.select(t.id);
    setExampleIndex((prev) => (prev === null ? null : 0));
    Haptics.selectionAsync();
    if (position !== 'back') return;
    const z = zoom.applyRecommended(t.recommendedZoom);
    const ratio = t.aspect ? tr('camera.toastAspect', { aspect: t.aspect }) : '';
    showToast(tr('camera.toastZoom', { name: pick(t.name), zoom: formatZoom(z), aspect: ratio }));
  };

  const flip = () => {
    setPosition((p) => (p === 'back' ? 'front' : 'back'));
    zoom.reset();
  };

  // ── 실시간 구도 피드백 ──
  const feedback = useTargetFeedback(template, ASPECTS[aspect]);
  const { report, reset: resetFeedback } = feedback;
  const sim = useDetectionSimulator(frame, report, resetFeedback);

  // 실제 사물 검출 (네이티브 모듈). 시뮬레이터가 켜져 있으면 그쪽을 우선한다.
  const simOn = useRef(false);
  simOn.current = sim.box !== null;
  const [detectedBox, setDetectedBox] = useState<Box | null>(null);
  const onDetected = useCallback(
    (box: Box | null) => {
      if (simOn.current) return;
      setDetectedBox(box);
      report(box);
    },
    [report],
  );
  const detectionOutput = useSubjectDetection(ASPECTS[aspect], onDetected);
  const outputs = useMemo(
    () => (detectionOutput ? [photoOutput, detectionOutput] : [photoOutput]),
    [photoOutput, detectionOutput],
  );

  const onTapPreview = (e: GestureResponderEvent) => {
    if (sim.onTap(e)) return;
    const { locationX: x, locationY: y } = e.nativeEvent;
    setFocus({ x, y });
    camera.current?.focusTo({ x, y }).catch(() => {});
    if (focusTimer.current) clearTimeout(focusTimer.current);
    focusTimer.current = setTimeout(() => setFocus(null), 900);
  };

  const capture = async () => {
    if (busy) return;
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: 250, useNativeDriver: true }).start();
    try {
      const { filePath } = await photoOutput.capturePhotoToFile({}, {});
      await saveCapturedPhoto(filePath, aspect);
      showToast(tr('camera.saved'));
      app.recordUse(template.id);
      app.refreshPhotos();
    } catch (e) {
      if (e instanceof PhotoPermissionError) {
        Alert.alert(tr('camera.saveDeniedTitle'), tr('camera.saveDeniedBody'));
      } else {
        showToast(tr('camera.captureFailed'));
        if (__DEV__) console.warn('[capture]', e);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!hasPermission) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Pressable onPress={goHome} style={[styles.backBtn, { top: insets.top + 4 }]} accessibilityLabel={tr('camera.a11yBack')} hitSlop={8}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </Pressable>
        <Text style={styles.permTitle}>{tr('camera.permTitle')}</Text>
        <Text style={styles.permBody}>{tr('camera.permBody')}</Text>
        <Pressable style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnTxt}>{tr('camera.permButton')}</Text>
        </Pressable>
      </View>
    );
  }

  const examples = exampleSources(template);
  const exampleSource = exampleIndex !== null ? examples[exampleIndex] : undefined;

  return (
    <View
      style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      onLayout={(e) => setRootH(e.nativeEvent.layout.height)}
    >
      <View style={{ width: camW, height: camH, overflow: 'hidden', alignSelf: 'center' }}>
        {device ? (
          <Camera
            ref={camera}
            style={StyleSheet.absoluteFill}
            isActive={isActive}
            device={device}
            outputs={outputs}
            zoom={zoom.cameraZoom}
            onStarted={zoom.onStarted}
            onStopped={zoom.onStopped}
            onError={onCameraError}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.noDevice]}>
            <Text style={styles.permBody}>{tr('camera.noDevice')}</Text>
          </View>
        )}

        <Pressable style={StyleSheet.absoluteFill} onPress={onTapPreview} onLongPress={sim.onLongPress} delayLongPress={400} />

        <FrameMask frame={frame} />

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

        <View pointerEvents="none" style={{ position: 'absolute', left: frame.x, top: frame.y }}>
          <GuideCanvas shapes={template.shapes} width={frame.width} height={frame.height} highlight={feedback.highlight} />
        </View>

        {focus ? <View pointerEvents="none" style={[styles.focus, { left: focus.x - 36, top: focus.y - 36 }]} /> : null}

        {__DEV__ && detectedBox && !sim.box ? <BoxOutline frame={frame} box={detectedBox} variant="detected" /> : null}
        {sim.box ? <BoxOutline frame={frame} box={sim.box} variant="simulated" /> : null}

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: flash }]} />

        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <Pressable onPress={goHome} style={styles.topBtn} accessibilityLabel={tr('camera.a11yBack')} hitSlop={6}>
              <Ionicons name="chevron-back" size={28} color={colors.text} style={styles.topIcon} />
            </Pressable>
            <Pressable onPress={() => setAspect(nextAspect(aspect))} style={styles.topBtn} accessibilityLabel={tr('camera.a11yAspect')}>
              <Text style={styles.topTxt}>{aspect}</Text>
            </Pressable>
          </View>
          <Pressable onPress={() => setInfoOpen(true)} style={styles.topBtn} accessibilityLabel={tr('camera.a11yInfo')}>
            <Ionicons name="information-circle-outline" size={30} color={colors.text} style={styles.topIcon} />
          </Pressable>
        </View>

        {position === 'back' ? (
          <View style={styles.zoomWrap}>
            <ZoomBar
              presets={zoom.presets}
              value={zoom.zoom}
              recommended={nearestPreset(template.recommendedZoom, zoom.presets)}
              onChange={zoom.setZoom}
            />
          </View>
        ) : null}

        <Toast message={toast.message} nonce={toast.nonce} />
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
        <View style={styles.shutterRow}>
          <Pressable
            onPress={() => setViewerIndex(0)}
            disabled={app.photos.length === 0}
            style={styles.lastPhoto}
            accessibilityLabel={tr('camera.a11yPhotos')}
          >
            {app.photos[0] ? (
              <Image source={{ uri: app.photos[0] }} style={styles.lastPhotoImg} resizeMode="cover" />
            ) : (
              <Ionicons name="images-outline" size={22} color={colors.textDim} />
            )}
          </Pressable>
          <Pressable onPress={capture} disabled={busy || !device} style={styles.shutterOuter} accessibilityLabel={tr('camera.a11yShutter')}>
            <View style={[styles.shutterInner, busy && { opacity: 0.5 }]} />
          </Pressable>
          <Pressable onPress={flip} style={styles.sideBtn} accessibilityLabel={tr('camera.a11yFlip')}>
            <Ionicons name="camera-reverse-outline" size={26} color={colors.text} />
          </Pressable>
        </View>
      </View>

      <InfoSheet
        template={template}
        categoryLabel={categoryLabel(categories, template.category, lang)}
        example={examples[0]}
        visible={infoOpen}
        onClose={() => setInfoOpen(false)}
      />
      <PhotoViewer photos={app.photos} index={viewerIndex} onClose={() => setViewerIndex(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', padding: 32 },
  permTitle: { color: colors.text, fontSize: 20, fontWeight: '700' },
  permBody: { color: colors.textDim, fontSize: 14, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  permBtn: { marginTop: 24, paddingHorizontal: 24, height: 48, borderRadius: 12, backgroundColor: colors.accent, justifyContent: 'center' },
  permBtnTxt: { color: '#000', fontWeight: '700', fontSize: 15 },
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
  topLeft: { flexDirection: 'row', alignItems: 'center' },
  backBtn: { position: 'absolute', left: 8, padding: 6 },
  topIcon: { textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 4 },
  topBtn: { minWidth: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  topTxt: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  noDevice: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  focus: { position: 'absolute', width: 72, height: 72, borderWidth: 1.5, borderColor: colors.accent },
  zoomWrap: { position: 'absolute', left: 0, right: 0, bottom: 16 },
  controls: { flex: 1, justifyContent: 'space-evenly', paddingTop: 8, paddingBottom: 8 },
  shutterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 32 },
  lastPhoto: {
    width: 48,
    height: 48,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lastPhotoImg: { position: 'absolute', left: 0, top: 0, width: 48, height: 48 },
  sideBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterOuter: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.text },
});
