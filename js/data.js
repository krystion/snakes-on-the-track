export const ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'],
];

export const FINGER = {
  q: 'lp', a: 'lp', z: 'lp',
  w: 'lr', s: 'lr', x: 'lr',
  e: 'lm', d: 'lm', c: 'lm',
  r: 'li', f: 'li', v: 'li', t: 'li', g: 'li', b: 'li',
  y: 'ri', h: 'ri', n: 'ri', u: 'ri', j: 'ri', m: 'ri',
  i: 'rm', k: 'rm', ',': 'rm',
  o: 'rr', l: 'rr', '.': 'rr',
  p: 'rp', ';': 'rp',
  ' ': 'th',
};

export const FINGER_NAME = {
  lp: 'left pinky', lr: 'left ring finger', lm: 'left middle finger', li: 'left pointer finger',
  ri: 'right pointer finger', rm: 'right middle finger', rr: 'right ring finger', rp: 'right pinky',
  th: 'thumb',
};

export const FINGER_COLOR = {
  lp: '#ff7b7b', lr: '#ffa94d', lm: '#ffd43b', li: '#7bd94a',
  ri: '#4cc3ff', rm: '#ffd43b', rr: '#ffa94d', rp: '#ff7b7b',
  th: '#d7dde8',
};

export const LETTER_SAY = {
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'jee', h: 'aitch', i: 'eye', j: 'jay',
  k: 'kay', l: 'ell', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar', s: 'ess', t: 'tee',
  u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zee', ' ': 'space',
};

export const WORLDS = [
  {
    id: 'jungle', name: 'Jungle River',
    sky: 0x8fd8ff, fog: 0xb4e6ff, grass: [0x6cc644, 0x4fa83a, 0x86d65a], dirt: 0xc08a52,
    water: 0x2aa3e3, waterEmissive: 0x000000, hill: 0x3d8f3a, sun: 0xfff6d6,
    hats: ['flower', 'none', 'leaf'],
    snakes: [[0x47c96b, 0xf7e05a], [0xff8a3d, 0xffe08a], [0x4cb8ff, 0xd9f2ff], [0xff6fa8, 0xffd1e3], [0xb6e34a, 0x3d8f3a]],
  },
  {
    id: 'canyon', name: 'Cactus Canyon',
    sky: 0x9ad7ff, fog: 0xf6dcb4, grass: [0xf0c47c, 0xe6b066, 0xf7d39a], dirt: 0xb8743f,
    water: 0x7a4a2a, waterEmissive: 0x000000, hill: 0xd8723a, sun: 0xfff0c8,
    hats: ['cowboy', 'none', 'cowboy'],
    snakes: [[0xd9a441, 0x6b4a2a], [0x9b7653, 0xf2d6a0], [0xf05d4a, 0x2d2d2d], [0x58b36b, 0xf7e05a], [0xffb347, 0x7a3e1d]],
  },
  {
    id: 'snow', name: 'Snowy Peaks',
    sky: 0xbfe3ff, fog: 0xe8f4ff, grass: [0xf4f9ff, 0xe3eef9, 0xffffff], dirt: 0x9fb3c8,
    water: 0x8fd3f5, waterEmissive: 0x0a2233, hill: 0xc9dbee, sun: 0xffffff,
    hats: ['beanie', 'beanie', 'none'],
    snakes: [[0x3fa0ff, 0xffffff], [0xff6b6b, 0xffffff], [0x5bd1b5, 0x1d6f7a], [0xffc83d, 0x2b62c4], [0xa0e0ff, 0x2b62c4]],
  },
  {
    id: 'lava', name: 'Lava Temple',
    sky: 0x2d3557, fog: 0x7a5558, grass: [0x8a6b5c, 0x7a5d50, 0x9a7b68], dirt: 0x4e3b33,
    water: 0xff6a1a, waterEmissive: 0xff5200, hill: 0x5a4446, sun: 0xffc27a,
    hats: ['none', 'helmet', 'none'],
    snakes: [[0xffd23f, 0x2d2d2d], [0x3ddc84, 0x1a5c3a], [0xff5e3a, 0xffd23f], [0x4cc3ff, 0x18305c], [0xf2f2f2, 0x2d2d2d]],
  },
];

export const BOSSES = [
  { name: 'Bo the Big Boa', colors: [0x2fae5a, 0xffd84a], pet: 'Bo' },
  { name: 'Sandy the Sidewinder', colors: [0xe0a24a, 0x7a3e1d], pet: 'Sandy' },
  { name: 'Icicle Ida', colors: [0x6cc8ff, 0xffffff], pet: 'Ida' },
  { name: 'Queen Cleo the Cobra', colors: [0xffcc2e, 0x1f2a44], pet: 'Cleo' },
];

export const STOPS = [
  { w: 0, name: 'F and J', teach: 'fj', mode: 'letters', n: 8, safe: true, tip: 'Find the two keys with little bumps. Rest your pointer fingers on them.' },
  { w: 0, name: 'D and K', teach: 'dk', mode: 'letters', n: 10, safe: true, tip: 'Your middle fingers sit right next to your pointers.' },
  { w: 0, name: 'S and L', teach: 'sl', mode: 'letters', n: 10, safe: true, tip: 'Ring fingers go next to the middle fingers.' },
  { w: 0, name: 'A, G and H', teach: 'agh', mode: 'letters', n: 12, safe: true, tip: 'A is for your left pinky. G and H: stretch your pointer fingers to the middle.' },
  { w: 0, name: 'First words', teach: '', mode: 'words', min: 2, max: 4, n: 8, safe: true, tip: 'Now the snakes carry little words. Type every letter!' },
  { w: 0, name: 'Bo the Big Boa', mode: 'boss', min: 2, max: 5, n: 5, boss: 0, safe: true },

  { w: 1, name: 'E and I', teach: 'ei', mode: 'mix', min: 2, max: 4, n: 10, tip: 'Reach up from D to E, and from K to I.' },
  { w: 1, name: 'R and U', teach: 'ru', mode: 'mix', min: 2, max: 4, n: 10, tip: 'Pointer fingers reach up: F to R, J to U.' },
  { w: 1, name: 'T and Y', teach: 'ty', mode: 'mix', min: 2, max: 4, n: 10, tip: 'A long stretch for the pointer fingers.' },
  { w: 1, name: 'O and W', teach: 'ow', mode: 'mix', min: 2, max: 5, n: 10, tip: 'Ring fingers reach up: S to W, L to O.' },
  { w: 1, name: 'P and Q', teach: 'pq', mode: 'mix', min: 2, max: 5, n: 10, tip: 'Pinkies reach up to Q and P.' },
  { w: 1, name: 'Sandy the Sidewinder', mode: 'boss', min: 3, max: 5, n: 6, boss: 1 },

  { w: 2, name: 'N and M', teach: 'nm', mode: 'mix', min: 2, max: 5, n: 10, tip: 'Right pointer finger reaches down to N and M.' },
  { w: 2, name: 'C and V', teach: 'cv', mode: 'mix', min: 2, max: 5, n: 10, tip: 'C is for the left middle finger, V for the left pointer.' },
  { w: 2, name: 'B, X and Z', teach: 'bxz', mode: 'mix', min: 2, max: 5, n: 10, tip: 'B is a stretch for the left pointer. X and Z are down low.' },
  { w: 2, name: 'Every letter', teach: '', mode: 'words', min: 3, max: 4, n: 10 },
  { w: 2, name: 'Long words', teach: '', mode: 'words', min: 5, max: 7, n: 8 },
  { w: 2, name: 'Icicle Ida', mode: 'boss', min: 4, max: 6, n: 6, boss: 2 },

  { w: 3, name: 'Space bar', teach: ' ', mode: 'phrases', n: 8, tip: 'Tap the long space bar with your thumb between the words.' },
  { w: 3, name: 'Animal parade', teach: '', mode: 'animals', n: 10 },
  { w: 3, name: 'Little sentences', teach: '', mode: 'sentences', n: 6 },
  { w: 3, name: 'Tricky keys', teach: '', mode: 'tricky', n: 12, tip: 'These are the keys that gave you the most trouble. You can do it!' },
  { w: 3, name: 'Speedy snakes', teach: '', mode: 'words', min: 3, max: 6, n: 14, fast: true },
  { w: 3, name: 'Queen Cleo the Cobra', mode: 'boss', min: 3, max: 6, n: 7, boss: 3, sentences: true },
];

export function keysUpTo(i) {
  let s = '';
  for (let k = 0; k <= i && k < STOPS.length; k++) s += STOPS[k].teach || '';
  return Array.from(new Set(s.split('')));
}

const W = `
a as ad add all ask dad sad had has gas lad fall glad flag hall salad flash dash half shall flask alas falls asks
see sea seed feed fish dish kid lid hide side like lake hike egg leg sled slide file life idea fill hill safe said
shake she he his is if glide eagle field shell sell desk ski skid skill jelly fake sail shed jade kale fig dig
red rug fur fudge hug jug dug us sure use rule ride read hear dear deer fire free real rush sugar shark huge judge
hair fair dress drag rides fresh ears rake grill frill
the try yes yet tea tree eat sit hat lady key sky fly day say tiger yard yell tasty kitty fruit rusty tray tail
teeth great this that they three that light night hair yak lift gift taste fast first dusty
go dog frog owl two word wish wet low slow show toad goat look wood house horse rose water sweet yellow tower
flower good food road fold gold old door floor who what why with we were your out our hot dot got lot
pig pup pet top pot hop shop ship apple purple quiet quit quack squid sleep deep pie pear pirate paper puppy
parrot up pop jeep park pal pat dip tip hip lip spot stop step sip pass pool play happy hippo puppet
run sun man moon mom name nest net nut mouse milk monkey music lemon melon train rain snow snake snail ant and
hand wind window mint nine ten mine many men hen pan pin spin swim team game home time morning money ninja
cat cup cake car cow cold nice five love van vet cave ice dance voice clock candy carrot cookie city cook coat
cloud crab clown circle seven over very move river give have
box fox six zoo zip buzz bus bee bear bird bed baby ball bubble zebra lizard taxi mix wax bike book boat bat
big bug bag bun bean blue black brown best both bell bone bath brave zero zigzag maze size lazy fizz jazz
rabbit turtle garden rocket button pencil castle dragon banana orange puzzle bridge jungle desert island
winter summer sticky pickle planet basket kitten bucket marble pillow pocket muffin sandal ladder tunnel
spider sunset rainbow dinosaur popcorn pancake balloon teacher octopus penguin dolphin giraffe tomato
pumpkin candle cactus helmet hammer magnet jacket mitten wagon robot camel panda koala otter hamster
`;

export const WORDS = Array.from(new Set(W.split(/\s+/).filter(w => /^[a-z]+$/.test(w))));

export const PHRASES = [
  'big cat', 'red sun', 'hot dog', 'wet dog', 'blue sky', 'fun day', 'my hat', 'a frog', 'green frog',
  'cold snow', 'tiny bug', 'fast car', 'good job', 'big bus', 'old owl', 'pink pig', 'sad dog', 'hop on',
  'red apple', 'my kite', 'go home', 'six fish', 'a big hug', 'yes please', 'run fast', 'sit down',
  'cool cat', 'nice try', 'see you', 'happy duck',
];

export const SENTENCES = [
  'i see a cat', 'the sun is hot', 'a big red bus', 'we can run', 'look at me', 'i like cake',
  'the dog can jump', 'my hat is blue', 'a frog can hop', 'i can type', 'snakes say hiss', 'the cart goes fast',
  'we zap the snake', 'i love my mom', 'it is fun', 'the owl is up', 'go go go', 'a fish can swim',
];

export const ANIMALS = [
  'lion', 'tiger', 'zebra', 'panda', 'koala', 'otter', 'rabbit', 'turtle', 'parrot', 'monkey', 'giraffe',
  'penguin', 'dolphin', 'octopus', 'hamster', 'kitten', 'puppy', 'camel', 'hippo', 'rhino', 'eagle', 'owl',
  'whale', 'shark', 'frog', 'toad', 'snail', 'duck', 'goat', 'horse', 'mouse', 'llama', 'bear', 'fox',
];

export const CHEERS = ['Zap!', 'Nice!', 'Great!', 'Super!', 'Yes!', 'Wow!', 'Boing!', 'Poof!'];
export const BIG_CHEERS = ['Amazing!', 'Snake zapper!', 'You rock!', 'So fast!', 'Super star!'];

export const CART_PAINTS = [
  { id: 'red', name: 'Fire red', color: 0xe8483b, cost: 0 },
  { id: 'blue', name: 'Ocean blue', color: 0x2f7fe0, cost: 30 },
  { id: 'green', name: 'Frog green', color: 0x3fb54a, cost: 60 },
  { id: 'yellow', name: 'Banana', color: 0xffc928, cost: 100 },
  { id: 'pink', name: 'Bubblegum', color: 0xff6fae, cost: 150 },
  { id: 'black', name: 'Midnight', color: 0x2a2f3c, cost: 220 },
];
