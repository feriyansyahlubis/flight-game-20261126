// Keyboard (and click-to-start) input for the flight game.
// Meridian Ridge Run — original code, written for this entry.

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set(); // edge-triggered, consumed by the game each frame
    this.onFirstGesture = null;
    this._gestureFired = false;
  }

  attach(target) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
      this._gesture();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    if (target) {
      target.addEventListener('pointerdown', () => this._gesture());
    }
  }

  _gesture() {
    if (!this._gestureFired) {
      this._gestureFired = true;
      if (this.onFirstGesture) this.onFirstGesture();
    }
  }

  down(code) {
    return this.keys.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }

  // Flight axes, -1..1. Arrow keys and WASD both work.
  // pitch: positive pulls the nose up. roll: positive banks right.
  axes() {
    let pitch = 0;
    if (this.down('ArrowDown') || this.down('KeyS')) pitch -= 1;
    if (this.down('ArrowUp') || this.down('KeyW')) pitch += 1;
    let roll = 0;
    if (this.down('ArrowLeft') || this.down('KeyA')) roll -= 1;
    if (this.down('ArrowRight') || this.down('KeyD')) roll += 1;
    let throttle = 0;
    if (this.down('ShiftLeft') || this.down('ShiftRight') || this.down('Equal')) throttle += 1;
    if (this.down('ControlLeft') || this.down('ControlRight') || this.down('Minus')) throttle -= 1;
    return { pitch, roll, throttle };
  }
}
