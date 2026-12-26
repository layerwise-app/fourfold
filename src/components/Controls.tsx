import { config } from '~/config';
import { foldCount } from '~/game/share';

export function Controls({
  count,
  best,
  hintsLeft,
  note,
  onUndo,
  onReset,
  onHint
}: {
  count: number;
  best: number;
  hintsLeft: number;
  note: string;
  onUndo(): void;
  onReset(): void;
  onHint(): void;
}) {
  return (
    <div className='controls'>
      <p className='count'>
        <b>{foldCount(count)}</b>
        <span>The fewest is {best}</span>
      </p>
      <div className='buttons'>
        <button type='button' className='button' disabled={!count} onClick={onUndo}>
          Undo
        </button>
        <button type='button' className='button' disabled={!count} onClick={onReset}>
          Start over
        </button>
        {config.parts.hints && (
          <button type='button' className='button' disabled={hintsLeft <= 0} onClick={onHint}>
            {hintsLeft > 0 ? `Hint (${hintsLeft} left)` : 'No hints left'}
          </button>
        )}
      </div>
      <p className='note' aria-hidden>
        {note}
      </p>
    </div>
  );
}
