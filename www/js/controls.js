// ============ CONTROLS ============
const input = { steer:0, kheencha:false, dheel:false };
function bindHold(id, set) {
  const el = document.getElementById(id);
  const on = e => { e.preventDefault(); set(true); el.classList.add('active'); };
  const off = e => { e.preventDefault(); set(false); el.classList.remove('active'); };
  el.addEventListener('touchstart', on, {passive:false});
  el.addEventListener('touchend', off);
  el.addEventListener('touchcancel', off);
  el.addEventListener('mousedown', on);
  el.addEventListener('mouseup', off);
  el.addEventListener('mouseleave', off);
}
bindHold('btnKheencha', v => input.kheencha = v);
bindHold('btnDheel', v => input.dheel = v);
let steerId = null, steerX = 0;
const isUI = t => t.target.closest('button') || t.target.closest('.menu');
window.addEventListener('touchstart', e => {
  if (!window.state || state.mode !== 'playing') return;
  for (const t of e.changedTouches) {
    if (isUI(t)) continue;
    if (steerId === null) { steerId = t.identifier; steerX = t.clientX; }
  }
}, {passive:false});
window.addEventListener('touchmove', e => {
  for (const t of e.changedTouches) if (t.identifier === steerId) {
    input.steer = clamp((t.clientX-steerX)/110, -1, 1); e.preventDefault();
  }
}, {passive:false});
const steerEnd = e => {
  for (const t of e.changedTouches) if (t.identifier === steerId) {
    steerId = null; input.steer = 0;
  }
};
window.addEventListener('touchend', steerEnd);
window.addEventListener('touchcancel', steerEnd);
let mDown = false, mX = 0;
window.addEventListener('mousedown', e => {
  if (!isUI(e) && window.state && state.mode === 'playing') { mDown = true; mX = e.clientX; }
});
window.addEventListener('mousemove', e => { if (mDown) input.steer = clamp((e.clientX-mX)/110, -1, 1); });
window.addEventListener('mouseup', () => { mDown = false; input.steer = 0; });
