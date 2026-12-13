import { describe, expect, it } from 'vitest';
import { Board } from '../src/game/board.js';
import { COLS, PIECE_TYPES, ROWS } from '../src/game/constants.js';
import { TetrisEngine } from '../src/game/engine.js';
import { getCells } from '../src/game/pieces.js';
import { SevenBag } from '../src/game/randomizer.js';
import { getKicks, tryRotate } from '../src/game/rotation.js';
import { detectTSpin, scoreClear } from '../src/game/scoring.js';

function seededRandom(seed = 1) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

describe('7-bag randomizer', () => {
  it('contains each of the seven pieces exactly once per bag', () => {
    const bag = new SevenBag(seededRandom(42));
    for (let round = 0; round < 5; round++) {
      const pieces = Array.from({ length: 7 }, () => bag.next());
      expect(new Set(pieces).size).toBe(7);
      expect(pieces.sort()).toEqual([...PIECE_TYPES].sort());
    }
  });

  it('peek matches the following next() calls', () => {
    const bag = new SevenBag(seededRandom(7));
    const preview = [bag.peek(0), bag.peek(1), bag.peek(2)];
    expect([bag.next(), bag.next(), bag.next()]).toEqual(preview);
  });
});

describe('pieces', () => {
  it('every rotation state has four cells inside a 4x4 box', () => {
    for (const type of PIECE_TYPES) {
      for (let rotation = 0; rotation < 4; rotation++) {
        const cells = getCells(type, rotation);
        expect(cells).toHaveLength(4);
        for (const [x, y] of cells) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(x).toBeLessThan(4);
          expect(y).toBeGreaterThanOrEqual(0);
          expect(y).toBeLessThan(4);
        }
        expect(new Set(cells.map((cell) => cell.join(','))).size).toBe(4);
      }
    }
  });

  it('O piece keeps the same cells in every rotation', () => {
    const first = JSON.stringify(getCells('O', 0));
    for (let rotation = 1; rotation < 4; rotation++) {
      expect(JSON.stringify(getCells('O', rotation))).toBe(first);
    }
  });
});

describe('board', () => {
  it('detects walls, floor and locked blocks', () => {
    const board = new Board();
    const cells = getCells('O', 0);
    expect(board.collides(cells, -2, 10)).toBe(true);
    expect(board.collides(cells, 9, 10)).toBe(true);
    expect(board.collides(cells, 4, ROWS)).toBe(true);
    expect(board.collides(cells, 4, 10)).toBe(false);
    board.grid[12][4] = 'I';
    expect(board.collides(cells, 3, 11)).toBe(true);
  });

  it('clears full rows and shifts everything above down', () => {
    const board = new Board();
    board.grid[ROWS - 1] = Array(COLS).fill('T');
    board.grid[ROWS - 2][0] = 'L';
    const full = board.fullRows();
    expect(full).toEqual([ROWS - 1]);
    board.clearRows(full);
    expect(board.grid[ROWS - 1][0]).toBe('L');
    expect(board.grid[ROWS - 1].filter(Boolean)).toHaveLength(1);
  });
});

describe('SRS rotation', () => {
  it('applies a wall kick when the direct rotation is blocked', () => {
    const board = new Board();
    const piece = { type: 'T', rotation: 0, x: 0, y: 10 };
    expect(board.collides(getCells('T', 0), piece.x, piece.y)).toBe(false);
    // The block sits exactly where the rotated T would overlap.
    board.grid[10][1] = 'I';
    const result = tryRotate(board, piece, 1);
    expect(result).not.toBeNull();
    expect(result.rotation).toBe(1);
    expect(result.x).toBe(-1);
    expect(board.collides(getCells('T', 1), result.x, result.y)).toBe(false);
  });

  it('uses the dedicated I kick table', () => {
    expect(getKicks('I', 0, 1)).toHaveLength(5);
    expect(getKicks('T', 0, 1)).toHaveLength(5);
    expect(getKicks('O', 0, 1)).toEqual([[0, 0]]);
  });

  it('finds a valid I kick offset', () => {
    const board = new Board();
    const piece = { type: 'I', rotation: 1, x: 0, y: 10 };
    board.grid[11][3] = 'I';
    const result = tryRotate(board, piece, -1);
    expect(result).not.toBeNull();
    expect(result.rotation).toBe(0);
    expect(board.collides(getCells('I', 0), result.x, result.y)).toBe(false);
  });

  it('rejects rotation when every kick is blocked', () => {
    const board = new Board();
    board.grid = Array.from({ length: ROWS }, () => Array(COLS).fill('I'));
    const piece = { type: 'T', rotation: 0, x: 3, y: 10 };
    expect(tryRotate(board, piece, 1)).toBeNull();
  });

  it('does not move an O piece on rotation', () => {
    const board = new Board();
    const piece = { type: 'O', rotation: 0, x: 4, y: 5 };
    const result = tryRotate(board, piece, 1);
    expect(result).toMatchObject({ x: 4, y: 5, rotation: 1 });
  });
});

describe('scoring', () => {
  it('uses the classic line clear table multiplied by level', () => {
    expect(scoreClear({ lines: 1, level: 1 }).points).toBe(100);
    expect(scoreClear({ lines: 2, level: 1 }).points).toBe(300);
    expect(scoreClear({ lines: 3, level: 1 }).points).toBe(500);
    expect(scoreClear({ lines: 4, level: 2 }).points).toBe(1600);
  });

  it('adds combo, back-to-back and T-spin bonuses', () => {
    const combo = scoreClear({ lines: 1, level: 1, combo: 3 });
    expect(combo.points).toBe(100 + 100);
    const b2b = scoreClear({ lines: 4, level: 1, backToBack: true });
    expect(b2b.points).toBe(1200);
    expect(scoreClear({ lines: 1, level: 1, tspin: 'full' }).points).toBe(800);
    expect(scoreClear({ lines: 2, level: 2, tspin: 'full' }).points).toBe(2400);
  });

  it('detects a full and a mini T-spin with the 3-corner rule', () => {
    const board = new Board();
    // T pointing down (rotation 2): both bottom corners plus one back corner.
    const piece = { type: 'T', rotation: 2, x: 3, y: 10 };
    const cx = piece.x + 1;
    const cy = piece.y + 1;
    board.grid[cy + 1][cx - 1] = 'I';
    board.grid[cy + 1][cx + 1] = 'I';
    board.grid[cy - 1][cx - 1] = 'I';
    expect(detectTSpin(board, piece, true)).toBe('full');
    expect(detectTSpin(board, piece, false)).toBeNull();

    const miniBoard = new Board();
    miniBoard.grid[cy + 1][cx - 1] = 'I';
    miniBoard.grid[cy - 1][cx - 1] = 'I';
    miniBoard.grid[cy - 1][cx + 1] = 'I';
    expect(detectTSpin(miniBoard, piece, true)).toBe('mini');
  });
});

describe('engine', () => {
  it('starts a marathon run with a current piece, NEXT and score reset', () => {
    const engine = new TetrisEngine();
    engine.start();
    expect(engine.state).toBe('playing');
    expect(engine.current).not.toBeNull();
    expect(engine.nextType).toBeTruthy();
    expect(engine.score).toBe(0);
    expect(engine.level).toBe(1);
  });

  it('keeps pieces inside the board and the floor', () => {
    const engine = new TetrisEngine();
    engine.start();
    for (let i = 0; i < 20; i++) engine.moveLeft();
    const piece = engine.current;
    expect(engine.board.collides(getCells(piece.type, piece.rotation), piece.x, piece.y)).toBe(false);
    expect(engine.board.collides(getCells(piece.type, piece.rotation), piece.x - 1, piece.y)).toBe(true);
    for (let i = 0; i < 30; i++) engine.moveRight();
    expect(engine.board.collides(getCells(piece.type, piece.rotation), piece.x, piece.y)).toBe(false);
    expect(engine.board.collides(getCells(piece.type, piece.rotation), piece.x + 1, piece.y)).toBe(true);
  });

  it('hard drops, awards points, locks and spawns the next piece', () => {
    const engine = new TetrisEngine();
    engine.start();
    const next = engine.nextType;
    engine.hardDrop();
    expect(engine.board.countBlocks()).toBe(4);
    expect(engine.score).toBeGreaterThan(0);
    if (engine.phase === 'falling') expect(engine.current.type).toBe(next);
  });

  it('allows only one HOLD per piece', () => {
    const engine = new TetrisEngine();
    engine.start();
    const first = engine.current.type;
    expect(engine.hold()).toBe(true);
    expect(engine.holdType).toBe(first);
    expect(engine.canHold).toBe(false);
    expect(engine.hold()).toBe(false);
    engine.hardDrop();
    engine.update(200);
    if (engine.phase === 'falling') expect(engine.canHold).toBe(true);
  });

  it('scores soft drop per cell at a fixed timestep', () => {
    const engine = new TetrisEngine();
    engine.start();
    engine.setSoftDrop(true);
    engine.update(35);
    expect(engine.score).toBe(1);
    engine.update(35);
    expect(engine.score).toBe(2);
  });

  it('clears a line, updates counters and raises the level after 10 lines', () => {
    const engine = new TetrisEngine();
    engine.start();
    for (let x = 0; x < COLS; x++) engine.board.grid[ROWS - 1][x] = 'I';
    engine.board.grid[ROWS - 1][4] = null;
    engine.board.grid[ROWS - 1][5] = null;
    engine.current = { type: 'O', rotation: 0, x: 3, y: 0 };
    engine.lines = 9;
    engine.phase = 'falling';
    engine.hardDrop();
    expect(engine.phase).toBe('clearing');
    expect(engine.lines).toBe(10);
    expect(engine.level).toBe(2);
    engine.update(200);
    expect(engine.board.countBlocks()).toBe(2);
    expect(engine.current).not.toBeNull();
  });

  it('pauses without losing state and resumes', () => {
    const engine = new TetrisEngine();
    engine.start();
    engine.update(900);
    const y = engine.current.y;
    engine.pause();
    engine.update(5000);
    expect(engine.current.y).toBe(y);
    engine.resume();
    engine.update(900);
    expect(engine.current.y).toBeGreaterThan(y);
  });

  it('restores a paused snapshot into the active state when startActive is set (menu Resume)', () => {
    const engine = new TetrisEngine();
    engine.start();
    engine.update(900);
    engine.pause();
    const snapshot = engine.serializeRun();
    expect(snapshot.state).toBe('paused');
    const piece = snapshot.current.type;
    const score = snapshot.score;

    const events = [];
    const restored = new TetrisEngine({ onEvent: (e) => events.push(e.type) });
    expect(restored.restoreRun(snapshot, { startActive: true })).toBe(true);
    expect(restored.state).toBe('playing');
    // Only 'start' fires, so the UI closes overlays instead of opening pause.
    expect(events).toEqual(['start']);
    expect(restored.current.type).toBe(piece);
    expect(restored.score).toBe(score);
    expect(restored.serializeRun().state).toBe('playing');
  });

  it('restores a paused snapshot as paused by default (no startActive)', () => {
    const engine = new TetrisEngine();
    engine.start();
    engine.pause();
    const snapshot = engine.serializeRun();

    const events = [];
    const restored = new TetrisEngine({ onEvent: (e) => events.push(e.type) });
    expect(restored.restoreRun(snapshot)).toBe(true);
    expect(restored.state).toBe('paused');
    expect(events).toEqual(['start', 'pause']);
  });

  it('ends the game when a new piece cannot spawn', () => {
    const engine = new TetrisEngine();
    engine.start();
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < COLS; x++) engine.board.grid[y][x] = 'I';
    }
    engine.spawnNext();
    expect(engine.state).toBe('gameover');
  });
});
