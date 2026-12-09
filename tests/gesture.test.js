import { describe, expect, it, vi } from 'vitest';
import { GestureRecognizer } from '../src/input/gesture.js';

function handlers() {
  return {
    move: vi.fn(),
    softDrop: vi.fn(),
    hardDrop: vi.fn(),
    hold: vi.fn(),
    rotate: vi.fn(),
  };
}

describe('GestureRecognizer', () => {
  it('treats a short tap as a rotation', () => {
    const h = handlers();
    const g = new GestureRecognizer(h);
    g.start({ pointerId: 1, x: 10, y: 10, time: 0 });
    g.end({ pointerId: 1, x: 12, y: 11, time: 90 });
    expect(h.rotate).toHaveBeenCalledTimes(1);
    expect(h.move).not.toHaveBeenCalled();
  });

  it('moves one cell per comfortable horizontal step', () => {
    const h = handlers();
    const g = new GestureRecognizer(h, { horizontalStep: 20, getStepPx: () => 20 });
    g.start({ pointerId: 1, x: 0, y: 0, time: 0 });
    g.move({ pointerId: 1, x: 45, y: 0, time: 80 });
    expect(h.move).toHaveBeenCalledTimes(2);
    expect(h.move).toHaveBeenNthCalledWith(1, 1);
    expect(h.move).toHaveBeenNthCalledWith(2, 1);
    g.end({ pointerId: 1, x: 45, y: 0, time: 90 });
  });

  it('ignores small horizontal movement', () => {
    const h = handlers();
    const g = new GestureRecognizer(h, { horizontalStep: 20, getStepPx: () => 20 });
    g.start({ pointerId: 1, x: 0, y: 0, time: 0 });
    g.move({ pointerId: 1, x: 5, y: 0, time: 50 });
    g.end({ pointerId: 1, x: 5, y: 0, time: 60 });
    expect(h.move).not.toHaveBeenCalled();
    expect(h.rotate).toHaveBeenCalledTimes(1);
  });

  it('triggers HOLD exactly once for an upward swipe', () => {
    const h = handlers();
    const g = new GestureRecognizer(h);
    g.start({ pointerId: 1, x: 0, y: 100, time: 0 });
    g.move({ pointerId: 1, x: 2, y: 60, time: 120 });
    g.move({ pointerId: 1, x: 2, y: 30, time: 180 });
    g.end({ pointerId: 1, x: 2, y: 30, time: 200 });
    expect(h.hold).toHaveBeenCalledTimes(1);
    expect(h.hardDrop).not.toHaveBeenCalled();
  });

  it('enables Soft Drop for a slow downward swipe', () => {
    const h = handlers();
    const g = new GestureRecognizer(h);
    g.start({ pointerId: 1, x: 0, y: 0, time: 0 });
    g.move({ pointerId: 1, x: 0, y: 30, time: 250 });
    expect(h.softDrop).toHaveBeenCalledWith(true);
    g.end({ pointerId: 1, x: 0, y: 30, time: 280 });
    expect(h.softDrop).toHaveBeenLastCalledWith(false);
    expect(h.hardDrop).not.toHaveBeenCalled();
  });

  it('triggers Hard Drop for a fast strong downward swipe', () => {
    const h = handlers();
    const g = new GestureRecognizer(h);
    g.start({ pointerId: 1, x: 0, y: 0, time: 0 });
    g.move({ pointerId: 1, x: 0, y: 80, time: 120 });
    expect(h.hardDrop).toHaveBeenCalledTimes(1);
    g.end({ pointerId: 1, x: 0, y: 80, time: 130 });
  });

  it('cancels Soft Drop without side effects', () => {
    const h = handlers();
    const g = new GestureRecognizer(h);
    g.start({ pointerId: 1, x: 0, y: 0, time: 0 });
    g.move({ pointerId: 1, x: 0, y: 30, time: 120 });
    g.cancel();
    expect(h.softDrop).toHaveBeenLastCalledWith(false);
    expect(h.hardDrop).not.toHaveBeenCalled();
    expect(h.hold).not.toHaveBeenCalled();
  });

  it('ignores a second pointer while one gesture is active', () => {
    const h = handlers();
    const g = new GestureRecognizer(h);
    expect(g.start({ pointerId: 1, x: 0, y: 0, time: 0 })).toBe(true);
    expect(g.start({ pointerId: 2, x: 5, y: 5, time: 10 })).toBe(false);
    expect(g.move({ pointerId: 2, x: 50, y: 0, time: 50 })).toBe(false);
    expect(h.move).not.toHaveBeenCalled();
  });

  it('does not trigger HOLD after the axis is locked horizontally', () => {
    const h = handlers();
    const g = new GestureRecognizer(h, { horizontalStep: 20, getStepPx: () => 20 });
    g.start({ pointerId: 1, x: 0, y: 0, time: 0 });
    g.move({ pointerId: 1, x: 40, y: 0, time: 60 });
    g.move({ pointerId: 1, x: 40, y: -40, time: 120 });
    g.end({ pointerId: 1, x: 40, y: -40, time: 130 });
    expect(h.hold).not.toHaveBeenCalled();
  });
});