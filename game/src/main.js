// Boot and the one loop: there is no animation loop — the game is a DOM
// page, so every key press or tap re-renders the screen it is on. The
// game moves between four screens: how-to-play, play, and the end screen,
// with a forged/revealed banner between rounds.
//
// ?seed=N fixes the word order. ?shot=howto|play|late|end (with &seed=N)
// stages that scene instead of running the game, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY } from './config.js';
import { WORDS } from './words.js';
import { createRandom } from './random.js';
import { createFactoryGame, PHASE_END } from './state.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

// In shot mode the clock is fixed: each round costs exactly six seconds,
// so the speed bonus — and the score on the screenshots — never drifts.
let shotMillis = 0;
const shotClock = () => shotMillis;
const advanceShotClock = () => {
  shotMillis += 6000;
};

const random = createRandom(seed);
const game = createFactoryGame(WORDS, random, shot ? shotClock : undefined);
const input = createInput(game);

const bestStore = {
  read() {
    try {
      return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  },
  save(value) {
    try {
      window.localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // Storage can be off (private windows): the best score then lasts this visit only.
    }
  },
};

let endSettled = false;

/** After any action: settle the best score once the game ends, then paint. */
function afterAction() {
  if (game.state.phase === PHASE_END && !endSettled) {
    endSettled = true;
    if (game.state.score > bestStore.read()) {
      game.state.newBest = true;
      bestStore.save(game.state.score);
    }
  } else if (game.state.phase !== PHASE_END) {
    endSettled = false;
  }
  renderer.render();
}

// The renderer hands every button it wires (start, next round, play
// again, the on-screen keys) to afterAction, so a game finished with the
// mouse settles its best score exactly like one finished on the keyboard.
const renderer = createRenderer(game, input, bestStore, afterAction);

// For a headless play test: the game itself, reachable as window.__game.
window.__game = game;

function runShot(name) {
  stageShot(name, game, advanceShotClock);
  if (game.state.phase === PHASE_END) afterAction();
  else renderer.render();
  let painted = 0;
  function paint() {
    renderer.render();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  input.attach(afterAction);
  renderer.render();
  renderer.announce('Portmanteau Factory. Press Space or click Start Forging.');
}

if (shot) runShot(shot);
else runGame();
