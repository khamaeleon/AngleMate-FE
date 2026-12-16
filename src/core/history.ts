// 구도 사용 기록 (촬영할 때마다 기록). 홈의 "최근에 쓴 구도", 마이의 "자주 쓴 구도"가 쓴다. 기기 안에만 저장한다.

export type History = { recent: string[]; counts: Record<string, number> };

const MAX_RECENT = 10;

export function emptyHistory(): History {
  return { recent: [], counts: {} };
}

export function recordUse(h: History, id: string): History {
  return {
    recent: [id, ...h.recent.filter((x) => x !== id)].slice(0, MAX_RECENT),
    counts: { ...h.counts, [id]: (h.counts[id] ?? 0) + 1 },
  };
}

/** 많이 쓴 순. 횟수가 같으면 최근에 쓴 것이 앞 */
export function topIds(h: History, n: number): string[] {
  const rank = (id: string) => {
    const i = h.recent.indexOf(id);
    return i === -1 ? Infinity : i;
  };
  return Object.keys(h.counts)
    .sort((a, b) => h.counts[b] - h.counts[a] || rank(a) - rank(b))
    .slice(0, n);
}

export function parseHistory(text: string | null): History {
  if (text === null) return emptyHistory();
  try {
    const v = JSON.parse(text) as Partial<History>;
    const okRecent = Array.isArray(v.recent) && v.recent.every((x) => typeof x === 'string');
    const okCounts =
      typeof v.counts === 'object' && v.counts !== null && Object.values(v.counts).every((x) => typeof x === 'number');
    return okRecent && okCounts ? { recent: v.recent!, counts: v.counts! } : emptyHistory();
  } catch {
    return emptyHistory();
  }
}

/** 기록된 id 를 현재 템플릿으로 바꾼다. 서버에서 사라진 템플릿은 건너뛴다 */
export function resolveTemplates<T extends { id: string }>(ids: string[], templates: T[]): T[] {
  return ids.flatMap((id) => templates.filter((t) => t.id === id).slice(0, 1));
}
