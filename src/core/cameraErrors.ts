// 카메라가 켜지는 중·멈추는 중에 들어온 설정(배율 등)이 취소될 때 나는 오류.
// 시작된 뒤 다시 적용되므로 사용자에게 보여줄 필요가 없다.
const TRANSIENT = [/OperationCanceledException/i, /camera is not active/i, /camera is closed/i];

export function isTransientCameraError(e: unknown): boolean {
  const text = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return TRANSIENT.some((re) => re.test(text));
}
