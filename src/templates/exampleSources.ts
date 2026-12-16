import type { ImageSourcePropType } from 'react-native';
import type { Template } from '../core/types';
import { BUNDLED_EXAMPLE_THUMBS, BUNDLED_EXAMPLES } from './bundledExamples';

/**
 * 템플릿의 예시 이미지 목록.
 * 앱에 번들된 기본 예시(assets/examples/<id>.jpg)를 먼저, 서버에서 받은 URL 예시를 뒤에 붙인다.
 */
export function exampleSources(template: Template): ImageSourcePropType[] {
  const bundled = BUNDLED_EXAMPLES[template.id];
  return [...(bundled !== undefined ? [bundled] : []), ...template.examples.map((uri) => ({ uri }))];
}

/** 구도 선택 카드용 썸네일. 번들 썸네일이 없으면 첫 번째 예시를 쓴다 */
export function exampleThumb(template: Template): ImageSourcePropType | undefined {
  return BUNDLED_EXAMPLE_THUMBS[template.id] ?? exampleSources(template)[0];
}
