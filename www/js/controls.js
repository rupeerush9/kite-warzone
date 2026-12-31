/* Kite Warzone - Touch Controls Engine */
(function() {
  const InputControls = {
    joy: { x: 0, y: 0, active: false },
    dheel: false,
    kheencha: false
  };

  window.InputControls = InputControls;

  function initControls() {
    const zone = document.getElementById('joystick-zone');
    const knob = document.getElementById('joystick-knob');
    const base = document.getElementById('joystick-base');

    const btnDheel = document.getElementById('btn-dheel');
    const btnKheencha = document.getElementById('btn-kheencha');

    if (!zone || !knob || !base) return;

    let touchId = null;
    let baseRect = null;

    function handleJoyMove(clientX, clientY) {
      if (!baseRect) baseRect = base.getBoundingClientRect();
      const cx = baseRect.left + baseRect.width / 2;
      const cy = baseRect.top + baseRect.height / 2;

      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = 48;

      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      InputControls.joy.x = dx / maxR;
      InputControls.joy.y = dy / maxR;
      InputControls.joy.active = true;
    }

    function resetJoy() {
      touchId = null;
      knob.style.transform = `translate(0px, 0px)`;
      InputControls.joy.x = 0;
      InputControls.joy.y = 0;
      InputControls.joy.active = false;
    }

    zone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.changedTouches[0];
      touchId = t.identifier;
      baseRect = base.getBoundingClientRect();
      handleJoyMove(t.clientX, t.clientY);
    }, { passive: false });

    zone.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === touchId) {
          handleJoyMove(t.clientX, t.clientY);
          break;
        }
      }
    }, { passive: false });

    zone.addEventListener('touchend', (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === touchId) {
          resetJoy();
          break;
        }
      }
    });

    zone.addEventListener('touchcancel', resetJoy);

    // Dheel Buttons
    if (btnDheel) {
      btnDheel.addEventListener('touchcancel', () => { InputControls.dheel = false; });
      btnDheel.addEventListener('touchstart', (e) => { e.preventDefault(); InputControls.dheel = true; });
      btnDheel.addEventListener('touchend', (e) => { e.preventDefault(); InputControls.dheel = false; });
      btnDheel.addEventListener('mousedown', () => { InputControls.dheel = true; });
      btnDheel.addEventListener('mouseup', () => { InputControls.dheel = false; });
    }

    // Kheencha Buttons
    if (btnKheencha) {
      btnKheencha.addEventListener('touchcancel', () => { InputControls.kheencha = false; });
      btnKheencha.addEventListener('touchstart', (e) => { e.preventDefault(); InputControls.kheencha = true; });
      btnKheencha.addEventListener('touchend', (e) => { e.preventDefault(); InputControls.kheencha = false; });
      btnKheencha.addEventListener('mousedown', () => { InputControls.kheencha = true; });
      btnKheencha.addEventListener('mouseup', () => { InputControls.kheencha = false; });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initControls);
  } else {
    initControls();
  }
})();
