import { Canvas, Circle, DashPathEffect, Line, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { View } from 'react-native';
import { layoutShapes, svgPath, type Primitive, type Weight } from '../core/layout';
import type { Shape } from '../core/types';
import { colors } from '../ui/theme';

type Props = {
  shapes: Shape[];
  width: number;
  height: number;
  /** 썸네일처럼 작게 그릴 때 선 두께·점선 간격 배율 */
  scale?: number;
  color?: string;
  /** 실시간 피드백: 이 index 의 템플릿 도형을 이 색으로 굵게 그린다 */
  highlight?: { index: number; color: string };
};

const STROKE: Record<Weight, number> = { grid: 1, normal: 1.75, strong: 2.5 };
const OPACITY: Record<Weight, number> = { grid: 0.45, normal: 0.95, strong: 1 };

/** 템플릿 도형을 프리뷰 위에 그린다. 저장되는 사진에는 들어가지 않는다(별도 레이어). */
export function GuideCanvas({ shapes, width, height, scale = 1, color = colors.guide, highlight }: Props) {
  const prims = useMemo(() => layoutShapes(shapes, { x: 0, y: 0, width, height }), [shapes, width, height]);

  const render = (p: Primitive, key: number) => {
    const litColor = highlight && p.src === highlight.index ? highlight.color : undefined;
    const lit = litColor !== undefined;
    const paint = {
      style: 'stroke' as const,
      strokeWidth: (lit ? 4 : STROKE[p.weight]) * scale,
      strokeCap: 'round' as const,
      strokeJoin: 'round' as const,
      color: litColor ?? color,
      opacity: lit ? 1 : OPACITY[p.weight],
    };
    const dash = p.dashed ? <DashPathEffect intervals={[8 * scale, 6 * scale]} /> : null;
    switch (p.kind) {
      case 'line':
        return (
          <Line key={key} p1={vec(p.a.x, p.a.y)} p2={vec(p.b.x, p.b.y)} {...paint}>
            {dash}
          </Line>
        );
      case 'circle':
        return (
          <Circle key={key} cx={p.c.x} cy={p.c.y} r={p.r} {...paint}>
            {dash}
          </Circle>
        );
      case 'rrect':
        return (
          <RoundedRect key={key} x={p.rect.x} y={p.rect.y} width={p.rect.width} height={p.rect.height} r={p.radius} {...paint}>
            {dash}
          </RoundedRect>
        );
      case 'poly':
        return (
          <Path key={key} path={svgPath(p.pts, p.closed)} {...paint}>
            {dash}
          </Path>
        );
    }
  };

  return (
    <View pointerEvents="none" style={{ width, height }}>
      <Canvas style={{ width, height }}>{prims.map(render)}</Canvas>
    </View>
  );
}
