// 홈의 "오늘의 구도": 날짜(기기 시간대)마다 목록에서 하나를 돌아가며 고른다. 같은 날에는 늘 같은 것.

const DAY_MS = 24 * 60 * 60 * 1000;

export function dailyPick<T>(items: readonly T[], date: Date): T | undefined {
  if (items.length === 0) return undefined;
  const day = Math.floor((date.getTime() - date.getTimezoneOffset() * 60 * 1000) / DAY_MS);
  return items[((day % items.length) + items.length) % items.length];
}
