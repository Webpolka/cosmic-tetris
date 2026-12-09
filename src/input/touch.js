import { GestureRecognizer } from './gesture.js';

/**
 * Mobile controls: swipe gestures on the board plus one wide HOLD button.
 * Movement buttons have been intentionally removed.
 */
export class TouchControls {
  constructor(engine, boardCanvas, holdButton) {
    this.engine = engine;
    this.boardCanvas = boardCanvas;
    this.holdButton = holdButton;
    this.activePointerId = null;

    this.recognizer = new GestureRecognizer(
      {
        move: (direction) => {
          if (this.engine.state === 'playing' && this.engine.phase === 'falling') {
            this.engine.move(direction);
          }
        },
        softDrop: (active) => {
          if (this.engine.state === 'playing') {
            this.engine.setSoftDrop(active, 'touch');
          } else {
            this.engine.setSoftDrop(false, 'touch');
          }
        },
        hardDrop: () => {
          // Mobile swipe-down intentionally never performs a Hard Drop.
        },
        hold: () => {
          if (this.engine.state === 'playing') this.engine.hold();
        },
        rotate: () => {
          if (this.engine.state === 'playing') this.engine.rotateCW();
        },
      },
      {
        hardDropEnabled: false,
        getStepPx: () => {
          const width = this.boardCanvas?.clientWidth || 0;
          return Math.max(16, Math.min(26, width / 16));
        },
      },
    );

    this.bindHoldButton();
    this.bindGestures();
  }

  bindHoldButton() {
    const button = this.holdButton;
    if (!button) return;
    const press = (event) => {
      event.preventDefault();
      if (this.engine.state !== 'playing') return;
      button.classList.add('is-active');
      this.engine.hold();
      if (button.setPointerCapture) {
        try {
          button.setPointerCapture(event.pointerId);
        } catch (error) {
          /* ignore */
        }
      }
    };
    const release = (event) => {
      event.preventDefault();
      button.classList.remove('is-active');
      if (button.hasPointerCapture?.(event.pointerId)) {
        try {
          button.releasePointerCapture(event.pointerId);
        } catch (error) {
          /* ignore */
        }
      }
    };
    button.addEventListener('pointerdown', press, { passive: false });
    button.addEventListener('pointerup', release, { passive: false });
    button.addEventListener('pointercancel', release, { passive: false });
    button.addEventListener('lostpointercapture', release, { passive: false });
    button.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  bindGestures() {
    const canvas = this.boardCanvas;
    if (!canvas) return;

    canvas.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType === 'mouse') return;
        if (this.engine.state !== 'playing') return;
        event.preventDefault();
        const started = this.recognizer.start({
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          time: event.timeStamp || performance.now(),
        });
        if (!started) return;
        this.activePointerId = event.pointerId;
        if (canvas.setPointerCapture) {
          try {
            canvas.setPointerCapture(event.pointerId);
          } catch (error) {
            /* ignore */
          }
        }
      },
      { passive: false },
    );

    canvas.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'mouse') return;
        event.preventDefault();
        this.recognizer.move({
          pointerId: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          time: event.timeStamp || performance.now(),
        });
      },
      { passive: false },
    );

    const endGesture = (event) => {
      if (event.pointerType === 'mouse') return;
      if (this.activePointerId !== event.pointerId) return;
      this.recognizer.end({
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp || performance.now(),
      });
      this.activePointerId = null;
      if (canvas.hasPointerCapture?.(event.pointerId)) {
        try {
          canvas.releasePointerCapture(event.pointerId);
        } catch (error) {
          /* ignore */
        }
      }
    };

    canvas.addEventListener('pointerup', endGesture, { passive: false });
    canvas.addEventListener('pointercancel', (event) => {
      if (event.pointerType === 'mouse') return;
      if (this.activePointerId !== event.pointerId) return;
      this.recognizer.cancel();
      this.activePointerId = null;
      this.engine.setSoftDrop(false, 'touch');
    }, { passive: false });
    canvas.addEventListener('lostpointercapture', (event) => {
      if (this.activePointerId !== event.pointerId) return;
      this.recognizer.cancel();
      this.activePointerId = null;
      this.engine.setSoftDrop(false, 'touch');
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  reset() {
    this.activePointerId = null;
    this.recognizer.cancel();
    this.engine.setSoftDrop(false);
  }
}
