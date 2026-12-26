import { printsOf } from '~/game/generator';
import type { Picture } from '~/game/rules';
import { misprint } from '~/prints/ink';
import type { PrintFamily } from '~/prints/types';

/** Printed cells as an SVG: the picture to match, and small drawings. */
export function Cells({
  family,
  colors = family.colors,
  picture: { w, h, cells },
  className,
  label
}: {
  family: PrintFamily;
  colors?: PrintFamily['colors'];
  picture: Picture;
  className?: string;
  label?: string;
}) {
  const prints = printsOf(family);
  const shift = misprint(family);
  return (
    <svg
      viewBox={`0 0 ${w * 100} ${h * 100}`}
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {/* Each ground runs under the next one, so no hairline shows between cells at small sizes. */}
      {cells.map((code, i) => (
        <rect
          key={i}
          x={(i % w) * 100}
          y={Math.floor(i / w) * 100}
          width='108'
          height='108'
          fill={colors[prints[code >> 2].ground]}
        />
      ))}
      {cells.map((code, i) => {
        const print = prints[code >> 2];
        const turn = `translate(${code & 1 ? 100 : 0} ${code & 2 ? 100 : 0}) scale(${code & 1 ? -1 : 1} ${code & 2 ? -1 : 1})`;
        return (
          <svg key={i} x={(i % w) * 100} y={Math.floor(i / w) * 100} width='101' height='101' viewBox='0 0 101 101' overflow='hidden'>
            <g transform={turn}>
              {print.shapes.map((shape, k) => (
                <path
                  key={k}
                  d={shape.d}
                  fill={colors[shape.ink]}
                  transform={`translate(${shift[shape.ink].map((v) => v.toFixed(2)).join(' ')})`}
                />
              ))}
            </g>
          </svg>
        );
      })}
    </svg>
  );
}
