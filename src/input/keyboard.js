import { TIMING } from '../game/constants.js';

const KEY_ACTIONS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowDown: 'down',
  ArrowUp: 'rotateCW',
  KeyX: 'rotateCW',
  KeyZ: 'rotateCCW',
  ControlLeft: 'rotateCCW',
  ControlRight: 'rotateCCW',
  Space: 'hardDrop',
  KeyC: 'hold',
  ShiftLeft: 'hold',
  ShiftRight: 'hold',
  Escape: 'pause',
  KeyP: 'pause',
};

function isTextInput(target) {
  if (!target || !target.tagName) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

/** The settings dialog is modal: game keys must not reach the engine. */
function isSettingsDialogOpen() {
  const overlay = document.getElementById('settings-overlay');
  return Boolean(overlay) && !overlay.hidden;
}

/** The New Game confirmation is modal too. Without this guard its Escape
 *  key would toggle pause (this listener runs before the UI handler), and
 *  arrows/space could reach the paused engine behind the dialog. */
function isNewGameDialogOpen() {
  const overlay = document.getElementById('newgame-overlay');
  return Boolean(overlay) && !overlay.hidden;
}

export class KeyboardInput {
  constructor(engine) {
    this.engine = engine;
    this.leftDown = false;
    this.rightDown = false;
    this.direction = 0;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.softDropDown = false;

    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.reset = this.reset.bind(this);
    this.attach();
  }

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.reset);
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.reset);
  }

  reset() {
    this.leftDown = false;
    this.rightDown = false;
    this.direction = 0;
    this.softDropDown = false;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.engine.setSoftDrop(false, 'keyboard');
  }

  onKeyDown(event) {
    if (isTextInput(event.target)) return;
    if (isSettingsDialogOpen()) return;
    if (isNewGameDialogOpen()) return;
    const action = KEY_ACTIONS[event.code];
    if (!action) return;

    // Let focused buttons handle Space/Enter themselves.
    const isButton = event.target && event.target.tagName === 'BUTTON';
    if (isButton && (event.code === 'Space' || event.code === 'Enter')) return;

    if (action !== 'pause' && this.engine.state !== 'playing') return;
    event.preventDefault();
    if (event.repeat) return;

    switch (action) {
      case 'left':
        this.leftDown = true;
        this.pressDirection(-1);
        break;
      case 'right':
        this.rightDown = true;
        this.pressDirection(1);
        break;
      case 'down':
        this.softDropDown = true;
        this.engine.setSoftDrop(true, 'keyboard');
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
        if (this.engine.levelUpActive) return;
        this.engine.togglePause();
        break;
      default:
        break;
    }
  }

  pressDirection(direction) {
    this.direction = direction;
    this.dasTimer = 0;
    this.arrTimer = 0;
    this.engine.move(direction);
  }

  onKeyUp(event) {
    const action = KEY_ACTIONS[event.code];
    if (!action) return;
    if (action === 'left') {
      this.leftDown = false;
      if (this.direction === -1) this.releaseDirection();
    } else if (action === 'right') {
      this.rightDown = false;
      if (this.direction === 1) this.releaseDirection();
    } else if (action === 'down') {
      this.softDropDown = false;
      this.engine.setSoftDrop(false, 'keyboard');
    }
  }

  releaseDirection() {
    if (this.leftDown) {
      this.direction = -1;
      this.dasTimer = 0;
      this.arrTimer = 0;
    } else if (this.rightDown) {
      this.direction = 1;
      this.dasTimer = 0;
      this.arrTimer = 0;
    } else {
      this.direction = 0;
      this.dasTimer = 0;
      this.arrTimer = 0;
    }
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
}
