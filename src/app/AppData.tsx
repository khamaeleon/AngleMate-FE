import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { emptyHistory, parseHistory, recordUse as addUse, type History } from '../core/history';
import type { CategoryInfo, Template } from '../core/types';
import { listAlbumPhotos } from '../photos/album';
import { textStore } from '../templates/catalogStore';
import { useCatalog } from '../templates/useCatalog';

export type Tab = 'home' | 'camera' | 'my';
export type Settings = { exampleOpacity: number };

const DEFAULT_SETTINGS: Settings = { exampleOpacity: 0.35 };
export const OPACITY_CHOICES = [0.25, 0.35, 0.5, 0.75];

const historyStore = textStore('history.json', 'anglemate-history');
const settingsStore = textStore('settings.json', 'anglemate-settings');

function parseSettings(text: string | null): Settings {
  try {
    const v = text ? (JSON.parse(text) as Partial<Settings>) : {};
    return typeof v.exampleOpacity === 'number' ? { exampleOpacity: v.exampleOpacity } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type AppData = {
  templates: Template[];
  categories: CategoryInfo[];
  /** 카메라에서 쓸 구도 (홈에서 고르면 바뀐다) */
  selected: Template;
  select: (id: string) => void;
  history: History;
  recordUse: (id: string) => void;
  settings: Settings;
  setExampleOpacity: (o: number) => void;
  /** 'AngleMate' 앨범 사진 주소, 최신순 */
  photos: string[];
  refreshPhotos: () => void;
  tab: Tab;
  setTab: (t: Tab) => void;
};

const Ctx = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { templates, categories } = useCatalog();
  const [selectedId, setSelectedId] = useState(templates[0].id);
  const [history, setHistory] = useState<History>(emptyHistory);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [photos, setPhotos] = useState<string[]>([]);
  const [tab, setTab] = useState<Tab>('camera');

  useEffect(() => {
    historyStore.read().then(parseHistory, () => emptyHistory()).then(setHistory);
    settingsStore.read().then(parseSettings, () => DEFAULT_SETTINGS).then(setSettings);
  }, []);

  const refreshPhotos = useCallback(() => {
    listAlbumPhotos().then(setPhotos);
  }, []);
  useEffect(refreshPhotos, [refreshPhotos]);

  const recordUse = useCallback((id: string) => {
    setHistory((h) => {
      const next = addUse(h, id);
      historyStore.write(JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const setExampleOpacity = useCallback((o: number) => {
    const next = { exampleOpacity: o };
    setSettings(next);
    settingsStore.write(JSON.stringify(next)).catch(() => {});
  }, []);

  // 목록이 바뀌어(캐시·서버) 선택한 구도가 없어졌으면 첫 번째로
  const selected = templates.find((t) => t.id === selectedId) ?? templates[0];

  const value = useMemo<AppData>(
    () => ({
      templates,
      categories,
      selected,
      select: setSelectedId,
      history,
      recordUse,
      settings,
      setExampleOpacity,
      photos,
      refreshPhotos,
      tab,
      setTab,
    }),
    [templates, categories, selected, history, recordUse, settings, setExampleOpacity, photos, refreshPhotos, tab],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppData must be used inside AppDataProvider');
  return v;
}
