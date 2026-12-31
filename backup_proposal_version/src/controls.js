// Input controller: WASD + Arrow keys on laptop, virtual joystick on touch devices,
// and drag-to-orbit camera.

export class InputController {
  constructor(canvas, joystickZone, joystickKnob) {
    this.canvas = canvas;
    this.joystickZone = joystickZone;
    this.joystickKnob = joystickKnob;

    this.keys = new Set();
    this.joyVec = { x: 0, y: 0 };
    this.cameraYaw = Math.PI; // looking from dock toward island
    this.cameraPitch = 0.38;
    this.enabled = true;

    this.isTouchDevice =
      'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900;

    if (this.isTouchDevice && this.joystickZone) {
      this.joystickZone.classList.remove('hidden');
    }

    this._joyTouchId = null;
    this._joyOrigin = { x: 0, y: 0 };
    this._orbitPointerId = null;
    this._lastOrbit = { x: 0, y: 0 };

    this._bindEvents();
  }

  setEnabled(val) {
    this.enabled = val;
    if (!val) {
      this.joyVec.x = 0;
      this.joyVec.y = 0;
      this._resetKnob();
    }
  }

  getMoveInput() {
    if (!this.enabled) return { x: 0, z: 0 };

    let x = this.joyVec.x;
    let z = this.joyVec.y;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z += 1;

    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z };
  }

  _resetKnob() {
    if (this.joystickKnob) {
      this.joystickKnob.style.transform = 'translate(0px, 0px)';
    }
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
    });

    // Virtual joystick
    if (this.joystickZone) {
      const maxRadius = 38;
      this.joystickZone.addEventListener(
        'touchstart',
        (e) => {
          if (e.changedTouches.length === 0) return;
          e.preventDefault();
          const t = e.changedTouches[0];
          const rect = this.joystickZone.getBoundingClientRect();
          this._joyTouchId = t.identifier;
          this._joyOrigin = {
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          };
        },
        { passive: false }
      );

      this.joystickZone.addEventListener(
        'touchmove',
        (e) => {
          if (this._joyTouchId === null) return;
          for (const t of e.changedTouches) {
            if (t.identifier !== this._joyTouchId) continue;
            e.preventDefault();
            let dx = t.clientX - this._joyOrigin.x;
            let dy = t.clientY - this._joyOrigin.y;
            const dist = Math.hypot(dx, dy);
            if (dist > maxRadius) {
              dx = (dx / dist) * maxRadius;
              dy = (dy / dist) * maxRadius;
            }
            this.joyVec.x = dx / maxRadius;
            this.joyVec.y = dy / maxRadius;
            if (this.joystickKnob) {
              this.joystickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
            }
          }
        },
        { passive: false }
      );

      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this._joyTouchId) {
            this._joyTouchId = null;
            this.joyVec.x = 0;
            this.joyVec.y = 0;
            this._resetKnob();
          }
        }
      };
      this.joystickZone.addEventListener('touchend', endJoy);
      this.joystickZone.addEventListener('touchcancel', endJoy);
    }

    // Drag to orbit camera (mouse or touch on canvas)
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      this._orbitPointerId = e.pointerId;
      this._lastOrbit = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.enabled || e.pointerId !== this._orbitPointerId) return;
      const dx = e.clientX - this._lastOrbit.x;
      const dy = e.clientY - this._lastOrbit.y;
      this._lastOrbit = { x: e.clientX, y: e.clientY };

      this.cameraYaw -= dx * 0.0065;
      this.cameraPitch = Math.max(0.18, Math.min(0.85, this.cameraPitch + dy * 0.0045));
    });

    const endOrbit = (e) => {
      if (e.pointerId === this._orbitPointerId) {
        this._orbitPointerId = null;
      }
    };
    window.addEventListener('pointerup', endOrbit);
    window.addEventListener('pointercancel', endOrbit);
  }
}
