import { Link, createFileRoute } from '@tanstack/react-router';
import { Cells } from '~/components/Cells';
import { Shell } from '~/components/Shell';
import { config } from '~/config';
import { weave } from '~/game/generator';
import { random } from '~/game/random';
import { foldAll, look, readFolds, spread } from '~/game/rules';
import { seo } from '~/utils/seo';

export const Route = createFileRoute('/how')({
  head: () =>
    seo({
      title: `How to play | ${config.name}`,
      description: 'Pull a side of the cloth over a grid line until the top matches the picture. The rules, keys, hints, and streak.',
      path: '/how'
    }),
  component: How
});

const family = config.families.find((f) => f.id === 'pears') ?? config.families[0];
const cloth = weave(family, random('how to play 3'), 4, 4);
const steps = [
  { folds: '', words: 'The open cloth. It is printed on the front and on the back.' },
  { folds: 'R3', words: 'The right side went over line 3. Its back shows now.' },
  { folds: 'R3T1', words: 'Then the top came down over line 1.' }
].map(({ folds, words }) => ({
  words,
  picture: look(cloth, folds ? foldAll(cloth, readFolds(folds)!) : spread(cloth))
}));

const { folds } = config;

function How() {
  return (
    <Shell>
      <main className='page how'>
        <h1 className='date'>How to play</h1>
        <p className='lead'>
          Fold the cloth until what you see on top matches the picture. The best answer uses the fewest folds.
        </p>
        <ol className='steps'>
          {steps.map(({ words, picture }) => (
            <li key={words}>
              <div className='step-art' style={{ width: `${picture.w * 25}%` }}>
                <Cells family={family} picture={picture} />
              </div>
              <p>{words}</p>
            </li>
          ))}
        </ol>

        <div className='how-parts'>
          <section>
            <h2>Folding</h2>
            <p>
              Take the cloth anywhere and pull. It bends along the nearest grid line, and all layers on that side move
              together. A side may reach past the edge of the part it covers. Let go early and it slides back.
            </p>
            <p>
              While you hold a fold, the cells that would match the picture stay clear and the others go pale.
            </p>
          </section>
          <section>
            <h2>Matching</h2>
            <p>
              The shape and every cell must match, wherever the cloth lies on the table. The picture is always the right
              way up: a cloth that would only match after a turn of 90 or 180 degrees doesn't count.
            </p>
            <p>A print can face the other way after a fold. A fish that swims left is not a fish that swims right.</p>
          </section>
          <section>
            <h2>The week</h2>
            <p>
              Monday takes {folds.monday} folds, Tuesday and Wednesday {folds.tuesday}, Thursday and Friday{' '}
              {folds.thursday}, and the weekend {folds.saturday}. Everyone in the world gets the same cloth, and a new one
              comes at midnight where you are.
            </p>
            <p>
              You can miss {config.freeDaysPerWeek} day from Monday to Sunday without breaking your streak.
            </p>
          </section>
          <section>
            <h2>Undo and hints</h2>
            <p>
              Take back as many folds as you like; they don't count. Finishing in more folds is still finished, and you can
              try again for the perfect one.
            </p>
            <p>
              Each day has {config.hints} hints. The first marks the line of the next best fold, and the second makes that
              fold.
            </p>
          </section>
          <section>
            <h2>Keys</h2>
            <dl>
              <div>
                <dt>Arrow keys</dt>
                <dd>choose a side and move its line</dd>
              </div>
              <div>
                <dt>Enter</dt>
                <dd>makes the fold</dd>
              </div>
              <div>
                <dt>U</dt>
                <dd>takes a fold back</dd>
              </div>
              <div>
                <dt>Esc</dt>
                <dd>puts the side down again</dd>
              </div>
            </dl>
          </section>
          <section>
            <h2>What is kept</h2>
            <p>
              Your days stay in this browser. When you solve a cloth, only the day, your folds, and a random number for that
              day are sent, to count how everyone did.
            </p>
          </section>
        </div>
        <div className='buttons'>
          <Link to='/' search={{ lesson: true }} className='button'>
            Play the 3 tiny cloths
          </Link>
          <Link to='/' className='button'>
            Today's cloth
          </Link>
        </div>
      </main>
    </Shell>
  );
}
