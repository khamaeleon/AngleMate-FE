# AngleMate (FE)

구도를 고르면 카메라 화면 위에 가이드선을 그려주는 카메라 앱.
React Native + Expo SDK 58 + VisionCamera v5 + Skia.

- 번들 ID / 패키지: `com.adpilot.anglemate`
- 백엔드: [AngleMate-BE](https://github.com/khamaeleon/AngleMate-BE) — 템플릿 동기화 API

## 시작하기 (Mac)

```sh
npm run bootstrap        # SDK 58 에 맞는 버전으로 의존성 설치 (최초 1회)
npm test                 # 순수 로직 테스트 (좌표 매핑, 배율, 템플릿 검증)
npx expo run:ios --device   # 실기기 빌드 (카메라는 시뮬레이터에서 안 됨)
npx expo run:android --device
```

VisionCamera 는 네이티브 모듈이라 Expo Go 에서는 실행되지 않고 dev build 가 필요하다.

### 템플릿 API 연결

`.env.example` 을 `.env` 로 복사하고 `EXPO_PUBLIC_API_URL` 에 AngleMate-BE 주소를 넣는다.
앱은 번들 템플릿으로 바로 뜨고, API 응답이 오면 서버 목록으로 교체한다. 주소가 비었거나 오프라인이면 번들만 쓴다.

## 구조

```
App.tsx                     SafeArea + CameraScreen
src/
  core/        순수 로직 (RN 의존성 없음, node:test 로 테스트)
    types.ts       템플릿·도형 타입
    frame.ts       비율 계산, 정규화 좌표 → 픽셀, 저장 사진 크롭 영역
    zoom.ts        raw zoom ↔ 표시 배율(0.5x/1x/2x…) 변환, 프리셋
    layout.ts      도형 → 그리기 명령(선/원/다각형/둥근 사각형)
    validate.ts    템플릿 JSON 검증 (잘못된 템플릿은 걸러냄)
  templates/   templates.json (구도 15개) + 로더, useTemplates (API 동기화, 실패 시 번들)
  overlay/     GuideCanvas — Skia 로 가이드 렌더링
  camera/      CameraScreen, 촬영·크롭·앨범 저장
  ui/          캐러셀, 배율 바, 토스트, 구도 설명 시트, 예시 오버레이 컨트롤
```

### 좌표 원칙

모든 템플릿 좌표는 **저장되는 사진 프레임 기준 0~1** 이다. 프리뷰 영역을 센서 비율(3:4)로 맞추고,
1:1 / 9:16 은 같은 `fitAspect` 계산으로 프리뷰에서는 바깥을 어둡게, 저장할 때는 같은 영역을 잘라낸다.
그래서 가이드에 맞춰 찍은 위치가 결과물에서도 그대로 유지된다.

### 템플릿 추가

`src/templates/templates.json` 에 항목을 추가하고 `npm test` 를 돌리면 검증된다.
도형 타입: `grid`, `point`, `circle`, `line`, `arrow`, `roundRect`, `polygon`.
`target: true` 는 2단계 실시간 피드백에서 피사체를 맞출 지점이다.

## 첫 실기기 실행 체크리스트

아래 항목은 클라우드 환경에서 패키지 설치 없이 작성되어 실기기에서 확인이 필요하다.

- [ ] `npm run typecheck` 통과. VisionCamera v5 API 이름이 다르면 여기서 잡힌다:
      `onStarted`, `onError`, `CameraRef.controller.zoom / displayableZoomFactor`, `CameraRef.focusTo`, `photoOutput.capturePhotoToFile`
- [ ] 배율 버튼 0.5x / 1x / 2x / 3x 가 실제 렌즈 배율과 일치 (iPhone 프로 모델은 0.5x = 초광각)
- [ ] 구도 선택 시 추천 배율 자동 적용 + 토스트
- [ ] 1:1, 9:16 촬영 결과물이 프리뷰에서 밝게 보이던 영역과 일치 (EXIF 회전 포함)
- [ ] 앨범 저장 권한 요청 → 저장 성공
- [ ] 탭 초점, 전면 카메라 전환, 백그라운드 복귀 시 카메라 재개
- [ ] `EXPO_PUBLIC_API_URL` 설정 시 서버 템플릿으로 교체, 비행기 모드에서는 번들 템플릿으로 동작

## 다음 단계

- 예시 사진 촬영 후 `examples` 에 URL 추가 (지금은 비어 있어 예시 컨트롤이 숨겨짐)
- 템플릿 로컬 캐시 + `since` 증분 동기화 (지금은 실행할 때마다 전체 수신)
- 2단계: 피사체 검출 Frame Processor + 방향 안내·햅틱, 수평계
