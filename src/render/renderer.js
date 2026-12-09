import {
  COLORS,
  COLS,
  GLOW_COLORS,
  HIDDEN_ROWS,
  TIMING,
  VISIBLE_ROWS,
} from '../game/constants.js';
import { getBounds, getCells } from '../game/pieces.js';

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

const spriteCache = new Map();

function buildBlockSprite(type, size, dpr) {
  const key = `${type}:${size}:${dpr}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const pad = Math.max(2, Math.round(size * 0.2));
  const total = size + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = total;
  canvas.height = total;
  const ctx = canvas.getContext('2d');
  const x = pad;
  const y = pad;
  const inset = Math.max(1, size * 0.045);
  const bx = x + inset;
  const by = y + inset;
  const bw = size - inset * 2;
  const bh = size - inset * 2;
  const radius = size * 0.16;

  const base = COLORS[type] || '#ffffff';

  ctx.save();
  ctx.shadowColor = GLOW_COLORS[type] || 'rgba(255,255,255,0.4)';
  ctx.shadowBlur = size * 0.45;
  roundRect(ctx, bx, by, bw, bh, radius);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.restore();

  const gloss = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
  gloss.addColorStop(0.42, 'rgba(255, 255, 255, 0.08)');
  gloss.addColorStop(0.55, 'rgba(0, 0, 0, 0.02)');
  gloss.addColorStop(1, 'rgba(2, 4, 16, 0.42)');
  roundRect(ctx, bx, by, bw, bh, radius);
  ctx.fillStyle = gloss;
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = Math.max(1, size * 0.028);
  roundRect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, radius);
  ctx.stroke();

  const highlight = ctx.createLinearGradient(bx, by, bx, by + bh * 0.55);
  highlight.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
  highlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
  roundRect(ctx, bx + bw * 0.14, by + bh * 0.1, bw * 0.72, bh * 0.3, radius * 0.7);
  ctx.fillStyle = highlight;
  ctx.fill();

  const sprite = { canvas, pad, size };
  spriteCache.set(key, sprite);
  return sprite;
}

export class BoardRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;
    this.dpr = 1;
    this.cell = 30;
    this.offsetX = 0;
    this.offsetY = 0;
    this.background = null;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.dpr = dpr;
    this.cell = Math.min(width / COLS, height / VISIBLE_ROWS);
    this.offsetX = (width - this.cell * COLS) / 2;
    this.offsetY = (height - this.cell * VISIBLE_ROWS) / 2;
    this.background = this.buildBackground(width, height);
  }

  buildBackground(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    const cell = this.cell;
    const ox = this.offsetX;
    const oy = this.offsetY;

    const boardW = cell * COLS;
    const boardH = cell * VISIBLE_ROWS;

    const bg = ctx.createLinearGradient(ox, oy, ox, oy + boardH);
    bg.addColorStop(0, 'rgba(9, 14, 34, 0.82)');
    bg.addColorStop(0.55, 'rgba(6, 10, 26, 0.78)');
    bg.addColorStop(1, 'rgba(4, 7, 20, 0.9)');
    roundRect(ctx, ox, oy, boardW, boardH, Math.max(8, cell * 0.3));
    ctx.fillStyle = bg;
    ctx.fill();

    ctx.save();
    roundRect(ctx, ox, oy, boardW, boardH, Math.max(8, cell * 0.3));
    ctx.clip();

    ctx.strokeStyle = 'rgba(120, 160, 255, 0.075)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) {
      const px = Math.round(ox + x * cell) + 0.5;
      ctx.moveTo(px, oy);
      ctx.lineTo(px, oy + boardH);
    }
    for (let y = 1; y < VISIBLE_ROWS; y++) {
      const py = Math.round(oy + y * cell) + 0.5;
      ctx.moveTo(ox, py);
      ctx.lineTo(ox + boardW, py);
    }
    ctx.stroke();

    const vignette = ctx.createRadialGradient(
      ox + boardW / 2,
      oy + boardH * 0.42,
      boardW * 0.1,
      ox + boardW / 2,
      oy + boardH / 2,
      boardH * 0.75,
    );
    vignette.addColorStop(0, 'rgba(80, 120, 255, 0.05)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
    ctx.fillStyle = vignette;
    ctx.fillRect(ox, oy, boardW, boardH);
    ctx.restore();

    ctx.strokeStyle = 'rgba(130, 190, 255, 0.24)';
    ctx.lineWidth = Math.max(1, this.dpr);
    roundRect(ctx, ox + 0.5, oy + 0.5, boardW - 1, boardH - 1, Math.max(8, cell * 0.3));
    ctx.stroke();

    return canvas;
  }

  drawBlock(x, y, type, alpha = 1, size = this.cell) {
    const px = this.offsetX + x * this.cell;
    const py = this.offsetY + y * this.cell;
    const sprite = buildBlockSprite(type, Math.round(size), this.dpr);
    const ctx = this.ctx;
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      sprite.canvas,
      px - sprite.pad,
      py - sprite.pad,
      sprite.canvas.width,
      sprite.canvas.height,
    );
    ctx.globalAlpha = 1;
  }

  drawGhost(piece, ghostY) {
    const ctx = this.ctx;
    const size = this.cell;
    const cells = getCells(piece.type, piece.rotation);
    const color = COLORS[piece.type];
    ctx.save();
    for (const [cx, cy] of cells) {
      const boardY = piece.y + cy;
      const viewY = boardY - HIDDEN_ROWS;
      if (boardY < HIDDEN_ROWS) continue;
      const px = this.offsetX + (piece.x + cx) * size;
      const py = this.offsetY + (viewY + (ghostY - piece.y)) * size;
      const inset = Math.max(2, size * 0.12);
      roundRect(ctx, px + inset, py + inset, size - inset * 2, size - inset * 2, size * 0.14);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = Math.max(1.5, size * 0.06);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  draw(now = 0) {
    const ctx = this.ctx;
    const engine = this.engine;
    const cell = this.cell;
    const board = engine.board;

    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (this.background) ctx.drawImage(this.background, 0, 0);

    const clearing = engine.phase === 'clearing' ? new Set(engine.clearRows) : null;
    const size = Math.round(cell);

    for (let row = HIDDEN_ROWS; row < board.rows; row++) {
      const viewY = row - HIDDEN_ROWS;
      const line = board.grid[row];
      for (let x = 0; x < board.cols; x++) {
        const type = line[x];
        if (!type) continue;
        if (clearing && clearing.has(row)) continue;
        this.drawBlock(x, viewY, type, 1, size);
      }
    }

    if (engine.current && engine.state !== 'gameover' && engine.phase === 'falling') {
      const ghostY = engine.getGhostY();
      if (ghostY !== engine.current.y) this.drawGhost(engine.current, ghostY);

      const cells = getCells(engine.current.type, engine.current.rotation);
      for (const [cx, cy] of cells) {
        const boardY = engine.current.y + cy;
        if (boardY < HIDDEN_ROWS) continue;
        this.drawBlock(engine.current.x + cx, boardY - HIDDEN_ROWS, engine.current.type, 1, size);
      }
    }

    if (clearing) {
      const progress = Math.min(1, engine.clearTimer / TIMING.clearAnimation);
      const fade = 1 - progress;
      for (const row of engine.clearRows) {
        const viewY = row - HIDDEN_ROWS;
        if (viewY < 0) continue;
        const y = this.offsetY + viewY * cell + cell * progress * 0.25;
        const h = cell * (1 - progress * 0.5);
        const pad = this.offsetX;
        const w = COLS * cell;
        const grad = ctx.createLinearGradient(pad, y, pad + w, y);
        grad.addColorStop(0, `rgba(120, 220, 255, 0)`);
        grad.addColorStop(0.2, `rgba(180, 240, 255, ${0.85 * fade})`);
        grad.addColorStop(0.5, `rgba(255, 255, 255, ${0.95 * fade})`);
        grad.addColorStop(0.8, `rgba(180, 240, 255, ${0.85 * fade})`);
        grad.addColorStop(1, `rgba(120, 220, 255, 0)`);
        ctx.fillStyle = grad;
        roundRect(ctx, pad, y, w, h, cell * 0.2);
        ctx.fill();
      }
    }
  }
}

export class PreviewRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.width = width;
    this.height = height;
  }

  draw(type) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    if (!type) return;

    const bounds = getBounds(type, 0);
    const cells = getCells(type, 0);
    const cell = Math.min(
      (this.width * 0.78) / bounds.width,
      (this.height * 0.82) / bounds.height,
      this.width / 4.2,
    );
    const originX = (this.width - bounds.width * cell) / 2;
    const originY = (this.height - bounds.height * cell) / 2;

    for (const [cx, cy] of cells) {
      const px = originX + (cx - bounds.minX) * cell;
      const py = originY + (cy - bounds.minY) * cell;
      const sprite = buildBlockSprite(type, Math.round(cell), this.dpr);
      ctx.drawImage(
        sprite.canvas,
        px - (sprite.pad * cell) / sprite.size,
        py - (sprite.pad * cell) / sprite.size,
        (sprite.canvas.width * cell) / sprite.size,
        (sprite.canvas.height * cell) / sprite.size,
      );
    }
  }
}
