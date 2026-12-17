// 앱 화면 문구(한국어·영어). 템플릿·카테고리 이름처럼 서버에서 오는 값은 pick() 으로 고른다.

export type Lang = 'ko' | 'en';
export const LANGS: Lang[] = ['ko', 'en'];
export const LANG_LABEL: Record<Lang, string> = { ko: '한국어', en: 'English' };
export const DEFAULT_LANG: Lang = 'ko';

export function parseLang(v: unknown): Lang {
  return v === 'en' || v === 'ko' ? v : DEFAULT_LANG;
}

const ko = {
  'tab.home': '홈',
  'tab.camera': '카메라',
  'tab.my': '마이',
  'home.subtitle': '구도를 고르면 카메라에 가이드가 깔려요',
  'home.recent': '최근에 쓴 구도',
  'home.greeting': '오늘은 어떤 사진을\n찍어볼까요?',
  'home.today': '오늘의 구도',
  'home.search': '구도 찾기',
  'home.searchPlaceholder': '구도 이름으로 찾기 (예: 삼각형)',
  'home.searchCancel': '취소',
  'home.searchCount': '구도 {n}개',
  'home.searchEmpty': "'{q}'에 맞는 구도가 없어요",
  'category.all': '전체',
  'card.a11y': '{name} 구도로 찍기',
  'carousel.a11y': '{name} 구도',
  'info.zoom': '추천 배율 {zoom}',
  'info.aspect': '비율 {aspect}',
  'info.angle': '카메라 {angle}',
  'info.howTo': '이렇게 찍어 보세요',
  'info.shoot': '이 구도로 찍기',
  'example.label': '예시',
  'viewer.close': '닫기',
  'viewer.empty': '아직 찍은 사진이 없어요',
  'camera.toastZoom': '{name} 구도의 추천 배율({zoom}{aspect})을 적용했어요',
  'camera.toastAspect': ' · 비율 {aspect}',
  'camera.saved': '앨범에 저장했어요',
  'camera.saveDeniedTitle': '사진 저장 권한이 필요해요',
  'camera.saveDeniedBody': '설정에서 AngleMate의 사진 접근을 허용해 주세요.',
  'camera.captureFailed': '촬영에 실패했어요. 다시 시도해 주세요',
  'camera.permTitle': '카메라 권한이 필요해요',
  'camera.permBody': '구도 가이드를 카메라 화면 위에 보여주려면 카메라 접근을 허용해 주세요.',
  'camera.permButton': '권한 허용하기',
  'camera.noDevice': '카메라를 찾을 수 없어요',
  'camera.a11yAspect': '비율 변경',
  'camera.a11yInfo': '구도 설명',
  'camera.a11yPhotos': '찍은 사진 보기',
  'camera.a11yShutter': '촬영',
  'camera.a11yFlip': '카메라 전환',
  'camera.a11yBack': '홈으로',
  'web.draft': '초안',
  'my.title': '마이',
  'my.photos': '내가 찍은 사진',
  'my.photosEmpty': 'AngleMate로 찍은 사진이 여기에 모여요.',
  'my.photoA11y': '사진 {n} 보기',
  'my.favorites': '자주 쓴 구도',
  'my.favoritesEmpty': '사진을 찍으면 많이 쓴 구도가 여기에 보여요.',
  'my.useCount': '{n}회',
  'my.settings': '설정',
  'my.language': '언어',
  'my.opacity': '예시 사진 기본 투명도',
  'my.version': '앱 버전',
  'angle.low': '낮게 · 올려찍기',
  'angle.eye': '눈높이',
  'angle.high': '높이 · 내려찍기',
  'angle.top': '수직 탑뷰',
};

export type StringKey = keyof typeof ko;

const en: Record<StringKey, string> = {
  'tab.home': 'Home',
  'tab.camera': 'Camera',
  'tab.my': 'My',
  'home.subtitle': 'Pick a composition and the guide appears on your camera',
  'home.recent': 'Recently used',
  'home.greeting': 'What will you\nshoot today?',
  'home.today': "Today's pick",
  'home.search': 'Find a composition',
  'home.searchPlaceholder': 'Search by name (e.g. Triangle)',
  'home.searchCancel': 'Cancel',
  'home.searchCount': '{n} compositions',
  'home.searchEmpty': "No compositions match '{q}'",
  'category.all': 'All',
  'card.a11y': 'Shoot with {name}',
  'carousel.a11y': '{name} composition',
  'info.zoom': 'Zoom {zoom}',
  'info.aspect': 'Ratio {aspect}',
  'info.angle': 'Camera: {angle}',
  'info.howTo': 'How to shoot',
  'info.shoot': 'Shoot with this',
  'example.label': 'Example',
  'viewer.close': 'Close',
  'viewer.empty': 'No photos yet',
  'camera.toastZoom': 'Applied the recommended zoom for {name} ({zoom}{aspect})',
  'camera.toastAspect': ' · ratio {aspect}',
  'camera.saved': 'Saved to your album',
  'camera.saveDeniedTitle': 'Photo access needed',
  'camera.saveDeniedBody': 'Allow AngleMate to access your photos in Settings.',
  'camera.captureFailed': "Couldn't take the photo. Please try again",
  'camera.permTitle': 'Camera access needed',
  'camera.permBody': 'Allow camera access to show composition guides over the camera view.',
  'camera.permButton': 'Allow access',
  'camera.noDevice': 'No camera found',
  'camera.a11yAspect': 'Change ratio',
  'camera.a11yInfo': 'About this composition',
  'camera.a11yPhotos': 'View photos',
  'camera.a11yShutter': 'Take photo',
  'camera.a11yFlip': 'Switch camera',
  'camera.a11yBack': 'Back to home',
  'web.draft': 'Draft',
  'my.title': 'My',
  'my.photos': 'My photos',
  'my.photosEmpty': 'Photos taken with AngleMate show up here.',
  'my.photoA11y': 'View photo {n}',
  'my.favorites': 'Most used',
  'my.favoritesEmpty': 'Your most used compositions show up here once you take photos.',
  'my.useCount': '{n}×',
  'my.settings': 'Settings',
  'my.language': 'Language',
  'my.opacity': 'Default example photo opacity',
  'my.version': 'App version',
  'angle.low': 'Low angle',
  'angle.eye': 'Eye level',
  'angle.high': 'High angle',
  'angle.top': 'Top-down',
};

const STRINGS: Record<Lang, Record<StringKey, string>> = { ko, en };

/** 화면 문구. {name} 같은 자리에 vars 값을 넣는다 */
export function tr(lang: Lang, key: StringKey, vars?: Record<string, string | number>): string {
  const s = STRINGS[lang][key] ?? STRINGS.ko[key];
  return vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s;
}

/** 서버 값 {ko, en?} 에서 언어에 맞는 것. 영어가 비어 있으면 한국어 */
export function pick(lang: Lang, v: { ko: string; en?: string }): string {
  return lang === 'en' && v.en && v.en.trim() ? v.en : v.ko;
}

/** 줄 목록 {ko: [], en?: []} 에서 언어에 맞는 것. 영어가 없으면 한국어 */
export function pickLines(lang: Lang, v: { ko: string[]; en?: string[] }): string[] {
  return lang === 'en' && v.en && v.en.length > 0 ? v.en : v.ko;
}
