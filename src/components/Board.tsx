import {
  type CSSProperties,
  type ReactNode,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { Stage } from '~/cloth/stage';
import type { Puzzle } from '~/game/generator';
import {
  type Fold,
  type Side,
  compare,
  fold,
  foldAll,
  look,
  samePicture
} from '~/game/rules';
import { foldCount } from '~/game/share';
import { foldWords, matchWords, rowsOf, shapeOf } from '~/game/words';
import { darkest, strong } from '~/prints/ink';
import { play, wake } from '~/state/sound';
import { useCalm, useSave } from '~/state/store';
import { Cells } from './Cells';

export type BoardHandle = {
  undo(): void;
  reset(): void;
  make(f: Fold): void;
  showLine(f: Fold | null): void;
  /** Takes back folds until this many are left. */
  backTo(count: number): Promise<void>;
  say(text: string): void;
};

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * 1 puzzle on the table: the cloth, its picture, and everything needed to
 * play it by hand, by key, or by ear. Pages put their own words around it.
 */
export function Board({
  puzzle,
  folds,
  onFolds,
  onSolved,
  landing,
  aside,
  controls,
  nudge,
  small = false,
  handle
}: {
  puzzle: Puzzle;
  folds: Fold[];
  onFolds(folds: Fold[]): void;
  /** The cloth has been unfolded and, if there is a landing, hung up. */
  onSolved(folds: Fold[]): void;
  /** Finds the place on the page where the finished cloth goes. */
  landing?(): HTMLElement | null;
  aside: ReactNode;
  controls?: ReactNode;
  /** Shows this fold a little when nothing happens. */
  nudge?: Fold;
  small?: boolean;
  handle?: Ref<BoardHandle>;
}) {
  const calm = useCalm();
  const contrast = useSave()?.contrast ?? false;
  const colors = contrast ? strong(puzzle.family) : puzzle.family.colors;
  const canvas = useRef<HTMLCanvasElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const spot = useRef<HTMLDivElement>(null);
  const stage = useRef<Stage | null>(null);
  const [flat, setFlat] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [said, setSaid] = useState('');
  const chosen = useRef<{ across: boolean; at: number } | null>(null);
  const events = useRef({ onFolds, onSolved, landing });
  events.current = { onFolds, onSolved, landing };

  const { cloth, goal, family } = puzzle;
  const state = useMemo(() => foldAll(cloth, folds), [cloth, folds]);
  const top = useMemo(() => look(cloth, state), [cloth, state]);

  const say = useCallback((text: string) => {
    // A changed text is read again even if the words are the same.
    setSaid((old) => (old === text ? `${text}\u00a0` : text));
  }, []);

  const describe = useCallback(
    (list: Fold[], why: 'fold' | 'undo' | 'reset') => {
      const now = look(cloth, foldAll(cloth, list));
      const last = list.at(-1);
      const what =
        why === 'fold' && last
          ? `Folded ${foldWords(last)}.`
          : why === 'undo'
            ? 'Took back 1 fold.'
            : 'The cloth is open again.';
      say(`${what} ${foldCount(list.length)}. The cloth is ${shapeOf(now)}. ${matchWords(compare(now, goal), goal)}.`);
    },
    [cloth, goal, say]
  );

  const finish = useCallback(async () => {
    const s = stage.current;
    if (!s) return;
    const done = s.folds;
    setLeaving(true);
    say('Solved. The cloth matches the picture.');
    await s.unfold();
    const target = events.current.landing?.();
    if (target && canvas.current && stage.current === s) {
      const from = canvas.current.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      await s.carry(
        to.left - from.left + to.width / 2,
        to.top - from.top + to.width / 2,
        to.width / cloth.w
      );
      play('peg');
    }
    if (stage.current === s) events.current.onSolved(done);
  }, [cloth, say]);

  // The stage lives as long as the board and outlives a cloth, so it always
  // calls the latest version of these.
  const describeRef = useRef(describe);
  describeRef.current = describe;
  const finishRef = useRef(finish);
  finishRef.current = finish;
  const measureRef = useRef(() => {});

  useIsoLayoutEffect(() => {
    const node = canvas.current!;
    let made: Stage;
    try {
      made = new Stage(node, {
        onChange: (list, why) => {
          describeRef.current(list, why);
          events.current.onFolds(list);
        },
        onRest: () => {
          const s = stage.current;
          if (s?.enabled && s.solved) void finishRef.current();
        },
        onSound: play
      });
    } catch {
      setFlat(true);
      return;
    }
    stage.current = made;
    const measure = () => {
      if (!area.current || !spot.current || !made.enabled) return;
      const a = node.getBoundingClientRect();
      const b = spot.current.getBoundingClientRect();
      const cell = b.width / Math.max(cloth.w, small ? 4 : 0);
      made.resize(a.width, a.height, b.left - a.left + b.width / 2, b.top - a.top + b.height / 2, cell);
    };
    measureRef.current = measure;
    const watcher = new ResizeObserver(measure);
    watcher.observe(area.current!);
    watcher.observe(spot.current!);
    return () => {
      watcher.disconnect();
      made.destroy();
      stage.current = null;
    };
  }, []);
  const firstFolds = useRef(folds);
  firstFolds.current = folds;
  useIsoLayoutEffect(() => {
    const s = stage.current;
    if (!s) return;
    setLeaving(false);
    s.enabled = true;
    measureRef.current();
    s.lay(cloth, goal, { family, colors }, firstFolds.current);
    chosen.current = null;
    // Colors change on their own below.
  }, [cloth]);
  useEffect(() => stage.current?.dye(colors), [colors.join()]);
  useEffect(() => {
    if (stage.current) stage.current.calm = calm;
  }, [calm]);

  // Without WebGL the cloth is a flat drawing, and solving ends at once.
  const act = useCallback(
    (list: Fold[], why: 'fold' | 'undo' | 'reset') => {
      describe(list, why);
      events.current.onFolds(list);
      if (samePicture(look(cloth, foldAll(cloth, list)), goal)) events.current.onSolved(list);
    },
    [cloth, goal, describe]
  );

  const actions: BoardHandle = {
    undo: () => (stage.current ? stage.current.undo() : folds.length && act(folds.slice(0, -1), 'undo')),
    reset: () => (stage.current ? stage.current.reset() : folds.length && act([], 'reset')),
    make: (f) => (stage.current ? stage.current.make(f) : act([...folds, f], 'fold')),
    showLine: (f) => stage.current?.showLine(f),
    backTo: async (count) => {
      const s = stage.current;
      if (!s) return act(folds.slice(0, count), 'undo');
      while (s.folds.length > count) {
        s.undo('undo', 0.6);
        await new Promise((done) => setTimeout(done, calm ? 0 : 260));
      }
      s.finish();
    },
    say
  };
  useImperativeHandle(handle, () => actions);

  useEffect(() => {
    if (!nudge || folds.length || leaving) return;
    const show = () => stage.current?.nudge(nudge);
    const first = setTimeout(show, 900);
    const again = setInterval(show, 4200);
    return () => {
      clearTimeout(first);
      clearInterval(again);
    };
  }, [nudge, folds.length, leaving]);

  // ---- Keys ---------------------------------------------------------------

  /** Places run from the right side's nearest line to the left side's. */
  const foldAt = (across: boolean, at: number): Fold => {
    const size = across ? state.w : state.h;
    const right: Side = across ? 'R' : 'B';
    const left: Side = across ? 'L' : 'T';
    return at < 0 ? { side: right, line: size + at } : { side: left, line: at };
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (leaving || event.metaKey || event.ctrlKey || event.altKey) return;
    const { key } = event;
    const across = key === 'ArrowLeft' || key === 'ArrowRight';
    if (across || key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      wake();
      const size = across ? state.w : state.h;
      if (size < 2) return say(across ? 'There is no line across.' : 'There is no line down.');
      const step = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1;
      let at = chosen.current?.across === across ? chosen.current.at + step : step;
      if (at === 0) at = step;
      at = Math.max(1 - size, Math.min(size - 1, at));
      chosen.current = { across, at };
      const move = foldAt(across, at);
      stage.current?.peek(move);
      const next = look(cloth, fold(state, move));
      say(`Fold ${foldWords(move)}. ${matchWords(compare(next, goal), goal)} after it.`);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      wake();
      if (!chosen.current) return say('Choose a line with the arrow keys first.');
      const { across: way, at } = chosen.current;
      chosen.current = null;
      actions.make(foldAt(way, at));
    } else if (key === 'Escape') {
      chosen.current = null;
      stage.current?.peek(null);
      say('No line chosen.');
    } else if (key === 'u' || key === 'U') {
      chosen.current = null;
      actions.undo();
    }
  };

  // ---- Fingers ------------------------------------------------------------

  const point = (event: React.PointerEvent | PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top] as const;
  };
  const finger = useRef<number | null>(null);
  const swipe = useRef<[number, number] | null>(null);

  return (
    <div
      ref={area}
      className={`board${small ? ' board-small' : ''}${leaving ? ' board-leaving' : ''}`}
      style={{ '--day': contrast ? '#000000' : darkest(family) } as CSSProperties}
    >
      <div className='board-words'>{aside}</div>
      <div
        ref={spot}
        className='cloth-spot'
        role='application'
        aria-label='Cloth on the table. Arrow keys choose a line and a side, Enter folds, U takes a fold back.'
        aria-describedby='cloth-now'
        tabIndex={0}
        onKeyDown={onKeyDown}
        onBlur={() => {
          if (!chosen.current) return;
          chosen.current = null;
          stage.current?.peek(null);
        }}
        onPointerDown={(event) => {
          if (event.button || finger.current !== null) return;
          wake();
          swipe.current = [event.clientX, event.clientY];
          chosen.current = null;
          if (stage.current && !stage.current.press(...point(event))) return;
          finger.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (event.pointerId !== finger.current) {
            if (stage.current && event.pointerType === 'mouse' && spot.current)
              spot.current.dataset.over = String(stage.current.touches(...point(event)));
            return;
          }
          stage.current?.drag(...point(event));
        }}
        onPointerUp={(event) => {
          if (event.pointerId !== finger.current) return;
          finger.current = null;
          if (stage.current) return stage.current.release();
          const [x, y] = swipe.current!;
          flatSwipe(event.clientX - x, event.clientY - y, event.currentTarget.getBoundingClientRect(), x, y);
        }}
        onPointerCancel={() => {
          finger.current = null;
          stage.current?.cancel();
        }}
      >
        {flat && <Cells family={family} colors={colors} picture={top} className='flat-cloth' />}
      </div>
      <p className='keys' aria-hidden>
        Arrow keys choose, Enter folds, U undoes
      </p>
      <canvas ref={canvas} className='cloth-canvas' aria-hidden />
      <div className='board-picture'>
        <figure
          className='picture'
          style={{ '--w': goal.w, '--h': goal.h } as CSSProperties}
        >
          <Cells
            family={family}
            colors={colors}
            picture={goal}
            label={`The picture to match, ${shapeOf(goal)}`}
          />
        </figure>
        {controls}
      </div>
      <div className='read-aloud'>
        <h2>The picture, {shapeOf(goal)}</h2>
        <Rows rows={rowsOf(goal, family)} />
        <div id='cloth-now'>
          <h2>The top of the cloth, {shapeOf(top)}</h2>
          <Rows rows={rowsOf(top, family)} />
        </div>
      </div>
      <p className='read-aloud' role='status' aria-live='polite'>
        {said}
      </p>
    </div>
  );

  /** Folding by swipe on the flat drawing, for browsers without WebGL. */
  function flatSwipe(dx: number, dy: number, box: DOMRect, x: number, y: number) {
    const across = Math.abs(dx) > Math.abs(dy);
    const size = across ? state.w : state.h;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20 || size < 2) return;
    const start = across ? (x - box.left) / box.width : (y - box.top) / box.height;
    const travel = across ? dx / box.width : dy / box.height;
    const line = Math.max(1, Math.min(size - 1, Math.round((start + travel / 2) * size)));
    act([...folds, { side: across ? (dx < 0 ? 'R' : 'L') : dy < 0 ? 'B' : 'T', line }], 'fold');
  }
}

function Rows({ rows }: { rows: string[] }) {
  return (
    <ol>
      {rows.map((row, i) => (
        <li key={i}>
          Row {i + 1}: {row}
        </li>
      ))}
    </ol>
  );
}
