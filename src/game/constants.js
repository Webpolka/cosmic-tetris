export const COLS = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 2;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;
export const SPAWN_X = 3;
// Spawn on the first visible row so every piece is fully readable immediately.
export const SPAWN_Y = HIDDEN_ROWS;

export const PIECE_TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const COLORS = {
  I: '#22d3ee',
  J: '#60a5fa',
  L: '#fb923c',
  O: '#facc15',
  S: '#34d399',
  T: '#a855f7',
  Z: '#fb7185',
};

export const GLOW_COLORS = {
  I: 'rgba(34, 211, 238, 0.55)',
  J: 'rgba(96, 165, 250, 0.55)',
  L: 'rgba(251, 146, 60, 0.55)',
  O: 'rgba(250, 204, 21, 0.55)',
  S: 'rgba(52, 211, 153, 0.55)',
  T: 'rgba(168, 85, 247, 0.55)',
  Z: 'rgba(251, 113, 133, 0.55)',
};

export const TIMING = {
  das: 140,
  arr: 30,
  softDropInterval: 35,
  lockDelay: 500,
  maxLockResets: 15,
  clearAnimation: 170,
};
