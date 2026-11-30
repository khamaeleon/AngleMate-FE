import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type GestureResponderEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Camera, useCameraDevice, useCameraPermission, usePhotoOutput, type CameraRef } from 'react-native-vision-camera';
import { ASPECTS, fitAspect, nextAspect, type AspectKey } from '../core/frame';
import type { Category, Template, Vec } from '../core/types';
import type { Box } from '../core/accuracy';
import { isTransientCameraError } from '../core/cameraErrors';
import { availablePresets, formatZoom, nearestPreset, toRaw, zoomScale } from '../core/zoom';
import { useSubjectDetection } from '../feedback/useSubjectDetection';
import { useTargetFeedback } from '../feedback/useTargetFeedback';
import { GuideCanvas } from '../overlay/GuideCanvas';
import { TEMPLATES } from '../templates';
import { useTemplates } from '../templates/useTemplates';
import { ExampleControls } from '../ui/ExampleControls';
import { exampleSources } from '../templates/exampleSources';
import { InfoSheet } from '../ui/InfoSheet';
import { TemplateCarousel } from '../ui/TemplateCarousel';
import { Toast } from '../ui/Toast';
import { ZoomBar } from '../ui/ZoomBar';
import { colors } from '../ui/theme';
import { PhotoPermissionError, saveCapturedPhoto } from './capture';
import { useIsAppActive } from './useIsAppActive';

type Position = 'back' | 'front';

// 초광각·광각·망원을 묶은 가상 디바이스를 요청해야 배율 전환 시 렌즈가 자동으로 바뀐다.
const BACK_LENSES = { physicalDevices: ['ultra-wide-angle', 'wide-angle', 'telephoto'] } as const;

export function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  // 프리뷰 영역 = 센서 원본 비율(3:4). 사진 프레임과 프리뷰가 1:1로 대응한다.
  const camW = screenW;
  const camH = Math.round((screenW * 4) / 3);

  const [position, setPosition] = useState<Position>('back');
  const device = useCameraDevice(position, position === 'back' ? BACK_LENSES : undefined);
  const { hasPermission, requestPermission } = useCameraPermission();
  const photoOutput = usePhotoOutput();
  const camera = useRef<CameraRef>(null);
  const isActive = useIsAppActive();

  const templates = useTemplates();
  const [template, setTemplate] = useState<Template>(TEMPLATES[0]);
  // 서버 목록으로 바뀌면 선택은 id 로 유지 (없어졌으면 첫 번째로)
  useEffect(() => {
    setTemplate((cur) => templates.find((t) => t.id === cur.id) ?? templates[0]);
  }, [templates]);
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [aspect, setAspect] = useState<AspectKey>('3:4');
  const [zoom, setZoom] = useState(1);
  const [scale, setScale] = useState(1);
  const [toast, setToast] = useState<{ msg: string | null; n: number }>({ msg: null, n: 0 });
  const [infoOpen, setInfoOpen] = useState(false);
  // 예시 사진은 기본으로 켜 둔다(반투명). ✕를 누르면 템플릿을 바꿔도 꺼진 상태를 유지한다.
  const [exampleIndex, setExampleIndex] = useState<number | null>(0);
  const [exampleOpacity, setExampleOpacity] = useState(0.35);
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

  const minRaw = device?.minZoom ?? 1;
  const maxRaw = device?.maxZoom ?? 1;
  const presets = useMemo(() => availablePresets(minRaw, maxRaw, scale), [minRaw, maxRaw, scale]);
  const rawZoom = toRaw(zoom, scale, minRaw, maxRaw);
  const frame = useMemo(() => fitAspect({ width: camW, height: camH }, ASPECTS[aspect]), [camW, camH, aspect]);

  const showToast = (msg: string) => setToast((t) => ({ msg, n: t.n + 1 }));

  // controller 는 onStarted 이후에만 생긴다. raw zoom ↔ 표시 배율 비율도 그때 읽는다.
  // 카메라가 돌기 전에 zoom 을 보내면 Android 에서 취소되므로, 시작된 뒤에만 zoom 을 넘긴다.
  const [started, setStarted] = useState(false);
  const onStarted = useCallback(() => {
    const c = camera.current?.controller;
    setScale(zoomScale(c?.zoom, c?.displayableZoomFactor));
    setStarted(true);
  }, []);
  const onStopped = useCallback(() => setStarted(false), []);
  const onCameraError = useCallback((e: Error) => {
    if (isTransientCameraError(e)) return;
    if (__DEV__) console.warn('[camera]', e);
  }, []);

  const selectTemplate = (t: Template) => {
    setTemplate(t);
    setExampleIndex((prev) => (prev === null ? null : 0));
    Haptics.selectionAsync();
    if (position !== 'back') return;
    const z = nearestPreset(t.recommendedZoom, presets);
    setZoom(z);
    showToast(`${t.name.ko} 구도의 추천 배율(${formatZoom(z)})을 적용했어요`);
  };

  const flip = () => {
    setPosition((p) => (p === 'back' ? 'front' : 'back'));
    setZoom(1);
    setScale(1);
  };

  // ── 실시간 구도 피드백 ──
  const feedback = useTargetFeedback(template, ASPECTS[aspect]);

  // 개발 모드 시뮬레이터: 프리뷰를 길게 누르면 가짜 피사체가 생기고, 탭하면 그 위치로 옮겨진다.
  // 네이티브 검출기 없이 색 전환·진동을 확인하기 위한 것 (다시 길게 누르면 꺼짐).
  const [simBox, setSimBox] = useState<Box | null>(null);
  const boxAt = (x: number, y: number): Box => {
    const width = 0.2;
    const height = (0.2 * frame.width) / frame.height;
    return { x: (x - frame.x) / frame.width - width / 2, y: (y - frame.y) / frame.height - height / 2, width, height };
  };
  const onLongPressPreview = (e: GestureResponderEvent) => {
    if (!__DEV__) return;
    const { locationX: x, locationY: y } = e.nativeEvent;
    setSimBox((b) => (b ? null : boxAt(x, y)));
  };
  const { report } = feedback;

  // 실제 사물 검출 (네이티브 모듈). 시뮬레이터가 켜져 있으면 그쪽을 우선한다.
  const simOn = useRef(false);
  simOn.current = simBox !== null;
  const [detectedBox, setDetectedBox] = useState<Box | null>(null);
  const onDetected = useCallback(
    (box: Box | null) => {
      if (simOn.current) return;
      setDetectedBox(box);
      report(box);
    },
    [report],
  );
  const detectionOutput = useSubjectDetection(ASPECTS[aspect], position === 'front', onDetected);
  const outputs = useMemo(
    () => (detectionOutput ? [photoOutput, detectionOutput] : [photoOutput]),
    [photoOutput, detectionOutput],
  );
  useEffect(() => {
    if (!simBox) return;
    const id = setInterval(() => report(simBox), 150);
    return () => {
      clearInterval(id);
      report(null);
      report(null);
      report(null);
    };
  }, [simBox, report]);

  const onTapPreview = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    if (simBox) {
      setSimBox(boxAt(x, y));
      return;
    }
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
      showToast('앨범에 저장했어요');
    } catch (e) {
      if (e instanceof PhotoPermissionError) {
        Alert.alert('사진 저장 권한이 필요해요', '설정에서 AngleMate의 사진 접근을 허용해 주세요.');
      } else {
        showToast('촬영에 실패했어요. 다시 시도해 주세요');
        if (__DEV__) console.warn('[capture]', e);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!hasPermission) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <Text style={styles.permTitle}>카메라 권한이 필요해요</Text>
        <Text style={styles.permBody}>구도 가이드를 카메라 화면 위에 보여주려면 카메라 접근을 허용해 주세요.</Text>
        <Pressable style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnTxt}>권한 허용하기</Text>
        </Pressable>
      </View>
    );
  }

  const examples = exampleSources(template);
  const exampleSource = exampleIndex !== null ? examples[exampleIndex] : undefined;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={{ width: camW, height: camH, overflow: 'hidden' }}>
        {device ? (
          <Camera
            ref={camera}
            style={StyleSheet.absoluteFill}
            isActive={isActive}
            device={device}
            outputs={outputs}
            zoom={started ? rawZoom : undefined}
            onStarted={onStarted}
            onStopped={onStopped}
            onError={onCameraError}
          />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.noDevice]}>
            <Text style={styles.permBody}>카메라를 찾을 수 없어요</Text>
          </View>
        )}

        <Pressable style={StyleSheet.absoluteFill} onPress={onTapPreview} onLongPress={onLongPressPreview} delayLongPress={400} />

        {/* 선택한 비율 바깥은 어둡게 */}
        {frame.y > 0 ? (
          <>
            <View pointerEvents="none" style={[styles.mask, { top: 0, left: 0, right: 0, height: frame.y }]} />
            <View pointerEvents="none" style={[styles.mask, { bottom: 0, left: 0, right: 0, height: frame.y }]} />
          </>
        ) : null}
        {frame.x > 0 ? (
          <>
            <View pointerEvents="none" style={[styles.mask, { top: 0, bottom: 0, left: 0, width: frame.x }]} />
            <View pointerEvents="none" style={[styles.mask, { top: 0, bottom: 0, right: 0, width: frame.x }]} />
          </>
        ) : null}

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

        {__DEV__ && detectedBox && !simBox ? (
          <View
            pointerEvents="none"
            style={[
              styles.detectedBox,
              {
                left: frame.x + detectedBox.x * frame.width,
                top: frame.y + detectedBox.y * frame.height,
                width: detectedBox.width * frame.width,
                height: detectedBox.height * frame.height,
              },
            ]}
          />
        ) : null}

        {simBox ? (
          <View
            pointerEvents="none"
            style={[
              styles.simBox,
              {
                left: frame.x + simBox.x * frame.width,
                top: frame.y + simBox.y * frame.height,
                width: simBox.width * frame.width,
                height: simBox.height * frame.height,
              },
            ]}
          />
        ) : null}

        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#fff', opacity: flash }]} />

        <View style={styles.topBar}>
          <Pressable onPress={() => setAspect(nextAspect(aspect))} style={styles.topBtn} accessibilityLabel="비율 변경">
            <Text style={styles.topTxt}>{aspect}</Text>
          </Pressable>
          <View style={styles.topRight}>
            <Pressable onPress={() => setInfoOpen(true)} style={styles.topBtn} accessibilityLabel="구도 설명">
              <Ionicons name="information-circle-outline" size={30} color={colors.text} style={styles.topIcon} />
            </Pressable>
            <Pressable onPress={flip} style={styles.topBtn} accessibilityLabel="카메라 전환">
              <Ionicons name="camera-reverse-outline" size={30} color={colors.text} style={styles.topIcon} />
            </Pressable>
          </View>
        </View>

        {position === 'back' ? (
          <View style={styles.zoomWrap}>
            <ZoomBar presets={presets} value={zoom} recommended={nearestPreset(template.recommendedZoom, presets)} onChange={setZoom} />
          </View>
        ) : null}

        <Toast message={toast.msg} nonce={toast.n} />
      </View>

      <View style={[styles.controls, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <ExampleControls
          count={examples.length}
          index={exampleIndex}
          opacity={exampleOpacity}
          onIndex={setExampleIndex}
          onOpacity={setExampleOpacity}
        />
        <TemplateCarousel
          templates={templates}
          selectedId={template.id}
          category={category}
          onCategory={setCategory}
          onSelect={selectTemplate}
        />
        <Pressable onPress={capture} disabled={busy || !device} style={styles.shutterOuter} accessibilityLabel="촬영">
          <View style={[styles.shutterInner, busy && { opacity: 0.5 }]} />
        </Pressable>
      </View>

      <InfoSheet template={template} visible={infoOpen} onClose={() => setInfoOpen(false)} />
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
  topRight: { flexDirection: 'row' },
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
  mask: { position: 'absolute', backgroundColor: colors.mask },
  focus: { position: 'absolute', width: 72, height: 72, borderWidth: 1.5, borderColor: colors.accent },
  detectedBox: { position: 'absolute', borderWidth: 1, borderColor: '#00E5FF', borderRadius: 4 },
  simBox: { position: 'absolute', borderWidth: 2, borderStyle: 'dashed', borderColor: '#FF2D95', borderRadius: 6 },
  zoomWrap: { position: 'absolute', left: 0, right: 0, bottom: 16 },
  controls: { flex: 1, justifyContent: 'space-evenly', paddingTop: 8 },
  shutterOuter: {
    alignSelf: 'center',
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
