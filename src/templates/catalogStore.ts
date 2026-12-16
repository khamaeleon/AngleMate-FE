import { Platform } from 'react-native';

/** 템플릿 카탈로그 캐시(JSON 문자열)를 읽고 쓰는 곳. 형식은 useCatalog 가 정하고 여기서는 문자열만 다룬다. */
export type CatalogStore = { read(): Promise<string | null>; write(text: string): Promise<void> };

const WEB_KEY = 'anglemate-template-catalog';
const FILE_NAME = 'template-catalog.json';

// 웹: localStorage (사생활 보호 모드 등에서 막혀 있으면 캐시 없이 동작)
const webStore: CatalogStore = {
  async read() {
    try {
      return globalThis.localStorage?.getItem(WEB_KEY) ?? null;
    } catch {
      return null;
    }
  },
  async write(text) {
    globalThis.localStorage?.setItem(WEB_KEY, text);
  },
};

// iOS·Android: 앱 문서 폴더의 파일 (기존과 같은 위치). 웹 번들에서 실행되지 않게 require 로 불러온다.
function fileStore(): CatalogStore {
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  const file = () => new File(Paths.document, FILE_NAME);
  return {
    async read() {
      const f = file();
      return f.exists ? f.text() : null;
    },
    async write(text) {
      const f = file();
      if (!f.exists) f.create();
      await f.write(text);
    },
  };
}

let store: CatalogStore | null = null;

export function catalogStore(): CatalogStore {
  store ??= Platform.OS === 'web' ? webStore : fileStore();
  return store;
}
