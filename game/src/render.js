// Drawing only: the game's state and the current screen in, pixels out.
// The stage is a fixed 1280x720 area scaled to the window; every screen
// is a DOM section, and this file rebuilds only the parts that changed:
// the HUD numbers, the clue panel, the guess tiles, the keyboard colours,
// the banner and the forged list. No game rule lives here.

import { GUESSES_PER_ROUND, ROUNDS_PER_GAME, STAGE } from './config.js';
import { keyboardMarks, MARK_HIT, MARK_MISS, MARK_PRESENT } from './feedback.js';
import { PHASE_END, PHASE_FORGED, PHASE_HOWTO, PHASE_PLAY, PHASE_REVEAL } from './state.js';

const KEY_ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];

/** The how-to example: the guess SMUG against the answer SMOG. */
const EXAMPLE_GUESS = 'SMUG';
const EXAMPLE_MARKS = [MARK_HIT, MARK_HIT, MARK_MISS, MARK_HIT];

/**
 * @param afterAction — what runs after any button the renderer wires
 * (start, next round, play again, the on-screen keys): the caller settles
 * the best score, then paints. Buttons must not paint on their own: a
 * game finished with the mouse would end without the best score ever
 * being settled, and PLAY AGAIN would then lose it. Defaults to painting
 * only, for a caller with no score to settle.
 */
export function createRenderer(game, input, bestStore, afterAction) {
  const afterButton = afterAction ?? render;
  const stage = document.getElementById('stage');
  const status = document.getElementById('status');
  // One element per screen; the play screen serves play, forged and reveal.
  const screenPhases = [
    { el: document.getElementById('screen-howto'), phases: [PHASE_HOWTO] },
    { el: document.getElementById('screen-play'), phases: [PHASE_PLAY, PHASE_FORGED, PHASE_REVEAL] },
    { el: document.getElementById('screen-end'), phases: [PHASE_END] },
  ];
  const hudRound = document.getElementById('hud-round');
  const hudScore = document.getElementById('hud-score');
  const hudStreak = document.getElementById('hud-streak');
  const hudBest = document.getElementById('hud-best');
  const clueA = document.getElementById('clue-a');
  const clueB = document.getElementById('clue-b');
  const clueSlots = document.getElementById('clue-slots');
  const clueHint = document.getElementById('clue-hint');
  const guessGrid = document.getElementById('guess-grid');
  const message = document.getElementById('message');
  const banner = document.getElementById('banner');
  const keyboard = document.getElementById('keyboard');
  const keyButtons = new Map();

  function fitStage() {
    const scale = Math.min(window.innerWidth / STAGE.width, window.innerHeight / STAGE.height);
    stage.style.transform = `scale(${scale})`;
  }

  function tile(letter, mark, extra) {
    const el = document.createElement('span');
    el.className = 'tile' + (mark ? ` ${mark}` : '') + (extra ? ` ${extra}` : '');
    el.textContent = letter;
    return el;
  }

  function buildExampleTiles() {
    const holder = document.getElementById('example-tiles');
    holder.replaceChildren();
    for (let index = 0; index < EXAMPLE_GUESS.length; index += 1) {
      holder.appendChild(tile(EXAMPLE_GUESS[index], EXAMPLE_MARKS[index]));
    }
  }

  function buildKeyboard() {
    keyboard.replaceChildren();
    for (const row of KEY_ROWS) {
      const rowEl = document.createElement('div');
      rowEl.className = 'key-row';
      if (row === 'ZXCVBNM') {
        const enter = document.createElement('button');
        enter.className = 'key wide';
        enter.textContent = 'ENTER';
        enter.addEventListener('click', () => {
          input.handleKey('Enter');
          afterButton();
        });
        rowEl.appendChild(enter);
      }
      for (const letter of row) {
        const key = document.createElement('button');
        key.className = 'key';
        key.textContent = letter;
        key.addEventListener('click', () => {
          input.handleKey(letter);
          afterButton();
        });
        keyButtons.set(letter, key);
        rowEl.appendChild(key);
      }
      if (row === 'ZXCVBNM') {
        const back = document.createElement('button');
        back.className = 'key wide';
        back.textContent = 'DEL';
        back.setAttribute('aria-label', 'Erase letter');
        back.addEventListener('click', () => {
          input.handleKey('Backspace');
          afterButton();
        });
        rowEl.appendChild(back);
      }
      keyboard.appendChild(rowEl);
    }
  }

  function drawGuessGrid() {
    const state = game.state;
    const entry = game.round();
    const length = entry.word.length;
    guessGrid.replaceChildren();
    for (let rowIndex = 0; rowIndex < GUESSES_PER_ROUND; rowIndex += 1) {
      const rowEl = document.createElement('div');
      rowEl.className = 'guess-row';
      if (rowIndex < state.guesses.length) {
        const scored = state.guesses[rowIndex];
        for (let index = 0; index < length; index += 1) {
          rowEl.appendChild(tile(scored.guess[index], scored.marks[index]));
        }
      } else if (rowIndex === state.guesses.length && state.phase === PHASE_PLAY) {
        for (let index = 0; index < length; index += 1) {
          const letter = state.typed[index] ?? '';
          rowEl.appendChild(tile(letter, null, letter ? 'filled' : index === state.typed.length ? 'current' : ''));
        }
      } else {
        for (let index = 0; index < length; index += 1) rowEl.appendChild(tile('', null));
      }
      guessGrid.appendChild(rowEl);
    }
  }

  function drawKeyboardMarks() {
    const marks = keyboardMarks(game.state.guesses);
    for (const [letter, button] of keyButtons) {
      button.classList.remove(MARK_HIT, MARK_PRESENT, MARK_MISS);
      const mark = marks.get(letter);
      if (mark) button.classList.add(mark);
    }
  }

  function drawBanner() {
    const state = game.state;
    banner.replaceChildren();
    if (state.phase === PHASE_FORGED) {
      const big = document.createElement('div');
      big.className = 'big';
      big.textContent = `FORGED! ${game.round().word} — +${state.roundPoints} points`;
      banner.appendChild(big);
      const next = document.createElement('button');
      next.className = 'btn ghost';
      next.textContent = state.roundIndex + 1 >= ROUNDS_PER_GAME ? 'SEE RESULTS' : 'NEXT ROUND';
      next.addEventListener('click', () => {
        game.advance();
        afterButton();
      });
      banner.appendChild(next);
    } else if (state.phase === PHASE_REVEAL) {
      const big = document.createElement('div');
      big.className = 'big bad';
      big.textContent = `The word was ${game.round().word}`;
      banner.appendChild(big);
      const next = document.createElement('button');
      next.className = 'btn ghost';
      next.textContent = state.roundIndex + 1 >= ROUNDS_PER_GAME ? 'SEE RESULTS' : 'NEXT ROUND';
      next.addEventListener('click', () => {
        game.advance();
        afterButton();
      });
      banner.appendChild(next);
    }
  }

  function drawEndScreen() {
    const state = game.state;
    const forgedCount = state.forgedWords.filter((entry) => !entry.missed).length;
    document.getElementById('end-title').textContent =
      forgedCount === ROUNDS_PER_GAME ? 'MASTER FORGER — ALL 8 FORGED' : 'FACTORY COMPLETE';
    document.getElementById('end-score').textContent = state.score.toLocaleString('en-US');
    document.getElementById('end-best').textContent = `Best score: ${bestStore.read().toLocaleString('en-US')} · Best streak: ×${state.bestStreak}`;
    const badge = document.getElementById('end-new-best');
    badge.replaceChildren();
    if (state.newBest) {
      const el = document.createElement('span');
      el.className = 'new-best';
      el.textContent = 'NEW BEST SCORE';
      badge.appendChild(el);
    }
    const list = document.getElementById('forged-list');
    list.replaceChildren();
    for (const entry of state.forgedWords) {
      const item = document.createElement('div');
      item.className = 'forged' + (entry.missed ? ' missed' : '');
      const words = document.createElement('span');
      words.textContent = `${entry.a} + ${entry.b} = ${entry.word}`;
      const points = document.createElement('span');
      points.className = 'pts';
      points.textContent = entry.missed ? 'MISSED' : `+${entry.points}`;
      item.appendChild(words);
      item.appendChild(points);
      list.appendChild(item);
    }
  }

  function announce(text) {
    status.textContent = text;
  }

  /** Paint one frame: the HUD, then the screen the game is on. */
  function render() {
    const state = game.state;
    hudRound.textContent =
      state.phase === PHASE_HOWTO ? `– / ${ROUNDS_PER_GAME}` : `${Math.min(state.roundIndex + 1, ROUNDS_PER_GAME)} / ${ROUNDS_PER_GAME}`;
    hudScore.textContent = state.score.toLocaleString('en-US');
    hudStreak.textContent = `×${state.streak}`;
    hudBest.textContent = Math.max(bestStore.read(), state.score).toLocaleString('en-US');
    for (const { el, phases } of screenPhases) {
      el.classList.toggle('active', phases.includes(state.phase));
    }
    if (state.phase === PHASE_END) {
      drawEndScreen();
      announce(`Game over. Final score ${state.score}.`);
      return;
    }
    if (state.phase === PHASE_HOWTO) {
      message.textContent = '';
      announce('Portmanteau Factory. Press Space or click Start Forging.');
      return;
    }
    const entry = game.round();
    clueA.textContent = entry.a;
    clueB.textContent = entry.b;
    clueSlots.textContent = state.phase === PHASE_REVEAL ? entry.word : '?'.repeat(entry.word.length);
    clueHint.textContent = entry.hint;
    drawGuessGrid();
    drawKeyboardMarks();
    message.textContent = state.message;
    message.className = state.messageTone;
    drawBanner();
    if (state.phase === PHASE_FORGED || state.phase === PHASE_REVEAL) announce(state.message);
  }

  document.getElementById('btn-start').addEventListener('click', () => {
    game.startGame();
    afterButton();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    game.startGame();
    afterButton();
  });
  window.addEventListener('resize', fitStage);

  buildExampleTiles();
  buildKeyboard();
  fitStage();
  return { render, announce };
}
