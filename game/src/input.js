// Keyboard and pointer input. One `handleKey` function serves both the
// physical keyboard and the on-screen keyboard, so a letter typed and a
// letter tapped take exactly the same path through the rules. Buttons
// (start, next round, play again) are plain DOM buttons wired by the
// renderer; this file only owns keys.
//
// Keys: A–Z type a letter, Backspace erases, Enter submits a guess or
// moves on, Space starts the game. A key pressed between two frames is
// never lost: every press is handled the moment it arrives.

import { PHASE_END, PHASE_FORGED, PHASE_HOWTO, PHASE_PLAY, PHASE_REVEAL } from './state.js';

export function createInput(game) {
  /** Feed one key (a single letter, 'Backspace', 'Enter' or 'Space') to the game. */
  function handleKey(key) {
    const phase = game.state.phase;
    if (key === 'Space') {
      if (phase === PHASE_HOWTO) return game.startGame();
      if (phase === PHASE_END) return game.startGame();
      return { type: 'ignored' };
    }
    if (key === 'Enter') {
      if (phase === PHASE_HOWTO || phase === PHASE_END) return game.startGame();
      if (phase === PHASE_FORGED || phase === PHASE_REVEAL) return game.advance();
      if (phase === PHASE_PLAY) return game.submitGuess();
      return { type: 'ignored' };
    }
    if (key === 'Backspace') return game.eraseLetter();
    if (/^[A-Z]$/.test(key)) return game.typeLetter(key);
    return { type: 'ignored' };
  }

  /** Attach the physical keyboard; `onHandled` runs after every key the game takes. */
  function attach(onHandled) {
    function onKeyDown(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.code === 'Space' ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key;
      if (key === 'Space' || key === 'Enter' || key === 'Backspace' || /^[A-Z]$/.test(key)) {
        event.preventDefault();
        handleKey(key);
        if (onHandled) onHandled();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }

  return { handleKey, attach };
}
