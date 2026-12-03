// The screenshot scenes behind ?shot=howto|play|late|end. Each one plays
// the real rules forward from a fresh game with a fixed seed, steered by a
// small autopilot: it types real guesses through the same methods a player
// uses, so every frame is what a short game really looks like and the same
// seed always gives the same frame.
//
//   howto — the how-to-play screen, untouched.
//   play  — round 1: one wrong guess (the answer's letters shuffled, so the
//           feedback shows hits, presents and misses), then a second guess
//           half typed, to show typing in progress.
//   late  — rounds 1–6 forged on the first guess (a six-round streak and a
//           big score), round 7 with one wrong guess and a half-typed retry.
//   end   — all eight rounds forged, on the end screen with every word,
//           the final score and the best score.
//
// The autopilot's clock advances a fixed step per round, so the speed
// bonus — and therefore the score — is the same on every run.

import { createRandom, shuffle } from './random.js';

/** The answer's letters shuffled into a wrong guess (never the answer itself). */
function scrambledGuess(answer, random) {
  const letters = shuffle(answer.split(''), random);
  let guess = letters.join('');
  if (guess === answer) {
    const swapped = letters.slice();
    const held = swapped[0];
    swapped[0] = swapped[1];
    swapped[1] = held;
    guess = swapped.join('');
  }
  return guess;
}

function typeWord(game, word) {
  for (const letter of word) game.typeLetter(letter);
}

/** Forge the current round on the first guess, then move on. */
function forgeRound(game, advanceClock) {
  advanceClock();
  typeWord(game, game.round().word);
  game.submitGuess();
  game.advance();
}

/**
 * Stage the named scene on a fresh game and return the phase to draw.
 * `advanceClock` moves the scene's fake clock forward one round's worth.
 */
export function stageShot(name, game, advanceClock) {
  const random = createRandom(0x5eed);
  if (name !== 'play' && name !== 'late' && name !== 'end') return { phase: game.state.phase };

  game.startGame();
  if (name === 'play') {
    advanceClock();
    typeWord(game, scrambledGuess(game.round().word, random));
    game.submitGuess();
    advanceClock();
    const answer = game.round().word;
    typeWord(game, answer.slice(0, Math.max(2, Math.floor(answer.length / 2))));
    return { phase: game.state.phase };
  }

  const forgeCount = name === 'late' ? 6 : 8;
  for (let round = 0; round < forgeCount; round += 1) forgeRound(game, advanceClock);
  if (name === 'late') {
    advanceClock();
    typeWord(game, scrambledGuess(game.round().word, random));
    game.submitGuess();
    advanceClock();
    const answer = game.round().word;
    typeWord(game, answer.slice(0, Math.max(2, Math.floor(answer.length / 2))));
  }
  return { phase: game.state.phase };
}
