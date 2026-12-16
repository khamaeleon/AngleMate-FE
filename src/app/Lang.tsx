import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LANG, parseLang, pick, pickLines, tr, type Lang, type StringKey } from '../core/i18n';
import { textStore } from '../templates/catalogStore';

const langStore = textStore('lang.json', 'anglemate-lang');

type LangValue = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: StringKey, vars?: Record<string, string | number>) => string;
  pick: (v: { ko: string; en?: string }) => string;
  pickLines: (v: { ko: string[]; en?: string[] }) => string[];
};

function valueFor(lang: Lang, setLang: (l: Lang) => void): LangValue {
  return {
    lang,
    setLang,
    t: (key, vars) => tr(lang, key, vars),
    pick: (v) => pick(lang, v),
    pickLines: (v) => pickLines(lang, v),
  };
}

// Provider 밖(테스트 등)에서는 기본 언어로 동작
const Ctx = createContext<LangValue>(valueFor(DEFAULT_LANG, () => {}));

/** 앱 언어. 마이 > 설정에서 바꾸고 기기에 저장한다 (기본 한국어) */
export function LangProvider({ children, initial }: { children: ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial ?? DEFAULT_LANG);

  useEffect(() => {
    if (initial) return; // 미리보기 등에서 정해 준 언어는 저장값으로 덮지 않는다
    langStore.read().then((text) => setLangState(parseLang(text?.trim())), () => {});
  }, [initial]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    langStore.write(l).catch(() => {});
  }, []);

  const value = useMemo(() => valueFor(lang, setLang), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangValue {
  return useContext(Ctx);
}
