import type { Mark } from '~/game/share';
import { luminance } from '~/prints/ink';
import type { PrintFamily } from '~/prints/types';

type Colors = PrintFamily['colors'];

/** Flat pieces and lines of the drawing, in a square of 100. */
export function markShapes(mark: Mark, colors: Colors) {
  // The lightest and darkest colors fill, the 2 others draw the lines.
  const order = [...colors].sort((a, b) => luminance(b) - luminance(a));
  const cuts = (lines: Mark['across']) => [0, ...lines.map((l) => l.at * 100), 100];
  const [xs, ys] = [cuts(mark.across), cuts(mark.down)];
  const pieces = ys.slice(1).flatMap((bottom, j) =>
    xs.slice(1).map((right, i) => ({
      x: xs[i],
      y: ys[j],
      w: right - xs[i],
      h: bottom - ys[j],
      // Every crease turns the cloth over, so neighbors always differ.
      color: (i + j) % 2 ? order[3] : order[0]
    }))
  );
  const line = (depth: number) => order[1 + (depth % 2)];
  const lines = [
    ...mark.across.map((l) => ({ x: l.at * 100 - 1.1, y: 0, w: 2.2, h: 100, color: line(l.depth) })),
    ...mark.down.map((l) => ({ x: 0, y: l.at * 100 - 1.1, w: 100, h: 2.2, color: line(l.depth + 1) }))
  ];
  return [...pieces, ...lines];
}

export function CreaseDrawing({ mark, colors, className, label }: { mark: Mark; colors: Colors; className?: string; label: string }) {
  return (
    <svg viewBox='0 0 100 100' className={className} role='img' aria-label={label}>
      {markShapes(mark, colors).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} fill={r.color} shapeRendering='crispEdges' />
      ))}
    </svg>
  );
}
