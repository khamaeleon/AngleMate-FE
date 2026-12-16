import { Platform } from 'react-native';
import { parsePreviewFlag } from '../core/preview';

/**
 * 어드민 미리보기 모드 (웹에서 `?preview=1` 로 열렸을 때만).
 * 주소는 앱 시작 때 한 번만 읽는다.
 */
export const isPreview: boolean =
  Platform.OS === 'web' && typeof window !== 'undefined' && parsePreviewFlag(window.location.search);
