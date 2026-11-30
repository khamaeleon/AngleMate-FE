import type { ImageSourcePropType } from 'react-native';
import type { Template } from '../core/types';
import { BUNDLED_EXAMPLES } from './bundledExamples';

/**
 * 템플릿의 예시 이미지 목록.
 * 앱에 번들된 기본 예시(assets/examples/<id>.jpg)를 먼저, 서버에서 받은 URL 예시를 뒤에 붙인다.
 */
export function exampleSources(template: Template): ImageSourcePropType[] {
  const bundled = BUNDLED_EXAMPLES[template.id];
  return [...(bundled !== undefined ? [bundled] : []), ...template.examples.map((uri) => ({ uri }))];
}
