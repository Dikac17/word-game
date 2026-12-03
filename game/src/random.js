// A small seeded generator (sfc32): the same seed shuffles the same words
// and scrambles the same guesses, which is what makes the screenshot scenes
// repeatable. The state is four 32-bit words; the stream is the usual
// sfc32 recurrence, written out step by step so it reads plainly.

export function createRandom(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  let b = (a ^ 0x85ebca6b) >>> 0;
  let c = (b ^ 0xc2b2ae35) >>> 0;
  let d = (c ^ 0x27d4eb2f) >>> 0;
  // Warm the state up so the first draws do not mirror the seed.
  for (let warm = 0; warm < 12; warm += 1) {
    const t = (a + b + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) >>> 0;
  }
  return function random() {
    const t = (a + b + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) >>> 0;
    return t / 4294967296;
  };
}

/** A Fisher-Yates shuffle that draws from `random` and returns a new array. */
export function shuffle(list, random) {
  const out = list.slice();
  for (let index = out.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = out[index];
    out[index] = out[other];
    out[other] = held;
  }
  return out;
}
