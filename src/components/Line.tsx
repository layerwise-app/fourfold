import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Clothesline, type Hung, type Rope } from '~/cloth/hang';
import { backOf, canvasOf, frontOf, paintCells, paintCreases } from '~/cloth/paint';
import { type Day, dayNumber } from '~/game/calendar';
import { puzzleOf } from '~/game/puzzle';
import { creases, readFolds } from '~/game/rules';
import { strong } from '~/prints/ink';
import { useCalm, useSave } from '~/state/store';
import { Cells } from './Cells';

/** Space below the last row for cloths that swing, as in `.line canvas`. */
const ROOM = 24;

export type OnLine = { as: Hung['as']; folds?: string };

const drawn = new Map<string, { front: HTMLCanvasElement; back: HTMLCanvasElement }>();

/** The opened cloth with its creases, drawn once for each size. */
function artOf(day: Day, folds: string, contrast: boolean, cell: number) {
  const key = [day, folds, contrast, cell].join();
  let art = drawn.get(key);
  if (!art) {
    const { family, cloth } = puzzleOf(day);
    const colors = contrast ? strong(family) : family.colors;
    const lines = creases(cloth, readFolds(folds) ?? []);
    const paint = (back: boolean) => {
      const [canvas, g] = canvasOf(cloth.w * cell, cloth.h * cell);
      paintCells(g, family, colors, back ? backOf(cloth) : frontOf(cloth), 0, 0, cell);
      paintCreases(g, lines, cloth.w, cell);
      return canvas;
    };
    art = { front: paint(false), back: paint(true) };
    drawn.set(key, art);
  }
  return art;
}

/**
 * Hangs cloths on every element inside with `data-hang="2027-01-15"`. The
 * page lays them out as a normal grid; this draws ropes and cloths over it.
 */
export function Line({ cloths, className, children }: { cloths: Record<Day, OnLine>; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const line = useRef<Clothesline | null>(null);
  const [flat, setFlat] = useState(false);
  const calm = useCalm();
  const contrast = useSave()?.contrast ?? false;
  const latest = useRef({ cloths, contrast });
  latest.current = { cloths, contrast };
  const measure = useRef(() => {});

  useEffect(() => {
    try {
      line.current = new Clothesline(canvas.current!, calm);
    } catch {
      setFlat(true);
      return;
    }
    measure.current = () => {
      if (!box.current || !line.current) return;
      const outer = box.current.getBoundingClientRect();
      const rows = new Map<number, number>();
      const items: Hung[] = [];
      const ropes: Rope[] = [];
      const wide = document.documentElement.clientWidth;
      for (const node of box.current.querySelectorAll<HTMLElement>('[data-hang]')) {
        const r = node.getBoundingClientRect();
        if (!r.width) continue;
        const top = Math.round(r.top - outer.top);
        if (!rows.has(top)) {
          rows.set(top, ropes.length);
          // The rope runs on past the edges of the page.
          ropes.push({ left: -outer.left - 20, right: wide - outer.left + 20, y: top, sag: Math.min(12, r.width * 0.14) });
        }
        const day = node.dataset.hang!;
        const on = latest.current.cloths[day];
        if (!on) continue;
        const cell = Math.min(64, Math.max(14, Math.round((r.width * Math.min(2.5, devicePixelRatio)) / 6)));
        items.push({
          x: r.left - outer.left + r.width / 2,
          y: top,
          size: r.width,
          row: rows.get(top)!,
          as: on.as,
          phase: (dayNumber(day) * 1.7) % 6.28,
          ...(on.as !== 'pegs' && artOf(day, on.folds ?? '', latest.current.contrast, cell))
        });
      }
      const pad = Math.max(0, outer.left);
      canvas.current!.style.left = `${-pad}px`;
      canvas.current!.style.width = `${outer.width + pad * 2}px`;
      for (const item of items) item.x += pad;
      for (const rope of ropes) {
        rope.left += pad;
        rope.right += pad;
      }
      line.current.set(outer.width + pad * 2, outer.height + ROOM, items, ropes);
    };
    const watcher = new ResizeObserver(() => measure.current());
    watcher.observe(box.current!);
    return () => {
      watcher.disconnect();
      line.current?.destroy();
      line.current = null;
    };
  }, [calm]);

  useEffect(() => measure.current());

  return (
    <div ref={box} className={`line ${className ?? ''}${flat ? ' line-flat' : ''}`}>
      <canvas ref={canvas} aria-hidden />
      {children}
      {flat && <style>{'.line-flat canvas{display:none}'}</style>}
    </div>
  );
}

/** The cloth itself as a plain drawing, for browsers without WebGL. */
export function FlatCloth({ day }: { day: Day }) {
  const { family, cloth } = puzzleOf(day);
  return <Cells family={family} picture={frontOf(cloth)} className='flat-hung' />;
}
