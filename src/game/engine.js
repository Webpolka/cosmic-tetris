import { COLS, HIDDEN_ROWS, TIMING } from './constants.js';
import { gravityInterval, levelFromLines } from '../config/gravity.js';
import { Board } from './board.js';
import { createPiece, getCells } from './pieces.js';
import { SevenBag } from './randomizer.js';
import { tryRotate } from './rotation.js';
import {
  clearLabel,
  detectTSpin,
  perfectClearBonus,
  scoreClear,
} from './scoring.js';

/**
 * Pure game simulation. All timing is driven by update(dt) in milliseconds, so
 * the simulation is independent from rendering FPS.
 */
export class TetrisEngine {
  constructor({ highScore = 0, onEvent = () => {} } = {}) {
    this.board = new Board();
    this.bag = new SevenBag();
    this.onEvent = onEvent;
    this.highScore = highScore;
    this.levelUpActive = false;

    this.state = 'idle'; // idle | playing | paused | gameover
    this.phase = 'falling'; // falling | clearing
    this.resetRun();
  }

  resetRun() {
    this.board.reset();
    this.bag.reset();
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = 0;
    this.b2b = false;
    this.holdType = null;
    this.canHold = true;
    this.current = null;
    this.nextType = null;
    this.phase = 'falling';
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.softDropSources = new Set();
    this.softDrop = false;
    this.levelUpActive = false;
    this.lastActionWasRotation = false;
    this.clearRows = [];
    this.clearTimer = 0;
    this.lockOut = false;
    this.piecesPlaced = 0;
  }

  get isPlaying() {
    return this.state === 'playing';
  }

  emit(type, payload = {}) {
    // `type` is the event name. Payloads may describe a piece type, so it must
    // never overwrite the event name itself.
    const { type: pieceType, ...rest } = payload || {};
    this.onEvent({ type, pieceType, ...rest });
  }

  start() {
    this.resetRun();
    this.state = 'playing';
    this.nextType = this.bag.next();
    this.spawnNext();
    this.emit('start');
  }

  /** Resets everything back to the idle/menu state. */
  stop() {
    this.state = 'idle';
    this.phase = 'falling';
    this.softDropSources = this.softDropSources || new Set();
    this.softDropSources.clear();
    this.softDrop = false;
    this.current = null;
    this.clearRows = [];
  }

  canAct() {
    return this.state === 'playing' && this.phase === 'falling' && this.current !== null;
  }

  addScore(points) {
    if (points <= 0) return;
    this.score += points;
    if (this.score > this.highScore) this.highScore = this.score;
  }

  spawn(type = null) {
    const pieceType = type ?? this.nextType;
    if (type === null) this.nextType = this.bag.next();

    const piece = createPiece(pieceType);
    const cells = getCells(piece.type, piece.rotation);
    if (this.board.collides(cells, piece.x, piece.y)) {
      this.current = piece;
      this.emit('spawn', { type: pieceType });
      this.gameOver('block-out');
      return;
    }

    this.current = piece;
    this.phase = 'falling';
    this.dropTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastActionWasRotation = false;
    this.emit('spawn', { type: pieceType });
  }

  spawnNext() {
    this.spawn(null);
  }

  /** Applies a downward step, awarding soft drop points when requested. */
  stepDown() {
    const piece = this.current;
    const cells = getCells(piece.type, piece.rotation);
    if (this.board.collides(cells, piece.x, piece.y + 1)) {
      this.dropTimer = 0;
      return false;
    }
    piece.y += 1;
    if (this.softDrop) this.addScore(1);
    return true;
  }

  resetLockTimer() {
    if (this.lockResets >= TIMING.maxLockResets) return;
    const cells = getCells(this.current.type, this.current.rotation);
    if (this.board.collides(cells, this.current.x, this.current.y + 1)) {
      this.lockTimer = 0;
      this.lockResets += 1;
    }
  }

  update(dt) {
    if (this.state !== 'playing') return;

    if (this.phase === 'clearing') {
      this.clearTimer += dt;
      if (this.clearTimer >= TIMING.clearAnimation) this.finishClear();
      return;
    }

    const piece = this.current;
    if (!piece) return;

    const cells = getCells(piece.type, piece.rotation);
    const grounded = this.board.collides(cells, piece.x, piece.y + 1);

    if (grounded) {
      this.lockTimer += dt;
      if (this.lockTimer >= TIMING.lockDelay) {
        this.lockPiece();
        return;
      }
    } else {
      this.lockTimer = 0;
    }

    const interval = this.softDrop
      ? Math.min(TIMING.softDropInterval, gravityInterval(this.level))
      : gravityInterval(this.level);

    this.dropTimer += dt;
    let guard = 0;
    while (this.dropTimer >= interval && guard < 40) {
      guard += 1;
      this.dropTimer -= interval;
      if (!this.stepDown()) break;
      if (!this.softDrop) break;
    }
    if (this.dropTimer > interval) this.dropTimer = 0;
  }

  move(direction) {
    if (!this.canAct()) return false;
    const piece = this.current;
    const cells = getCells(piece.type, piece.rotation);
    if (this.board.collides(cells, piece.x + direction, piece.y)) return false;
    piece.x += direction;
    this.lastActionWasRotation = false;
    this.resetLockTimer();
    this.emit('move');
    return true;
  }

  moveLeft() {
    return this.move(-1);
  }

  moveRight() {
    return this.move(1);
  }

  rotate(direction = 1) {
    if (!this.canAct()) return false;
    const result = tryRotate(this.board, this.current, direction);
    if (!result) return false;
    this.current.x = result.x;
    this.current.y = result.y;
    this.current.rotation = result.rotation;
    this.lastActionWasRotation = true;
    this.resetLockTimer();
    this.emit('rotate');
    return true;
  }

  rotateCW() {
    return this.rotate(1);
  }

  rotateCCW() {
    return this.rotate(-1);
  }

  /**
   * Soft Drop may be requested by several independent input sources at once
   * (keyboard, mouse, touch). Acceleration stays active while at least one
   * source is still held, so releasing one device does not cancel another.
   */
  setSoftDrop(active, source = 'default') {
    if (!source) source = 'default';
    const wasActive = this.softDrop;
    if (active) {
      if (this.state === 'playing') this.softDropSources.add(source);
    } else {
      this.softDropSources.delete(source);
    }
    if (this.state !== 'playing') {
      this.softDropSources.clear();
      this.softDrop = false;
    } else {
      this.softDrop = this.softDropSources.size > 0;
      // A newly activated Soft Drop must start a fresh timing interval.
      // Otherwise the timer accumulated under normal gravity is interpreted
      // with the much shorter Soft Drop interval and causes an initial jump.
      if (!wasActive && this.softDrop) {
        this.dropTimer = 0;
      }
    }
  }

  hardDrop() {
    if (!this.canAct()) return 0;
    const piece = this.current;
    const cells = getCells(piece.type, piece.rotation);
    const distance = this.board.dropDistance(cells, piece.x, piece.y);
    piece.y += distance;
    this.addScore(distance * 2);
    this.lastActionWasRotation = false;
    this.emit('harddrop', { distance });
    this.lockPiece();
    return distance;
  }

  hold() {
    if (!this.canAct() || !this.canHold) return false;
    const currentType = this.current.type;
    if (this.holdType === null) {
      this.holdType = currentType;
      this.spawnNext();
    } else {
      const swap = this.holdType;
      this.holdType = currentType;
      this.spawn(swap);
    }
    this.canHold = false;
    this.emit('hold', { type: this.holdType, canHold: false });
    return true;
  }

  lockPiece() {
    if (this.phase !== 'falling' || !this.current || this.state !== 'playing') return;
    const piece = this.current;
    const cells = getCells(piece.type, piece.rotation);
    const tspin = detectTSpin(this.board, piece, this.lastActionWasRotation);
    const allHidden = cells.every(([, cy]) => piece.y + cy < HIDDEN_ROWS);
    const { aboveTop } = this.board.lock(cells, piece.x, piece.y, piece.type);
    this.lockOut = aboveTop || allHidden;
    this.piecesPlaced += 1;

    const fullRows = this.board.fullRows();
    this.emit('lock', { type: piece.type });

    if (fullRows.length === 0) {
      if (tspin) {
        const zero = scoreClear({
          lines: 0,
          tspin,
          level: this.level,
          combo: 0,
          backToBack: this.b2b,
        });
        this.addScore(zero.points);
        this.emit('tspin', { tspin, points: zero.points, label: clearLabel(0, tspin, false, false) });
      }
      this.combo = 0;
      this.completeLock();
      return;
    }

    this.combo += 1;
    const result = scoreClear({
      lines: fullRows.length,
      tspin,
      level: this.level,
      combo: this.combo,
      backToBack: this.b2b,
    });
    const blocksAfter = this.board.countBlocks() - fullRows.length * COLS;
    const perfect = blocksAfter === 0;
    const bonus = perfect ? perfectClearBonus(fullRows.length, this.level, 1) : 0;
    const points = result.points + bonus;

    this.addScore(points);
    if (result.difficult) this.b2b = true;
    else this.b2b = false;

    const previousLevel = this.level;
    const newLines = this.lines + fullRows.length;
    this.level = levelFromLines(newLines);
    this.lines = newLines;

    this.phase = 'clearing';
    this.clearRows = fullRows.slice();
    this.clearTimer = 0;
    this.emit('lineclear', {
      lines: fullRows.length,
      rows: fullRows.slice(),
      tspin,
      perfect,
      b2b: result.b2bApplied,
      combo: this.combo,
      points,
      label: clearLabel(fullRows.length, tspin, perfect, result.b2bApplied),
    });

    if (this.level > previousLevel) {
      this.emit('levelup', { level: this.level });
    }
  }

  completeLock() {
    this.current = null;
    this.canHold = true;
    if (this.lockOut) {
      this.gameOver('lock-out');
      return;
    }
    this.spawnNext();
  }

  finishClear() {
    this.board.clearRows(this.clearRows);
    this.clearRows = [];
    this.phase = 'falling';
    this.completeLock();
  }

  pause() {
    if (this.state !== 'playing') return false;
    this.state = 'paused';
    this.softDropSources.clear();
    this.softDrop = false;
    this.emit('pause');
    return true;
  }

  resume() {
    if (this.state !== 'paused') return false;
    this.state = 'playing';
    this.softDrop = this.softDropSources.size > 0;
    this.emit('resume');
    return true;
  }

  togglePause() {
    if (this.state === 'playing') return this.pause();
    if (this.state === 'paused') return this.resume();
    return false;
  }

  gameOver(reason = 'block-out') {
    if (this.state === 'gameover') return;
    this.state = 'gameover';
    this.phase = 'idle';
    this.softDropSources.clear();
    this.softDrop = false;
    this.current = null;
    this.clearRows = [];
    if (this.score > this.highScore) this.highScore = this.score;
    this.emit('gameover', {
      score: this.score,
      highScore: this.highScore,
      lines: this.lines,
      level: this.level,
      reason,
    });
  }

  /** Serializes the active run so it can be restored after reload/menu/close. */
  serializeRun() {
    if (this.state !== 'playing' && this.state !== 'paused') return null;
    return {
      version: 1,
      state: this.state,
      phase: this.phase,
      score: this.score,
      lines: this.lines,
      level: this.level,
      combo: this.combo,
      b2b: this.b2b,
      holdType: this.holdType,
      canHold: this.canHold,
      current: this.current
        ? { type: this.current.type, rotation: this.current.rotation, x: this.current.x, y: this.current.y }
        : null,
      nextType: this.nextType,
      bagQueue: Array.isArray(this.bag?.queue) ? this.bag.queue.slice() : [],
      board: this.board.grid.map((row) => row.slice()),
      dropTimer: this.dropTimer,
      lockTimer: this.lockTimer,
      lockResets: this.lockResets,
      softDropSources: [...this.softDropSources],
      softDrop: this.softDrop,
      lastActionWasRotation: this.lastActionWasRotation,
      clearRows: this.clearRows.slice(),
      clearTimer: this.clearTimer,
      lockOut: this.lockOut,
      piecesPlaced: this.piecesPlaced,
    };
  }

  /** Alias used by callers that expect a generic snapshot. */
  serialize() {
    return this.serializeRun();
  }

  saveState() {
    return this.serializeRun();
  }

  restoreRun(snapshot, { startActive = false } = {}) {
    if (!snapshot || typeof snapshot !== 'object' || snapshot.version !== 1) return false;
    if (!Array.isArray(snapshot.board) || snapshot.board.length !== this.board.rows) return false;
    for (const row of snapshot.board) {
      if (!Array.isArray(row) || row.length !== this.board.cols) return false;
    }
    const pieceTypes = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
    if (snapshot.current !== null && snapshot.current !== undefined) {
      if (typeof snapshot.current !== 'object' || !pieceTypes.includes(snapshot.current.type)) return false;
    }
    if (snapshot.nextType !== null && snapshot.nextType !== undefined && !pieceTypes.includes(snapshot.nextType)) return false;
    if (snapshot.phase !== 'falling' && snapshot.phase !== 'clearing') return false;
    if ((snapshot.state !== 'playing' && snapshot.state !== 'paused')) return false;
    if (snapshot.phase === 'falling' && (snapshot.state === 'playing' || snapshot.state === 'paused') && !snapshot.current) return false;

    this.resetRun();
    this.board.grid = snapshot.board.map((row) => row.slice());
    this.bag.queue = Array.isArray(snapshot.bagQueue)
      ? snapshot.bagQueue.filter((type) => pieceTypes.includes(type))
      : [];

    this.score = Number.isFinite(snapshot.score) ? snapshot.score : 0;
    this.lines = Number.isFinite(snapshot.lines) ? Math.max(0, snapshot.lines) : 0;
    this.level = Number.isFinite(snapshot.level) ? Math.max(1, snapshot.level) : 1;
    this.combo = Number.isFinite(snapshot.combo) ? Math.max(0, snapshot.combo) : 0;
    this.b2b = Boolean(snapshot.b2b);
    this.holdType = pieceTypes.includes(snapshot.holdType) ? snapshot.holdType : null;
    this.canHold = snapshot.canHold !== false;
    this.current = snapshot.current
      ? {
          type: snapshot.current.type,
          rotation: ((Number(snapshot.current.rotation) % 4) + 4) % 4 || 0,
          x: Number.isFinite(snapshot.current.x) ? snapshot.current.x : 0,
          y: Number.isFinite(snapshot.current.y) ? snapshot.current.y : 0,
        }
      : null;
    this.nextType = pieceTypes.includes(snapshot.nextType) ? snapshot.nextType : this.bag.next();
    this.phase = snapshot.phase;
    this.dropTimer = Number.isFinite(snapshot.dropTimer) ? Math.max(0, snapshot.dropTimer) : 0;
    this.lockTimer = Number.isFinite(snapshot.lockTimer) ? Math.max(0, snapshot.lockTimer) : 0;
    this.lockResets = Number.isFinite(snapshot.lockResets) ? Math.max(0, snapshot.lockResets) : 0;
    this.softDropSources = new Set(
      Array.isArray(snapshot.softDropSources) ? snapshot.softDropSources.filter((source) => typeof source === 'string' && source) : [],
    );
    this.state = snapshot.state === 'paused' && !startActive ? 'paused' : 'playing';
    this.softDrop = Boolean(snapshot.softDrop) && this.softDropSources.size > 0 && this.state === 'playing';
    this.lastActionWasRotation = Boolean(snapshot.lastActionWasRotation);
    this.clearRows = Array.isArray(snapshot.clearRows) ? snapshot.clearRows.slice() : [];
    this.clearTimer = Number.isFinite(snapshot.clearTimer) ? Math.max(0, snapshot.clearTimer) : 0;
    this.lockOut = Boolean(snapshot.lockOut);
    this.piecesPlaced = Number.isFinite(snapshot.piecesPlaced) ? Math.max(0, snapshot.piecesPlaced) : 0;

    if (this.score > this.highScore) this.highScore = this.score;
    if (this.state === 'playing') this.emit('start');
    if (this.state === 'paused') {
      this.emit('start');
      this.emit('pause');
    }
    return true;
  }

  loadRun(snapshot, options) {
    return this.restoreRun(snapshot, options);
  }

  restore(snapshot, options) {
    return this.restoreRun(snapshot, options);
  }

  getGhostY() {
    if (!this.current) return 0;
    const piece = this.current;
    const cells = getCells(piece.type, piece.rotation);
    return piece.y + this.board.dropDistance(cells, piece.x, piece.y);
  }

  getDropInterval() {
    return gravityInterval(this.level);
  }
}
