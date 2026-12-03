// The game's rules and state, with no drawing and no browser in it: the
// eight rounds, the typed guess, the scored guesses, the score, the streak
// and the forged words. Every method returns a small event object saying
// what happened, so the caller can react (announce it, animate it) without
// the state knowing about screens. Nothing here touches the DOM.
//
// A game: eight rounds. Each round shows two clue words and a hint; the
// player forges their portmanteau in at most three guesses. Forging it
// earns points by how few guesses it took, plus a speed bonus, times a
// streak multiplier; failing a round breaks the streak and reveals the
// word. The clock is injected so screenshot scenes can run on fixed time.

import {
  GUESSES_PER_ROUND,
  GUESS_POINTS,
  ROUNDS_PER_GAME,
  SPEED_BONUS_PER_SECOND,
  SPEED_BONUS_START,
  STREAK_STEP,
} from './config.js';
import { countHits, scoreGuess } from './feedback.js';
import { shuffle } from './random.js';

export const PHASE_HOWTO = 'howto';
export const PHASE_PLAY = 'play';
export const PHASE_FORGED = 'forged';
export const PHASE_REVEAL = 'reveal';
export const PHASE_END = 'end';

/** Pick this game's eight rounds: a seeded shuffle, shortest first. */
export function pickRounds(wordList, random) {
  return shuffle(wordList, random)
    .slice(0, ROUNDS_PER_GAME)
    .sort((left, right) => left.word.length - right.word.length);
}

export function createFactoryGame(wordList, random, clock) {
  const now = clock ?? (() => performance.now());
  const rounds = pickRounds(wordList, random);
  const state = {
    phase: PHASE_HOWTO,
    rounds,
    roundIndex: 0,
    typed: '',
    guesses: [],
    score: 0,
    streak: 0,
    bestStreak: 0,
    roundPoints: 0,
    roundStartedAt: 0,
    forgedWords: [],
    message: '',
    messageTone: 'info',
    newBest: false,
  };

  function round() {
    return rounds[state.roundIndex];
  }

  function beginRound() {
    state.typed = '';
    state.guesses = [];
    state.roundPoints = 0;
    state.roundStartedAt = now();
    state.phase = PHASE_PLAY;
    state.message = `Forge ${round().a} + ${round().b}.`;
    state.messageTone = 'info';
  }

  function startGame() {
    state.roundIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.forgedWords = [];
    state.newBest = false;
    beginRound();
    return { type: 'started' };
  }

  function typeLetter(letter) {
    if (state.phase !== PHASE_PLAY) return { type: 'ignored' };
    const answer = round().word;
    if (state.typed.length >= answer.length) return { type: 'ignored' };
    state.typed += letter;
    return { type: 'typed', typed: state.typed };
  }

  function eraseLetter() {
    if (state.phase !== PHASE_PLAY) return { type: 'ignored' };
    state.typed = state.typed.slice(0, -1);
    return { type: 'erased', typed: state.typed };
  }

  function speedBonus() {
    const seconds = Math.max(0, (now() - state.roundStartedAt) / 1000);
    return Math.max(0, Math.round(SPEED_BONUS_START - SPEED_BONUS_PER_SECOND * seconds));
  }

  function submitGuess() {
    if (state.phase !== PHASE_PLAY) return { type: 'ignored' };
    const answer = round().word;
    if (state.typed.length !== answer.length) {
      state.message = `The forged word has ${answer.length} letters — type ${answer.length - state.typed.length} more.`;
      state.messageTone = 'warn';
      return { type: 'too-short' };
    }
    const guess = state.typed;
    const marks = scoreGuess(guess, answer);
    state.guesses.push({ guess, marks });
    state.typed = '';
    const hits = countHits(marks);

    if (guess === answer) {
      const base = GUESS_POINTS[state.guesses.length - 1] + speedBonus();
      const multiplier = 1 + STREAK_STEP * state.streak;
      const points = Math.round(base * multiplier);
      state.roundPoints = points;
      state.score += points;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);
      state.forgedWords.push({ ...round(), points, guessesUsed: state.guesses.length });
      state.phase = PHASE_FORGED;
      state.message = `Forged! ${answer} — +${points} points.`;
      state.messageTone = 'good';
      return { type: 'forged', points, answer };
    }

    if (state.guesses.length >= GUESSES_PER_ROUND) {
      state.streak = 0;
      state.forgedWords.push({ ...round(), points: 0, guessesUsed: GUESSES_PER_ROUND, missed: true });
      state.phase = PHASE_REVEAL;
      state.message = `Out of guesses — the word was ${answer}.`;
      state.messageTone = 'bad';
      return { type: 'failed', answer };
    }

    state.message =
      hits === 0
        ? 'No letters in place yet — try a new blend.'
        : `${hits} of ${answer.length} letters in place. ${GUESSES_PER_ROUND - state.guesses.length} ${state.guesses.length === GUESSES_PER_ROUND - 1 ? 'guess' : 'guesses'} left.`;
    state.messageTone = hits === 0 ? 'warn' : 'info';
    return { type: 'wrong', hits, guessesLeft: GUESSES_PER_ROUND - state.guesses.length };
  }

  /** Move on from a forged or revealed round: next round, or the end screen. */
  function advance() {
    if (state.phase !== PHASE_FORGED && state.phase !== PHASE_REVEAL) return { type: 'ignored' };
    if (state.roundIndex + 1 >= rounds.length) {
      state.phase = PHASE_END;
      return { type: 'ended', score: state.score };
    }
    state.roundIndex += 1;
    beginRound();
    return { type: 'round', roundIndex: state.roundIndex };
  }

  return {
    state,
    round,
    startGame,
    typeLetter,
    eraseLetter,
    submitGuess,
    advance,
  };
}
