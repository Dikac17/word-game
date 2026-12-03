// Per-letter feedback for one guess against the answer, in the style
// players know from letter games, with duplicate letters handled fairly:
// a letter is only ever marked as many times as the answer holds it.
//
// Marks: 'hit' (right letter, right place), 'present' (in the word, wrong
// place), 'miss' (not in the word, or already spent by an earlier mark).

export const MARK_HIT = 'hit';
export const MARK_PRESENT = 'present';
export const MARK_MISS = 'miss';

/**
 * Score `guess` against `answer` (both uppercase, same length) and return
 * one mark per letter. Greens are claimed first, then ambers from the
 * letters that are left, so a doubled letter in the guess cannot earn
 * two ambers from a single letter in the answer.
 */
export function scoreGuess(guess, answer) {
  const marks = new Array(guess.length).fill(MARK_MISS);
  const remaining = new Map();
  for (let index = 0; index < answer.length; index += 1) {
    const letter = answer[index];
    remaining.set(letter, (remaining.get(letter) ?? 0) + 1);
  }
  for (let index = 0; index < guess.length; index += 1) {
    if (guess[index] === answer[index]) {
      marks[index] = MARK_HIT;
      remaining.set(guess[index], remaining.get(guess[index]) - 1);
    }
  }
  for (let index = 0; index < guess.length; index += 1) {
    if (marks[index] === MARK_HIT) continue;
    const letter = guess[index];
    if ((remaining.get(letter) ?? 0) > 0) {
      marks[index] = MARK_PRESENT;
      remaining.set(letter, remaining.get(letter) - 1);
    }
  }
  return marks;
}

/** How many letters of a scored guess landed exactly right. */
export function countHits(marks) {
  let hits = 0;
  for (const mark of marks) if (mark === MARK_HIT) hits += 1;
  return hits;
}

/**
 * The best mark each letter of the alphabet has earned across many guesses,
 * for colouring the on-screen keyboard. A hit outranks a present, which
 * outranks a miss; a letter never typed has no mark.
 */
export function keyboardMarks(scoredGuesses) {
  const rank = { [MARK_MISS]: 1, [MARK_PRESENT]: 2, [MARK_HIT]: 3 };
  const best = new Map();
  for (const { guess, marks } of scoredGuesses) {
    for (let index = 0; index < guess.length; index += 1) {
      const letter = guess[index];
      const mark = marks[index];
      if ((rank[mark] ?? 0) > (rank[best.get(letter)] ?? 0)) best.set(letter, mark);
    }
  }
  return best;
}
