export const LINE_SCORES = [0, 100, 300, 500, 800];

const TSPIN_SCORES = {
  full: [400, 800, 1200, 1600],
  mini: [100, 200, 400, 600],
};

const PERFECT_CLEAR_SCORES = [0, 800, 1200, 1800, 2000];

function occupied(board, x, y) {
  if (x < 0 || x >= board.cols || y >= board.rows) return true;
  if (y < 0) return false;
  return board.grid[y][x] !== null;
}

/**
 * Standard 3-corner T-spin detection. Returns 'full', 'mini' or null.
 * A full T-spin has both front corners occupied, a mini only one.
 */
export function detectTSpin(board, piece, wasRotation) {
  if (piece.type !== 'T' || !wasRotation) return null;
  const cx = piece.x + 1;
  const cy = piece.y + 1;
  const corners = {
    tl: occupied(board, cx - 1, cy - 1),
    tr: occupied(board, cx + 1, cy - 1),
    bl: occupied(board, cx - 1, cy + 1),
    br: occupied(board, cx + 1, cy + 1),
  };
  const frontByRotation = [
    [corners.tl, corners.tr],
    [corners.tr, corners.br],
    [corners.bl, corners.br],
    [corners.tl, corners.bl],
  ];
  const front = frontByRotation[piece.rotation].filter(Boolean).length;
  const total = Object.values(corners).filter(Boolean).length;
  if (total < 3) return null;
  return front === 2 ? 'full' : 'mini';
}

/**
 * Scores a line clear (without perfect-clear bonus).
 * combo is the number of consecutive clears including this one.
 */
export function scoreClear({ lines, tspin = null, level, combo = 0, backToBack = false }) {
  let base;
  let difficult;
  if (tspin === 'full') {
    base = TSPIN_SCORES.full[lines] || 0;
    difficult = lines > 0;
  } else if (tspin === 'mini') {
    base = TSPIN_SCORES.mini[lines] || 0;
    difficult = lines > 0;
  } else {
    base = LINE_SCORES[lines] || 0;
    difficult = lines === 4;
  }

  let points = base * level;
  const b2bApplied = difficult && backToBack;
  if (b2bApplied) points = Math.floor(points * 1.5);
  const comboBonus = Math.max(0, combo - 1) * 50 * level;

  return {
    points: points + comboBonus,
    base: base * level,
    comboBonus,
    b2bApplied,
    difficult,
  };
}

export function perfectClearBonus(lines, level, count) {
  if (!count) return 0;
  return (PERFECT_CLEAR_SCORES[lines] || 0) * level;
}

export function clearLabel(lines, tspin, perfect, b2b) {
  const names = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];
  let label;
  if (tspin === 'full') {
    label = lines ? `T-SPIN ${names[lines]}` : 'T-SPIN';
  } else if (tspin === 'mini') {
    label = lines ? `T-SPIN MINI ${names[lines]}` : 'T-SPIN MINI';
  } else {
    label = names[lines] || '';
  }
  if (perfect) label = `${label} · PERFECT CLEAR`.trim();
  if (b2b && (tspin || lines === 4)) label = `${label} · B2B`.trim();
  return label;
}
