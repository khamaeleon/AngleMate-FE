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

### 테스트 APK 만들기

```sh
npm run apk -- 0.1.1     # 버전(숫자.숫자.숫자)
```

`app.json` 의 `version` 을 넣은 버전으로, `android.versionCode` 를 1 올린 뒤 `expo prebuild -p android` 로 `android/` 를 맞추고
릴리스 APK 를 빌드해 `dist/anglemate-<버전>-release.apk` 에 저장한다. 서버 주소는 `.env` 의 `EXPO_PUBLIC_API_URL`(셸 값은 무시).
빌드 뒤 APK 버전과 JS 번들 속 서버 주소를 확인한다. 서명은 디버그 키라 테스트 배포용이다(스토어용 아님).
만든 파일은 BE 어드민 'APK 배포' 메뉴에 같은 버전으로 올리면 `https://anglemate.api.adpilot.co.kr/download` 에서 받을 수 있다.
바뀐 `app.json` 은 커밋해 둔다.

### 템플릿 API 연결

`.env.example` 을 `.env` 로 복사하고 `EXPO_PUBLIC_API_URL` 에 AngleMate-BE 주소를 넣는다.
앱은 번들 템플릿으로 바로 뜨고, 저장해 둔 목록(`template-catalog.json`)이 있으면 그걸로 바꾼 뒤
서버에 `since=<cursor>` 로 바뀐 것만 요청해 반영·저장한다. 주소가 비었거나 오프라인이면 캐시(없으면 번들)를 쓴다.
카테고리도 서버 `/v1/categories` 를 따른다 (템플릿이 있는 카테고리만 탭으로 보임).

`src/core/validate.ts` 규칙을 바꾸면 `useCatalog.ts` 의 `CACHE_VERSION` 을 올린다 (예전 앱이 건너뛴 템플릿을 다시 받도록).
`types.ts`·`validate.ts`·`templates.json` 은 BE 와 공유한다: 고친 뒤 BE 에서 `npm run sync-shared`.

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
    sync.ts        서버 동기화 응답 병합(since 증분), 카테고리 탭
    accuracy.ts    실시간 피드백 판정 (검출 박스 ↔ 목표, 빨강/노랑/초록)
  templates/   templates.json (구도 15개) + 기본 카테고리, useCatalog (로컬 캐시 + since 증분 동기화, 실패 시 캐시/번들)
  feedback/    피사체 검출 Frame Output, 목표 판정 상태, 개발용 검출 시뮬레이터
  overlay/     GuideCanvas — Skia 로 가이드 렌더링, 비율 마스크·박스 표시
  camera/      CameraScreen, 배율 훅(useCameraZoom), 촬영·크롭·앨범 저장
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

- `premium` 템플릿: 결제 흐름이 생기면 잠금 표시·구매 유도 (지금은 데이터 필드만 있음)
- 2단계: 피사체 검출 Frame Processor + 방향 안내·햅틱, 수평계

## 웹 버전

네이티브 카메라 대신 예시 사진 위에 같은 `GuideCanvas` 로 가이드를 그린다(`Platform.OS === 'web'`).
Skia 웹은 `canvaskit.wasm` 이 필요하고 git 에는 넣지 않는다 — 먼저 `npm run web:prepare` 로 `public/` 에 만든다.

### 로컬 개발

```sh
npm run web:prepare
EXPO_PUBLIC_API_URL=https://anglemate.api.adpilot.co.kr npx expo start --web --port 8081
```

### 어드민 미리보기

주소에 `?preview=1` 을 붙이면 미리보기 모드가 되어, 어드민(AngleMate-BE `/admin`) 이 보내는
postMessage(템플릿 선택·편집 중 초안)를 받는다. 검증에 실패한 초안은 무시하고 마지막 정상 초안을 유지한다.
어드민은 이 웹 주소(`WEB_APP_URL`, 기본 `https://anglemate.adpilot.co.kr`)를 휴대폰 틀 iframe 으로 띄운다.
메시지는 `EXPO_PUBLIC_API_URL` 의 origin 에서 온 것만 받는다(어드민 = API 서버). 그래서 BE 의 `npm run dev:local`(3100) 어드민으로
미리보기하려면 웹도 그 주소로 띄워야 한다 — 다르면 origin 불일치로 메시지를 무시해 미리보기가 템플릿을 따라오지 않는다:

```sh
EXPO_PUBLIC_API_URL=http://localhost:3100 npx expo start --web --port 8081
```

리스너를 붙이면(그래픽 엔진 로딩 뒤) 앱이 부모 창에 `{ type: 'anglemate-preview', ready: true }` 를 보내고, 어드민은 마지막 선택·초안을 다시 보낸다.

### 배포 (서버)

```sh
docker compose up -d --build          # 이미지 빌드(npm ci → web:prepare → expo export -p web) 후 127.0.0.1:8081 에 띄움
sudo cp deploy/nginx-anglemate-web.conf /etc/nginx/conf.d/
sudo nginx -t && sudo systemctl reload nginx   # anglemate.adpilot.co.kr → 127.0.0.1:8081
```

- `EXPO_PUBLIC_API_URL`(기본 `https://anglemate.api.adpilot.co.kr`)은 빌드 때 번들에 들어간다. 바꾸면 다시 빌드.
- `WEB_PORT`(기본 8081)·`WEB_BIND`(기본 127.0.0.1)는 환경변수나 `.env` 로 바꾼다. 포트를 바꾸면 호스트 nginx 설정의 포트도 맞춘다.
- 컨테이너 nginx: SPA 대체(index.html), `_expo/static` 1년 immutable 캐시, index.html 무캐시, `canvaskit.wasm` 은 `application/wasm`.
- 참고: 이 설정은 Docker 가 없는 환경에서 작성해 `docker compose build` 자체는 실행해 보지 못했다.
  Dockerfile 과 같은 명령(`npm ci` → `npm run web:prepare` → `npx expo export -p web`)을 깨끗한 클론에서 돌려 `web-dist/index.html`·`canvaskit.wasm` 생성만 확인했다.
