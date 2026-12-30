// ============ TOUCH ANALOG JOYSTICK & CONTROLS ============
const input = { steer: 0, pitch: 0, kheencha: false, dheel: false };

const joyZone = document.getElementById('joystickZone');
const joyBase = document.getElementById('joystickBase');
const joyKnob = document.getElementById('joystickKnob');

let joyActive = false;
let joyTouchId = null;
let joyCenterX = 0, joyCenterY = 0;
const JOY_RADIUS = 48;

function updateJoyCenter() {
  const rect = joyBase.getBoundingClientRect();
  joyCenterX = rect.left + rect.width / 2;
  joyCenterY = rect.top + rect.height / 2;
}

window.addEventListener('resize', updateJoyCenter);
setTimeout(updateJoyCenter, 500);

joyZone.addEventListener('touchstart', e => {
  e.preventDefault();
  updateJoyCenter();
  for (const t of e.changedTouches) {
    joyTouchId = t.identifier;
    joyActive = true;
    handleJoyMove(t.clientX, t.clientY);
    break;
  }
}, { passive: false });

window.addEventListener('touchmove', e => {
  if (!joyActive) return;
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      handleJoyMove(t.clientX, t.clientY);
      e.preventDefault();
      break;
    }
  }
}, { passive: false });

function handleJoyMove(x, y) {
  const dx = x - joyCenterX;
  const dy = y - joyCenterY;
  const dist = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx);
  const clampedDist = Math.min(dist, JOY_RADIUS);

  const knobX = Math.cos(angle) * clampedDist;
  const knobY = Math.sin(angle) * clampedDist;
  joyKnob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;

  // Horizontal Steer (-1 to 1)
  input.steer = knobX / JOY_RADIUS;
  // Vertical Pitch
  input.pitch = knobY / JOY_RADIUS;
}

const resetJoy = e => {
  for (const t of e.changedTouches) {
    if (t.identifier === joyTouchId) {
      joyActive = false;
      joyTouchId = null;
      input.steer = 0;
      input.pitch = 0;
      joyKnob.style.transform = 'translate(-50%, -50%)';
      break;
    }
  }
};

window.addEventListener('touchend', resetJoy);
window.addEventListener('touchcancel', resetJoy);

// Action Buttons
function bindHold(id, onAction) {
  const btn = document.getElementById(id);
  const start = e => { e.preventDefault(); onAction(true); btn.classList.add('active'); };
  const end = e => { e.preventDefault(); onAction(false); btn.classList.remove('active'); };
  btn.addEventListener('touchstart', start, { passive: false });
  btn.addEventListener('touchend', end);
  btn.addEventListener('touchcancel', end);
  btn.addEventListener('mousedown', start);
  btn.addEventListener('mouseup', end);
  btn.addEventListener('mouseleave', end);
}

bindHold('btnKheencha', v => {
  input.kheencha = v;
  if (v) SFX.kheencha();
});

bindHold('btnDheel', v => {
  input.dheel = v;
  if (v) SFX.dheel();
});
