import { config } from '~/config';
import { random } from './random';
import { type Puzzle, weave } from './generator';
import { type Fold, foldAll, look, readFolds } from './rules';

/** 3 tiny cloths. Together with "Skip" the words are 11, below the 12 allowed. */
const steps = [
  { family: 'lemons', seed: 'lesson 1', size: 3, folds: 'R2', words: 'Pull an edge over.' },
  { family: 'fish', seed: 'lesson 2', size: 3, folds: 'T1', words: 'Match the picture.' },
  { family: 'tulips', seed: 'lesson 3', size: 4, folds: 'L1B3', words: 'Now 2 folds.' }
];

export type LessonStep = { puzzle: Puzzle; first: Fold; words: string };

export const lesson: LessonStep[] = steps.map(({ family: id, seed, size, folds, words }) => {
  const family = config.families.find((f) => f.id === id) ?? config.families[0];
  const cloth = weave(family, random(seed), size, size);
  const answer = readFolds(folds)!;
  return {
    puzzle: { family, cloth, goal: look(cloth, foldAll(cloth, answer)), best: answer.length },
    first: answer[0],
    words
  };
});
