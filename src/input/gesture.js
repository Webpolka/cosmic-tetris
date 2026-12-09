/**
 * Pure touch-gesture recognizer used by the mobile board controls.
 *
 * It only translates pointer events into game actions through the supplied
 * callbacks, so the recognition logic can be tested without a browser or a
 * live game engine.
 */

const DEFAULTS = Object.freeze({
  axisLock: 9,
  horizontalStep: 20,
  holdDistance: 28,
  hardDropDistance: 58,
  hardDropVelocity: 0.45,
  hardDropEnabled: true,
  hardDropMaxDuration: 360,
  softDropDistance: 16,
  tapMaxMove: 10,
  tapMaxDuration: 260,
  velocityWindow: 80,
});

export class GestureRecognizer {
  constructor(handlers = {}, options = {}) {
    this.handlers = {
      move: () => {},
      softDrop: () => {},
      hardDrop: () => {},
      hold: () => {},
      rotate: () => {},
      ...handlers,
    };
    this.options = { ...DEFAULTS, ...options };
    this._reset();
  }

  _reset() {
    this._gesture = null;
    this._softDropActive = false;
  }

  get isTracking() {
    return Boolean(this._gesture);
  }

  start({ pointerId, x, y, time }) {
    // A second finger never takes over an active gesture: this prevents two
    // inputs from fighting over the same piece.
    if (this._gesture) return false;
    this._gesture = {
      pointerId,
      startX: x,
      startY: y,
      lastX: x,
      lastY: y,
      axis: null,
      stepAnchor: x,
      holdTriggered: false,
      hardDropTriggered: false,
      softDropTriggered: false,
      softDropActivatedAt: null,
      totalMove: 0,
      samples: [{ x, y, time }],
      startedAt: time,
      lastTime: time,
    };
    return true;
  }

  move({ pointerId, x, y, time }) {
    const gesture = this._gesture;
    if (!gesture || gesture.pointerId !== pointerId) return false;

    gesture.lastX = x;
    gesture.lastY = y;
    gesture.totalMove = Math.max(gesture.totalMove, Math.hypot(x - gesture.startX, y - gesture.startY));
    gesture.samples.push({ x, y, time });
    if (gesture.samples.length > 8) gesture.samples.shift();

    const totalDx = x - gesture.startX;
    const totalDy = y - gesture.startY;

    // Decide the dominant axis once the finger has moved far enough.
    if (!gesture.axis) {
      const distance = Math.max(Math.abs(totalDx), Math.abs(totalDy));
      if (distance < this.options.axisLock) return false;
      gesture.axis = Math.abs(totalDx) >= Math.abs(totalDy) ? 'x' : 'y';
      gesture.stepAnchor = gesture.startX;
    }

    if (gesture.axis === 'x') {
      const step = this._stepSize();
      let delta = x - gesture.stepAnchor;
      let guard = 0;
      while (delta >= step && guard < 20) {
        this.handlers.move(1);
        gesture.stepAnchor += step;
        delta = x - gesture.stepAnchor;
        guard += 1;
      }
      while (delta <= -step && guard < 20) {
        this.handlers.move(-1);
        gesture.stepAnchor -= step;
        delta = x - gesture.stepAnchor;
        guard += 1;
      }
      if (this._softDropActive) {
        this._softDropActive = false;
        this.handlers.softDrop(false);
      }
      return true;
    }

    // Vertical gestures. A downward drag enables Soft Drop; a fast, long
    // downward flick escalates to a single Hard Drop.
    if (totalDy > this.options.softDropDistance && !gesture.holdTriggered) {
      if (!this._softDropActive) {
        this._softDropActive = true;
        gesture.softDropActivatedAt = time;
        this.handlers.softDrop(true);
      }
    } else if (totalDy <= this.options.softDropDistance && this._softDropActive) {
      gesture.softDropActivatedAt = null;
      this._softDropActive = false;
      this.handlers.softDrop(false);
    }

    if (totalDy <= -this.options.holdDistance && Math.abs(totalDx) < Math.abs(totalDy) * 1.15) {
      if (!gesture.holdTriggered && !gesture.hardDropTriggered) {
        gesture.holdTriggered = true;
        this._softDropActive = false;
        this.handlers.softDrop(false);
        this.handlers.hold();
      }
      return true;
    }

    const velocity = this._recentVelocity();
    const duration = time - gesture.startedAt;
    if (
      this.options.hardDropEnabled &&
      !gesture.hardDropTriggered &&
      !gesture.holdTriggered &&
      totalDy >= this.options.hardDropDistance &&
      velocity >= this.options.hardDropVelocity &&
      duration <= this.options.hardDropMaxDuration &&
      gesture.softDropActivatedAt !== null &&
      time - gesture.softDropActivatedAt <= 100
    ) {
      gesture.hardDropTriggered = true;
      this._softDropActive = false;
      this.handlers.softDrop(false);
      this.handlers.hardDrop();
    }

    return true;
  }

  end({ pointerId, x, y, time }) {
    const gesture = this._gesture;
    if (!gesture || gesture.pointerId !== pointerId) return false;

    const totalDx = x - gesture.startX;
    const totalDy = y - gesture.startY;
    const duration = time - gesture.startedAt;
    const moved = Math.hypot(totalDx, totalDy);

    if (gesture.axis === null && moved <= this.options.tapMaxMove && duration <= this.options.tapMaxDuration) {
      this.handlers.rotate();
    }

    // If a slow downward swipe never reached the Hard Drop threshold, finish
    // with one final evaluation at release. Mouse control disables this path
    // entirely; it may only run for inputs that explicitly allow Hard Drop.
    if (
      this.options.hardDropEnabled &&
      !gesture.hardDropTriggered &&
      !gesture.holdTriggered &&
      !this._softDropActive &&
      gesture.softDropActivatedAt !== null &&
      time - gesture.softDropActivatedAt <= 100 &&
      gesture.axis === 'y' &&
      totalDy >= this.options.hardDropDistance &&
      this._recentVelocity() >= this.options.hardDropVelocity * 0.8 &&
      duration <= this.options.hardDropMaxDuration + 80
    ) {
      gesture.hardDropTriggered = true;
      this._softDropActive = false;
      this.handlers.softDrop(false);
      this.handlers.hardDrop();
    }

    if (this._softDropActive) {
      this._softDropActive = false;
      this.handlers.softDrop(false);
    }

    this._reset();
    return true;
  }

  cancel() {
    if (!this._gesture) return false;
    if (this._softDropActive) {
      this._softDropActive = false;
      this.handlers.softDrop(false);
    }
    this._reset();
    return true;
  }

  _stepSize() {
    return Math.max(12, this.options.getStepPx?.() || this.options.horizontalStep);
  }

  _recentVelocity() {
    const gesture = this._gesture;
    if (!gesture || gesture.samples.length < 2) return 0;
    const now = gesture.samples[gesture.samples.length - 1];
    let oldest = gesture.samples[0];
    for (const sample of gesture.samples) {
      if (now.time - sample.time >= 40) oldest = sample;
    }
    const dt = now.time - oldest.time;
    if (dt < 16) return 0;
    return (now.y - oldest.y) / dt;
  }
}
