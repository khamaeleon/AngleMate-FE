import { Platform } from 'react-native';
import type { Shape } from '../core/types';
import { GuideCanvas } from './GuideCanvas';
import { GuideSvg } from './GuideSvg';

type Props = { shapes: Shape[]; width: number; height: number; scale?: number };

/**
 * 템플릿 썸네일용 가이드. 네이티브는 기존 그대로 Skia(GuideCanvas),
 * 웹은 WebGL 컨텍스트를 만들지 않는 SVG(GuideSvg)로 그린다.
 */
export function GuideThumb(props: Props) {
  return Platform.OS === 'web' ? <GuideSvg {...props} /> : <GuideCanvas {...props} />;
}
