// www/js/controls.js - Floating Analog Joystick & Action Buttons
class GameControls {
  constructor() {
    this.steer = 0; // -1 to +1
    this.pitch = 0; // -1 to +1
    this.isDheel = false;
    this.isKheencha = false;

    this.touchId = null;
    this.baseX = 0;
    this.baseY = 0;
    this.maxRadius = 45;

    this.init();
  }

  init() {
    document.addEventListener('DOMContentLoaded', () => {
      this.bindJoystick();
      this.bindActionButtons();
    });
  }

  bindJoystick() {
    const container = document.getElementById('joystick-container');
    const thumb = document.getElementById('joystick-thumb');
    if (!container || !thumb) return;

    const handleStart = (clientX, clientY, id) => {
      this.touchId = id;
      const rect = container.getBoundingClientRect();
      this.baseX = rect.left + rect.width / 2;
      this.baseY = rect.top + rect.height / 2;
      this.updateJoystick(clientX, clientY, thumb);
    };

    const handleMove = (clientX, clientY) => {
      this.updateJoystick(clientX, clientY, thumb);
    };

    const handleEnd = () => {
      this.touchId = null;
      this.steer = 0;
      this.pitch = 0;
      thumb.style.transform = `translate(0px, 0px)`;
    };

    container.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      handleStart(t.clientX, t.clientY, t.identifier);
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (this.touchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.touchId) {
          handleMove(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
          break;
        }
      }
    }, { passive: false });

    window.addEventListener('touchend', (e) => {
      if (this.touchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.touchId) {
          handleEnd();
          break;
        }
      }
    });
  }

  updateJoystick(cx, cy, thumb) {
    let dx = cx - this.baseX;
    let dy = cy - this.baseY;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist > this.maxRadius) {
      dx = (dx / dist) * this.maxRadius;
      dy = (dy / dist) * this.maxRadius;
    }

    thumb.style.transform = `translate(${dx}px, ${dy}px)`;
    this.steer = dx / this.maxRadius;
    this.pitch = dy / this.maxRadius;
  }

  bindActionButtons() {
    const btnDheel = document.getElementById('btn-dheel');
    const btnKheencha = document.getElementById('btn-kheencha');

    if (btnDheel) {
      btnDheel.addEventListener('touchstart', (e) => { e.preventDefault(); this.isDheel = true; });
      btnDheel.addEventListener('touchend', () => { this.isDheel = false; });
      btnDheel.addEventListener('mousedown', () => { this.isDheel = true; });
      btnDheel.addEventListener('mouseup', () => { this.isDheel = false; });
    }

    if (btnKheencha) {
      btnKheencha.addEventListener('touchstart', (e) => { e.preventDefault(); this.isKheencha = true; });
      btnKheencha.addEventListener('touchend', () => { this.isKheencha = false; });
      btnKheencha.addEventListener('mousedown', () => { this.isKheencha = true; });
      btnKheencha.addEventListener('mouseup', () => { this.isKheencha = false; });
    }
  }
}

window.gameControls = new GameControls();
