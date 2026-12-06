import { TIMING } from '../game/constants.js';

/**
 * Mobile controls: large on-screen buttons plus optional gestures on the board.
 * Buttons use their own DAS/ARR repeat loop for responsive movement.
 */
export class TouchControls {
  constructor(engine, boardCanvas, root) {
    this.engine = engine;
    this.boardCanvas = boardCanvas;
    this.root = root;
    this.direction = 0;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.activePointer = null;
    this.softDropPointer = null;

    this.bindButtons();
    this.bindGestures();
  }

  bindButtons() {
    if (!this.root) return;
    const buttons = this.root.querySelectorAll('[data-action]');
    buttons.forEach((button) => {
      const action = button.dataset.action;
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        if (button.setPointerCapture) {
          try {
            button.setPointerCapture(event.pointerId);
          } catch (error) {
            /* ignore */
          }
        }
        button.classList.add('is-active');
        this.handlePress(action);
      });
      const release = (event) => {
        event.preventDefault();
        button.classList.remove('is-active');
        this.handleRelease(action);
      };
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('lostpointercapture', release);
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    });
  }

  handlePress(action) {
    if (this.engine.state !== 'playing' && action !== 'pause') return;
    switch (action) {
      case 'left':
        this.direction = -1;
        this.dasTimer = 0;
        this.arrTimer = 0;
        this.engine.move(-1);
        break;
      case 'right':
        this.direction = 1;
        this.dasTimer = 0;
        this.arrTimer = 0;
        this.engine.move(1);
        break;
      case 'down':
        this.softDropPointer = true;
        this.engine.setSoftDrop(true);
        break;
      case 'rotateCW':
        this.engine.rotateCW();
        break;
      case 'rotateCCW':
        this.engine.rotateCCW();
        break;
      case 'hardDrop':
        this.engine.hardDrop();
        break;
      case 'hold':
        this.engine.hold();
        break;
      case 'pause':
        this.engine.togglePause();
        break;
      default:
        break;
    }
  }

  handleRelease(action) {
    if (action === 'left' || action === 'right') {
      if ((action === 'left' && this.direction === -1) || (action === 'right' && this.direction === 1)) {
        this.direction = 0;
        this.dasTimer = 0;
        this.arrTimer = 0;
      }
    } else if (action === 'down') {
      this.softDropPointer = false;
      this.engine.setSoftDrop(false);
    }
  }

  bindGestures() {
    const canvas = this.boardCanvas;
    if (!canvas) return;
    let gesture = null;

    canvas.addEventListener(
      'pointerdown',
      (event) => {
        if (event.pointerType === 'mouse') return;
        if (this.engine.state !== 'playing') return;
        event.preventDefault();
        if (gesture) return;
        gesture = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          lastX: event.clientX,
          lastY: event.clientY,
          moved: false,
          swiped: false,
          startedAt: performance.now(),
        };
        this.activePointer = gesture;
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
        if (!gesture || event.pointerId !== gesture.id) return;
        event.preventDefault();
        const threshold = Math.max(18, canvas.clientWidth / COLS_THRESHOLD);
        const dx = event.clientX - gesture.lastX;
        const dy = event.clientY - gesture.lastY;

        if (Math.abs(dx) > threshold) {
          const steps = Math.floor(Math.abs(dx) / threshold);
          const direction = Math.sign(dx);
          for (let i = 0; i < steps; i++) this.engine.move(direction);
          gesture.lastX += direction * threshold * steps;
          gesture.moved = true;
          gesture.swiped = true;
        }

        if (dy > threshold * 0.9) {
          this.engine.setSoftDrop(true);
          this.softDropPointer = true;
          gesture.lastY = event.clientY;
          gesture.moved = true;
        }
      },
      { passive: false },
    );

    const endGesture = (event) => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const duration = performance.now() - gesture.startedAt;
      const totalMove =
        Math.abs(event.clientX - gesture.startX) + Math.abs(event.clientY - gesture.startY);
      this.engine.setSoftDrop(false);
      this.softDropPointer = false;
      if (!gesture.moved && !gesture.swiped && duration < 280 && totalMove < 14) {
        this.engine.rotateCW();
      }
      gesture = null;
      this.activePointer = null;
    };

    canvas.addEventListener('pointerup', endGesture);
    canvas.addEventListener('pointercancel', endGesture);
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  update(dt) {
    if (this.direction === 0 || this.engine.state !== 'playing') return;
    if (this.engine.phase !== 'falling') return;
    this.dasTimer += dt;
    if (this.dasTimer < TIMING.das) return;
    this.arrTimer += dt;
    let guard = 0;
    while (this.arrTimer >= TIMING.arr && guard < 12) {
      guard += 1;
      this.arrTimer -= TIMING.arr;
      this.engine.move(this.direction);
    }
    if (this.arrTimer > TIMING.arr * 3) this.arrTimer = 0;
  }

  reset() {
    this.direction = 0;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.softDropPointer = false;
    this.engine.setSoftDrop(false);
  }
}

// Threshold divisor for horizontal swipe steps on the board canvas.
const COLS_THRESHOLD = 14;
