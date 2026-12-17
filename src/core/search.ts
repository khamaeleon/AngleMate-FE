// 홈의 구도 찾기: 이름(한·영)이 맞는 것을 먼저, 팁에만 들어 있는 것을 뒤에. 대소문자·띄어쓰기는 무시한다.

type Searchable = { name: { ko: string; en?: string }; tip: { ko: string; en?: string } };

const norm = (s: string | undefined) => (s ?? '').toLowerCase().replace(/\s+/g, '');

export function searchTemplates<T extends Searchable>(items: readonly T[], query: string): T[] {
  const q = norm(query);
  if (!q) return [];
  const has = (v: { ko: string; en?: string }) => norm(v.ko).includes(q) || norm(v.en).includes(q);
  const byName = items.filter((t) => has(t.name));
  const byTip = items.filter((t) => !has(t.name) && has(t.tip));
  return [...byName, ...byTip];
}
