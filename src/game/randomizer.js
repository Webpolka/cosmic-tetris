import { PIECE_TYPES } from './constants.js';

/**
 * Classic 7-Bag randomizer: every bag contains each tetromino exactly once in
 * random order. A fresh bag is shuffled when the queue runs dry.
 */
export class SevenBag {
  constructor(random = Math.random) {
    this.random = random;
    this.queue = [];
  }

  refill() {
    this.queue.push(...this.shuffle([...PIECE_TYPES]));
  }

  next() {
    if (this.queue.length === 0) this.refill();
    return this.queue.shift();
  }

  peek(offset = 0) {
    while (this.queue.length <= offset) this.refill();
    return this.queue[offset];
  }

  reset() {
    this.queue = [];
  }

  shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
}
