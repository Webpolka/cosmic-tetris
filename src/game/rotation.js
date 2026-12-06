import { getCells } from './pieces.js';

/**
 * Super Rotation System wall kick data, converted to screen coordinates
 * (y grows downwards). Keys are "from>to" rotation states.
 */
const JLSTZ_KICKS = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

const O_KICKS = {
  '0>1': [[0, 0]],
  '1>0': [[0, 0]],
  '1>2': [[0, 0]],
  '2>1': [[0, 0]],
  '2>3': [[0, 0]],
  '3>2': [[0, 0]],
  '3>0': [[0, 0]],
  '0>3': [[0, 0]],
};

export function getKicks(type, from, to) {
  if (type === 'O') return O_KICKS[`${from}>${to}`] || [[0, 0]];
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] || [[0, 0]];
}

/**
 * Attempts an SRS rotation. Returns the resulting piece position or null when
 * every wall kick offset is blocked.
 * @param {{collides: (cells: Array<[number, number]>, x: number, y: number) => boolean}} board
 * @param {{type: string, rotation: number, x: number, y: number}} piece
 * @param {1|-1} direction 1 = clockwise, -1 = counter-clockwise
 */
export function tryRotate(board, piece, direction) {
  const from = piece.rotation;
  const to = (from + (direction === 1 ? 1 : 3)) % 4;
  const kicks = getKicks(piece.type, from, to);
  const cells = getCells(piece.type, to);

  for (let i = 0; i < kicks.length; i++) {
    const [dx, dy] = kicks[i];
    const x = piece.x + dx;
    const y = piece.y + dy;
    if (!board.collides(cells, x, y)) {
      return { x, y, rotation: to, kickIndex: i };
    }
  }
  return null;
}
