import { useMemo } from 'react';
import { View } from 'react-native';
import { layoutShapes, svgPath, type Primitive } from '../core/layout';
import type { Shape } from '../core/types';
import { colors } from '../ui/theme';
import { DASH, OPACITY, STROKE } from './guideStyle';

type Props = { shapes: Shape[]; width: number; height: number; scale?: number; color?: string };

/**
 * 웹 전용: GuideCanvas 와 같은 도형을 DOM <svg> 로 그린다.
 * 썸네일마다 Skia <Canvas> 를 쓰면 WebGL 컨텍스트가 하나씩 생겨 브라우저 한도(약 16개)를 넘기고,
 * 가장 오래된 컨텍스트(메인 가이드)가 끊긴다. 좌표는 같은 layoutShapes 결과를 쓴다.
 * 네이티브에는 <svg> 호스트 컴포넌트가 없으므로 웹에서만 렌더해야 한다 (GuideThumb 참고).
 */
export function GuideSvg({ shapes, width, height, scale = 1, color = colors.guide }: Props) {
  const prims = useMemo(() => layoutShapes(shapes, { x: 0, y: 0, width, height }), [shapes, width, height]);

  const render = (p: Primitive, key: number) => {
    const paint = {
      fill: 'none',
      stroke: color,
      strokeWidth: STROKE[p.weight] * scale,
      strokeOpacity: OPACITY[p.weight],
      strokeLinecap: 'round' as const,
      strokeLinejoin: 'round' as const,
      strokeDasharray: p.dashed ? `${DASH[0] * scale} ${DASH[1] * scale}` : undefined,
    };
    switch (p.kind) {
      case 'line':
        return <line key={key} x1={p.a.x} y1={p.a.y} x2={p.b.x} y2={p.b.y} {...paint} />;
      case 'circle':
        return <circle key={key} cx={p.c.x} cy={p.c.y} r={p.r} {...paint} />;
      case 'rrect':
        return (
          <rect key={key} x={p.rect.x} y={p.rect.y} width={p.rect.width} height={p.rect.height} rx={p.radius} ry={p.radius} {...paint} />
        );
      case 'poly':
        return <path key={key} d={svgPath(p.pts, p.closed)} {...paint} />;
    }
  };

  return (
    <View pointerEvents="none" style={{ width, height }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block' }}>
        {prims.map(render)}
      </svg>
    </View>
  );
}
