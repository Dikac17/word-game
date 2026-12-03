// The word list: thirty-nine portmanteaus, each forged from two everyday
// words. Every entry is a real word in common use, with a short hint that
// describes what the forged word means — never the answer itself. No
// brand names, no characters, no borrowed game words: all of these are
// ordinary English blends, written out here by hand.
//
// A game takes the first eight of a seeded shuffle, then orders them
// shortest first, so a game ramps from quick forges to long ones.

export const WORDS = [
  { a: 'SMOKE', b: 'FOG', word: 'SMOG', hint: 'hazy air hanging over a city' },
  { a: 'WEB', b: 'LOG', word: 'BLOG', hint: 'a journal kept online' },
  { a: 'VIDEO', b: 'LOG', word: 'VLOG', hint: 'a diary filmed, not written' },
  { a: 'SPOON', b: 'FORK', word: 'SPORK', hint: 'one utensil doing two jobs' },
  { a: 'MOTOR', b: 'HOTEL', word: 'MOTEL', hint: 'a roadside room for drivers' },
  { a: 'PICTURE', b: 'ELEMENT', word: 'PIXEL', hint: 'the tiniest dot of a screen' },
  { a: 'MODULATOR', b: 'DEMODULATOR', word: 'MODEM', hint: 'the box that talks to the internet' },
  { a: 'LION', b: 'TIGER', word: 'LIGER', hint: 'a big cat with two parents' },
  { a: 'BREAKFAST', b: 'LUNCH', word: 'BRUNCH', hint: 'a late-morning meal' },
  { a: 'ROMANCE', b: 'COMEDY', word: 'ROMCOM', hint: 'a love story that makes you laugh' },
  { a: 'BIOGRAPHY', b: 'PICTURE', word: 'BIOPIC', hint: 'a film about a real life' },
  { a: 'HUNGRY', b: 'ANGRY', word: 'HANGRY', hint: 'mad because you need food' },
  { a: 'SITUATION', b: 'COMEDY', word: 'SITCOM', hint: 'a funny show about everyday life' },
  { a: 'FRIEND', b: 'ENEMY', word: 'FRENEMY', hint: 'a friend you cannot quite trust' },
  { a: 'CHUCKLE', b: 'SNORT', word: 'CHORTLE', hint: 'a laugh that snorts' },
  { a: 'DRAMA', b: 'COMEDY', word: 'DRAMEDY', hint: 'a story that is sad and funny at once' },
  { a: 'QUASI', b: 'STELLAR', word: 'QUASAR', hint: 'a bright heart of a far-off galaxy' },
  { a: 'PHONE', b: 'TABLET', word: 'PHABLET', hint: 'too big for a pocket, too small for a desk' },
  { a: 'CHILL', b: 'RELAX', word: 'CHILLAX', hint: 'to calm down, twice over' },
  { a: 'WEB', b: 'SEMINAR', word: 'WEBINAR', hint: 'a class held on the internet' },
  { a: 'MOCK', b: 'COCKTAIL', word: 'MOCKTAIL', hint: 'a cocktail with no alcohol in it' },
  { a: 'TELEVISION', b: 'MARATHON', word: 'TELETHON', hint: 'a very long charity broadcast' },
  { a: 'GLAMOUR', b: 'CAMPING', word: 'GLAMPING', hint: 'camping, but with a real bed' },
  { a: 'BRO', b: 'ROMANCE', word: 'BROMANCE', hint: 'a close friendship between two men' },
  { a: 'EMOTION', b: 'ICON', word: 'EMOTICON', hint: 'a face made of punctuation' },
  { a: 'HELICOPTER', b: 'PORT', word: 'HELIPORT', hint: 'a landing pad for choppers' },
  { a: 'DOCUMENTARY', b: 'DRAMA', word: 'DOCUDRAMA', hint: 'true events, acted out' },
  { a: 'GIANT', b: 'ENORMOUS', word: 'GINORMOUS', hint: 'bigger than big' },
  { a: 'STAY', b: 'VACATION', word: 'STAYCATION', hint: 'a holiday spent at home' },
  { a: 'WORK', b: 'ALCOHOLIC', word: 'WORKAHOLIC', hint: 'someone hooked on the job' },
  { a: 'NETWORK', b: 'ETIQUETTE', word: 'NETIQUETTE', hint: 'good manners online' },
  { a: 'SHOP', b: 'ALCOHOLIC', word: 'SHOPAHOLIC', hint: 'someone hooked on buying things' },
  { a: 'SIMULTANEOUS', b: 'BROADCAST', word: 'SIMULCAST', hint: 'one show on every channel at once' },
  { a: 'EDUCATION', b: 'ENTERTAINMENT', word: 'EDUTAINMENT', hint: 'learning disguised as fun' },
  { a: 'GUESS', b: 'ESTIMATE', word: 'GUESSTIMATE', hint: 'a rough number, not a promise' },
  { a: 'INFORMATION', b: 'COMMERCIAL', word: 'INFOMERCIAL', hint: 'an ad that pretends to teach' },
  { a: 'MOCK', b: 'DOCUMENTARY', word: 'MOCKUMENTARY', hint: 'a fake film that feels real' },
  { a: 'LABRADOR', b: 'POODLE', word: 'LABRADOODLE', hint: 'a friendly curly-coated dog' },
  { a: 'FANTASTIC', b: 'FABULOUS', word: 'FANTABULOUS', hint: 'wonderful, times two' },
];

/** The number of letters in the longest forged word on the list. */
export const LONGEST_WORD = WORDS.reduce((longest, entry) => Math.max(longest, entry.word.length), 0);
