import type { ImageSourcePropType } from 'react-native';

// 템플릿 id → 앱에 번들된 예시 사진 (ChatGPT로 생성, 3:4 세로)
export const BUNDLED_EXAMPLES: Record<string, ImageSourcePropType> = {
  thirds: require('../../assets/examples/thirds.jpg'),
  two_thirds: require('../../assets/examples/two_thirds.jpg'),
  center: require('../../assets/examples/center.jpg'),
  one_point: require('../../assets/examples/one_point.jpg'),
  two_point: require('../../assets/examples/two_point.jpg'),
  triangle: require('../../assets/examples/triangle.jpg'),
  top_tri: require('../../assets/examples/top_tri.jpg'),
  top_food: require('../../assets/examples/top_food.jpg'),
  l_line: require('../../assets/examples/l_line.jpg'),
  rectangle: require('../../assets/examples/rectangle.jpg'),
  t_line: require('../../assets/examples/t_line.jpg'),
  portrait_full: require('../../assets/examples/portrait_full.jpg'),
  half_body: require('../../assets/examples/half_body.jpg'),
  frame: require('../../assets/examples/frame.jpg'),
  leading_line: require('../../assets/examples/leading_line.jpg'),
};
