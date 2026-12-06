import { COLS, ROWS } from './constants.js';

export class Board {
  constructor(cols = COLS, rows = ROWS) {
    this.cols = cols;
    this.rows = rows;
    this.grid = Board.createGrid(cols, rows);
  }

  static createGrid(cols, rows) {
    return Array.from({ length: rows }, () => Array(cols).fill(null));
  }

  reset() {
    this.grid = Board.createGrid(this.cols, this.rows);
  }

  /**
   * True when the given cells at (x, y) overlap a wall, the floor, or a locked
   * block. Cells above the top of the board are allowed (spawn buffer); a piece
   * locked while still above the top triggers a lock-out game over.
   */
  collides(cells, x, y) {
    for (let i = 0; i < cells.length; i++) {
      const bx = x + cells[i][0];
      const by = y + cells[i][1];
      if (bx < 0 || bx >= this.cols || by >= this.rows) return true;
      if (by >= 0 && this.grid[by][bx] !== null) return true;
    }
    return false;
  }

  lock(cells, x, y, type) {
    let aboveTop = false;
    for (let i = 0; i < cells.length; i++) {
      const bx = x + cells[i][0];
      const by = y + cells[i][1];
      if (by < 0) {
        aboveTop = true;
        continue;
      }
      if (by < this.rows && bx >= 0 && bx < this.cols) {
        this.grid[by][bx] = type;
      }
    }
    return { aboveTop };
  }

  /** Distance the piece can fall from its current position. */
  dropDistance(cells, x, y) {
    let distance = 0;
    while (!this.collides(cells, x, y + distance + 1)) distance++;
    return distance;
  }

  isRowFull(row) {
    const line = this.grid[row];
    for (let x = 0; x < this.cols; x++) {
      if (line[x] === null) return false;
    }
    return true;
  }

  fullRows() {
    const rows = [];
    for (let y = 0; y < this.rows; y++) {
      if (this.isRowFull(y)) rows.push(y);
    }
    return rows;
  }

  /** Removes the given rows and adds empty rows at the top. */
  clearRows(rows) {
    if (!rows.length) return 0;
    const remove = new Set(rows);
    const kept = this.grid.filter((_, index) => !remove.has(index));
    while (kept.length < this.rows) kept.unshift(Array(this.cols).fill(null));
    this.grid = kept;
    return rows.length;
  }

  countBlocks() {
    let count = 0;
    for (let y = 0; y < this.rows; y++) {
      for (let x = 0; x < this.cols; x++) {
        if (this.grid[y][x] !== null) count++;
      }
    }
    return count;
  }

  isEmpty() {
    return this.countBlocks() === 0;
  }
}
