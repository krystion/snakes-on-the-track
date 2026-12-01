const KEY = 'snakes-on-the-track.v1';

export const DEFAULT_SETTINGS = {
  speed: 'normal',
  voice: true,
  music: true,
  sound: true,
  caps: false,
  keyboard: true,
  hands: true,
  kind: false,
  openAll: false,
};

export function newPlayer(name) {
  return {
    id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    name: name || 'Player 1',
    stops: {},
    gems: 0,
    pets: [],
    paint: 'red',
    owned: ['red'],
    learner: {},
    time: 0,
    zapped: 0,
    bestCpm: 0,
    freeBest: 0,
    rides: [],
  };
}

export function load() {
  let d = null;
  try {
    d = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    d = null;
  }
  if (!d || !Array.isArray(d.players)) d = { v: 1, players: [], current: null, settings: {}, custom: [] };
  d.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) };
  d.custom = Array.isArray(d.custom) ? d.custom : [];
  return d;
}

export function save(d) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch (e) {
    /* private mode or storage full: progress lives for this visit only */
  }
}
