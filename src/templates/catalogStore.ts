import { Platform } from 'react-native';

/** 기기 안에 문자열(JSON) 하나를 읽고 쓰는 곳. 형식은 쓰는 쪽이 정하고 여기서는 문자열만 다룬다. */
export type CatalogStore = { read(): Promise<string | null>; write(text: string): Promise<void> };

// 웹: localStorage (사생활 보호 모드 등에서 막혀 있으면 저장 없이 동작)
function webStore(key: string): CatalogStore {
  return {
    async read() {
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    async write(text) {
      globalThis.localStorage?.setItem(key, text);
    },
  };
}

// iOS·Android: 앱 문서 폴더의 파일. 웹 번들에서 실행되지 않게 require 로 불러온다.
function fileStore(fileName: string): CatalogStore {
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  const file = () => new File(Paths.document, fileName);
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

export function textStore(fileName: string, webKey: string): CatalogStore {
  return Platform.OS === 'web' ? webStore(webKey) : fileStore(fileName);
}

let store: CatalogStore | null = null;

/** 템플릿 카탈로그 캐시 (기존과 같은 위치) */
export function catalogStore(): CatalogStore {
  store ??= textStore('template-catalog.json', 'anglemate-template-catalog');
  return store;
}
