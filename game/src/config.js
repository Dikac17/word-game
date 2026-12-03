// Every tuning number and colour of Portmanteau Factory in one place.
// The stage is a fixed 1280x720 area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const STAGE = { width: 1280, height: 720 };

/** Rounds in one full game, and guesses allowed on each round. */
export const ROUNDS_PER_GAME = 8;
export const GUESSES_PER_ROUND = 3;

/** Points for forging the word on the 1st, 2nd and 3rd guess. */
export const GUESS_POINTS = [300, 200, 100];

/** Speed bonus: starts here, loses this much per second spent on the round. */
export const SPEED_BONUS_START = 60;
export const SPEED_BONUS_PER_SECOND = 2;

/** Each round in the current streak adds this much to the multiplier. */
export const STREAK_STEP = 0.1;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'portmanteau-factory.best';

export const PALETTE = {
  backdrop: '#171310',
  panel: '#221d18',
  panelEdge: '#3a3128',
  ink: '#f6efe3',
  muted: '#b3a48f',
  faint: '#7d7263',
  amber: '#ffb000',
  amberDeep: '#e07f00',
  green: '#2fbf71',
  greenInk: '#0d2b1a',
  yellow: '#f0b429',
  yellowInk: '#33270a',
  grey: '#575046',
  greyInk: '#cfc6b8',
  tileEmpty: '#2c2721',
  tileEdge: '#4a4238',
  danger: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
