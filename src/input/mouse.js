import { GestureRecognizer } from './gesture.js';

function isInteractiveTarget(target) {
  if (!target || typeof target.closest !== 'function') return false;
  return Boolean(
    target.closest(
      'button, input, textarea, select, option, a, [role="button"], [role="link"], [role="menuitem"], [contenteditable="true"], [data-no-gesture]',
    ),
  );
}

export class MouseControls {
  constructor(engine, boardCanvas, holdButton = null) {
    this.engine = engine;
    this.boardCanvas = boardCanvas;
    this.holdButton = holdButton;
    this.root = typeof document !== 'undefined' ? document : null;
    this.activePointerId = null;
    this.captureTarget = null;
    this._attached = false;
    this._handlers = null;

    this.recognizer = new GestureRecognizer(
      {
        move: (direction) => {
          if (this.engine.state === 'playing' && this.engine.phase === 'falling') {
            this.engine.move(direction);
          }
        },
        softDrop: (active) => {
          if (this.engine.state === 'playing') {
            this.engine.setSoftDrop(active, 'mouse');
          } else {
            this.engine.setSoftDrop(false, 'mouse');
          }
        },
        hardDrop: () => {
          // Mouse control intentionally never performs a Hard Drop.
        },
        hold: () => {
          if (this.engine.state === 'playing') this.engine.hold();
        },
        rotate: () => {
          if (this.engine.state === 'playing') this.engine.rotateCW();
        },
      },
      {
        axisLock: 6,
        horizontalStep: 14,
        holdDistance: 24,
        hardDropDistance: 48,
        hardDropVelocity: 0.5,
        hardDropEnabled: false,
        hardDropMaxDuration: 320,
        softDropDistance: 14,
        tapMaxMove: 8,
        tapMaxDuration: 260,
        getStepPx: () => {
          const width = this.boardCanvas?.clientWidth || 0;
          return Math.max(12, Math.min(20, width / 18));
        },
      },
    );

    this.attach();
  }

  get isTracking() {
    return this.recognizer.isTracking;
  }

  attach() {
    if (this._attached || !this.root) return;
    this._attached = true;

    const root = this.root;

    const onDown = (event) => {
      if (!this._attached) return;
      if (!event || event.button !== 0) return;
      if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      if (this.engine.state !== 'playing') return;
      if (isInteractiveTarget(event.target)) return;

      event.preventDefault();
      const started = this.recognizer.start({
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp || performance.now(),
      });
      if (!started) return;

      this.activePointerId = event.pointerId;
      const target = event.target instanceof Element ? event.target : null;
      this.captureTarget = target;
      if (target && typeof target.setPointerCapture === 'function') {
        try {
          target.setPointerCapture(event.pointerId);
        } catch (error) {
          /* ignore */
        }
      }
    };

    const onMove = (event) => {
      if (!this._attached) return;
      if (this.activePointerId !== event.pointerId) return;
      if (event.buttons !== 1) {
        this._finish(event, true);
        return;
      }
      event.preventDefault();
      this.recognizer.move({
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp || performance.now(),
      });
    };

    const onUp = (event) => {
      if (!this._attached) return;
      if (this.activePointerId !== event.pointerId) return;
      this._finish(event, false);
    };

    const onCancel = (event) => {
      if (!this._attached) return;
      if (this.activePointerId !== event.pointerId) return;
      this.recognizer.cancel();
      this.activePointerId = null;
      this.engine.setSoftDrop(false, 'mouse');
      this._releaseCapture(event.pointerId);
      this.captureTarget = null;
    };

    const onLostCapture = (event) => {
      if (!this._attached) return;
      if (this.activePointerId !== event.pointerId) return;
      this.recognizer.cancel();
      this.activePointerId = null;
      this.engine.setSoftDrop(false, 'mouse');
      this.captureTarget = null;
    };

    const onContextMenu = (event) => {
      if (isInteractiveTarget(event.target)) return;
      event.preventDefault();
    };

    const onBlur = () => this.reset();
    const onVisibility = () => {
      if (document.hidden) this.reset();
    };

    root.addEventListener('pointerdown', onDown, { capture: true, passive: false });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp, { passive: false });
    window.addEventListener('pointercancel', onCancel, { passive: false });
    document.addEventListener('lostpointercapture', onLostCapture, true);
    root.addEventListener('contextmenu', onContextMenu, { capture: true });
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);

    this._handlers = {
      root,
      onDown,
      onMove,
      onUp,
      onCancel,
      onLostCapture,
      onContextMenu,
      onBlur,
      onVisibility,
    };
  }

  detach() {
    if (!this._attached) return;
    this._attached = false;
    this.reset();
    const h = this._handlers;
    if (!h) return;
    h.root.removeEventListener('pointerdown', h.onDown, { capture: true });
    window.removeEventListener('pointermove', h.onMove);
    window.removeEventListener('pointerup', h.onUp);
    window.removeEventListener('pointercancel', h.onCancel);
    document.removeEventListener('lostpointercapture', h.onLostCapture, true);
    h.root.removeEventListener('contextmenu', h.onContextMenu, { capture: true });
    window.removeEventListener('blur', h.onBlur);
    document.removeEventListener('visibilitychange', h.onVisibility);
    this._handlers = null;
    this.captureTarget = null;
  }

  _finish(event, cancel) {
    if (cancel) {
      this.recognizer.cancel();
    } else {
      this.recognizer.end({
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp || performance.now(),
      });
    }
    this.activePointerId = null;
    this.engine.setSoftDrop(false, 'mouse');
    this._releaseCapture(event.pointerId);
    this.captureTarget = null;
  }

  _releaseCapture(pointerId) {
    const target = this.captureTarget;
    if (target?.hasPointerCapture?.(pointerId)) {
      try {
        target.releasePointerCapture(pointerId);
      } catch (error) {
        /* ignore */
      }
    }
  }

  reset() {
    this.activePointerId = null;
    this.captureTarget = null;
    this.recognizer.cancel();
    this.engine.setSoftDrop(false, 'mouse');
  }
}

export { MouseControls as MouseInput };
export { MouseControls as MouseGestureControls };
export { MouseControls as MouseGestures };
export { MouseControls as MouseController };
export default MouseControls;