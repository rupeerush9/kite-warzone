// ============ KITE WARZONE — LANDSCAPE 3D DEPTH ENGINE ============
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let W, H;

function resize() {
  W = window.innerWidth;
  H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// AR Camera
const video = document.getElementById('cameraFeed');
let cameraOn = false;
async function initCam() {
  try {
    const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    video.srcObject = s; await video.play(); cameraOn = true;
  } catch(e) { cameraOn = false; video.style.display = 'none'; }
}

document.getElementById('btnToggleCam').onclick = () => {
  cameraOn = !cameraOn;
  video.style.display = cameraOn ? 'block' : 'none';
  if (cameraOn && !video.srcObject) initCam();
};

document.getElementById('btnToggleSound').onclick = () => {
  soundOn = !soundOn;
  document.getElementById('btnToggleSound').textContent = soundOn ? '🔊 Sound' : '🔇 Muted';
};

// Photorealistic Landscape Sky
function drawRealisticSky(dt) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#10375c');
  g.addColorStop(0.45, '#1e5f74');
  g.addColorStop(0.8, '#f39c12');
  g.addColorStop(1, '#e74c3c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Distant Sun
  const sunX = W * 0.8, sunY = H * 0.25;
  const rad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 100);
  rad.addColorStop(0, 'rgba(255,241,118,0.9)');
  rad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 100, 0, Math.PI * 2);
  ctx.fill();
}

// State
window.state = { mode: 'menu', cuts: 0, practice: false };
let player = null, enemies = [], spawnTimer = 2, slowMo = 0, sparks = [];
const wind = { angle: 0, speed: 0.6, target: 0.6, t: 0 };

function updateWind(dt) {
  wind.t += dt;
  if (wind.t > 3.5) {
    wind.t = 0;
    wind.target = 0.4 + Math.random() * 0.8;
    wind.angle = (Math.random() - 0.5) * 0.8;
  }
  wind.speed += (wind.target - wind.speed) * dt * 0.6;
}

// ---------- Kite Class with 3D Depth & Clamping ----------
class Kite {
  constructor(o) {
    Object.assign(this, o);
    this.vx = 0; this.vy = 0;
    this.stringLength = 350; // Initial distance in pixels
    this.tension = 0.8;
    this.alive = true;
    this.angle = 0;
    this.flutter = Math.random() * 10;
    this.manjaHp = 100 * (this.manja?.durability || 1.0);
    this.kheenching = false;
    this.dheeling = false;
    this.steer = 0;
    this.tail = Array.from({ length: 7 }, () => ({ x: this.x, y: this.y }));
    this.aiT = 0; this.aiTargetX = this.x; this.aiTargetY = this.y;
  }

  // 3D Perspective Scaling: Dheel = Door (Chhota), Kheencha = Paas (Bada)
  getScale() {
    // stringLength 150px (Super close) -> Scale 2.4x
    // stringLength 1800px (Super far away) -> Scale 0.4x
    const minL = 150, maxL = 1600;
    const depth = clamp((this.stringLength - minL) / (maxL - minL), 0, 1);
    const perspective = 2.4 * (1 - depth * 0.82);
    return Math.min(W, H) * 0.12 * perspective;
  }

  update(dt) {
    this.flutter += dt * 8;
    const currentSize = this.getScale();

    if (!this.alive) {
      this.vy += 350 * dt;
      this.x += Math.sin(this.flutter * 2) * 40 * dt;
      this.y += this.vy * dt;
      this.angle += 3 * dt;
      // Clamp bottom
      this.y = Math.min(H + 100, this.y);
      return;
    }

    const S = this.def;

    // Dheel and Kheencha logic
    if (this.dheeling) {
      // Dheel = door jana (string length badhegi, patang choti hogi)
      this.stringLength = Math.min(1600, this.stringLength + 320 * dt);
    }
    if (this.kheenching) {
      // Kheencha = paas aana (string length ghategi, patang badi hogi)
      this.stringLength = Math.max(140, this.stringLength - 340 * dt);
    }

    // Aerodynamics
    let fx = Math.cos(wind.angle) * wind.speed * 240;
    let fy = -S.lift * 260;
    fy += 200; // gravity
    fx += this.steer * 420 * S.speed;

    if (this.kheenching) fy -= 350 * S.speed;
    if (this.dheeling) fy += 120;

    fx -= this.vx * 1.5;
    fy -= this.vy * 1.5;

    this.vx += fx * dt;
    this.vy += fy * dt;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 🛑 SCREEN BOUNDARY CLAMPING: KITE KABHI SCREEN SE BAHAR NAHI JAYEGI!
    const margin = currentSize * 0.9;
    this.x = clamp(this.x, margin, W - margin);
    this.y = clamp(this.y, margin, H - 90);

    const targetAngle = (this.vx * 0.0025) + (this.steer * 0.45);
    this.angle += (targetAngle - this.angle) * Math.min(1, dt * 8);

    // Tail segments
    let px = this.x, py = this.y + currentSize * 0.8;
    for (const seg of this.tail) {
      seg.x += (px - seg.x) * dt * 12 + Math.sin(this.flutter) * 2;
      seg.y += (py - seg.y) * dt * 12 + 15 * dt;
      px = seg.x; py = seg.y;
    }
  }

  updateAI(dt, target) {
    if (!this.alive) return;
    this.aiT -= dt;
    if (this.aiT <= 0) {
      this.aiT = 1.0 + Math.random() * 1.8;
      if (target && target.alive && Math.random() < 0.6) {
        this.aiTargetX = target.x + (Math.random() - 0.5) * 70;
        this.aiTargetY = target.y + (Math.random() - 0.5) * 50;
      } else {
        this.aiTargetX = W * (0.2 + Math.random() * 0.6);
        this.aiTargetY = H * (0.15 + Math.random() * 0.4);
      }
    }
    const dx = this.aiTargetX - this.x;
    this.steer = clamp(dx / 120, -1, 1);
    this.kheenching = this.y > this.aiTargetY + 20;
    this.dheeling = this.y < this.aiTargetY - 20;
  }
}

// Drawing Kite with 3D Scale
function drawKite(k) {
  const s = k.getScale();
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);

  // Diamond Body
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.85, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.85, 0);
  ctx.closePath();
  ctx.fillStyle = k.def.color;
  ctx.fill();

  // Shading
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.85, 0);
  ctx.closePath();
  ctx.fill();

  // Bamboo Spine
  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = Math.max(2, s * 0.04);
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.02);
  ctx.lineTo(0, s * 1.02);
  ctx.stroke();

  // Curved Bamboo Kanni
  ctx.strokeStyle = '#faedcd';
  ctx.lineWidth = Math.max(1.8, s * 0.035);
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, 0);
  ctx.quadraticCurveTo(0, -s * 0.95, s * 0.85, 0);
  ctx.stroke();

  ctx.restore();

  // Tail
  if (k.tail.length > 0) {
    ctx.beginPath();
    ctx.moveTo(k.tail[0].x, k.tail[0].y);
    for (let i = 1; i < k.tail.length; i++) ctx.lineTo(k.tail[i].x, k.tail[i].y);
    ctx.strokeStyle = k.def.color;
    ctx.lineWidth = Math.max(3, s * 0.06);
    ctx.stroke();
  }

  // Name
  if (!k.isPlayer && k.alive) {
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd32a';
    ctx.fillText(k.name, k.x, k.y - s - 10);
  }
}

function drawString(k) {
  if (!k.alive) return;
  ctx.beginPath();
  ctx.moveTo(k.anchorX, k.anchorY);
  ctx.quadraticCurveTo((k.anchorX + k.x) / 2, (k.anchorY + k.y) / 2 + 30, k.x, k.y);
  ctx.strokeStyle = k.isPlayer ? '#ffffff' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = k.isPlayer ? 2.2 : 1.4;
  ctx.stroke();
}

// Pecha (Fight)
function checkFight(a, b, dt) {
  if (!a.alive || !b.alive) return;
  const hit = Math.hypot(a.x - b.x, a.y - b.y) < (a.getScale() + b.getScale()) * 0.6;
  if (!hit) return;

  b.manjaHp -= a.manja.sharpness * (a.kheenching ? 2 : 1) * 55 * dt;
  a.manjaHp -= b.manja.sharpness * (b.kheenching ? 2 : 1) * 55 * dt;

  if (Math.random() < 0.3) SFX.grind();

  sparks.push({
    x: (a.x + b.x) / 2, y: (a.y + b.y) / 2,
    vx: (Math.random() - 0.5) * 200, vy: (Math.random() - 0.5) * 200, life: 0.25
  });

  if (b.manjaHp <= 0) cutKite(b);
  else if (a.manjaHp <= 0) cutKite(a);
}

function cutKite(k) {
  k.alive = false;
  k.vy = -60;
  slowMo = 1.0;
  SFX.cutSnap();

  if (k.isPlayer) {
    showBanner('💔 TERI PATANG KAT GAYI!', '#ff4757');
    setTimeout(gameOver, 1600);
  } else {
    SFX.kaiPoChe();
    state.cuts++;
    store.coins += 100;
    saveStore();
    showBanner(`🔥 KAI PO CHE! ${k.name} ki kati! (+100 Coins)`, '#2ed573');
  }
}

function showBanner(t, c) {
  const b = document.getElementById('banner');
  b.textContent = t; b.style.color = c;
  b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), 1600);
}

// Game Controls
function spawnEnemy() {
  const kd = KITES[Math.floor(Math.random() * Math.min(KITES.length, 10 + state.cuts * 5))];
  const md = MANJAS[Math.floor(Math.random() * Math.min(MANJAS.length, 10 + state.cuts * 5))];
  enemies.push(new Kite({
    x: W * (0.2 + Math.random() * 0.6),
    y: H * 0.3,
    anchorX: W * (0.1 + Math.random() * 0.8),
    anchorY: H - 20,
    def: kd, manja: md, isPlayer: false,
    name: kd.name
  }));
}

function startGame(practice = false) {
  player = new Kite({
    x: W / 2, y: H * 0.45,
    anchorX: W / 2, anchorY: H - 20,
    def: getKite(store.equipKite), manja: getManja(store.equipManja),
    isPlayer: true, name: store.name
  });

  enemies = []; sparks = [];
  state.mode = 'playing'; state.cuts = 0; state.practice = practice;
  spawnTimer = 1.5;

  document.getElementById('hud').style.display = 'flex';
  document.getElementById('joystickZone').style.display = 'block';
  document.getElementById('actionButtons').style.display = 'flex';
}

function gameOver() {
  state.mode = 'gameover';
  document.getElementById('hud').style.display = 'none';
  document.getElementById('joystickZone').style.display = 'none';
  document.getElementById('actionButtons').style.display = 'none';

  if (state.cuts > store.bestCuts) store.bestCuts = state.cuts;
  saveStore();

  document.getElementById('goStats').innerHTML =
    `✂️ Cuts: <b>${state.cuts}</b> | 🪙 Kamaye: <b>${state.cuts * 100} Coins</b> | 🏆 Best: <b>${store.bestCuts}</b>`;
  document.getElementById('gameOverScreen').classList.add('open');
}

// Bindings
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnPlay').onclick = () => {
    store.name = document.getElementById('nameInput').value.trim() || 'Patangbaaz';
    saveStore();
    document.getElementById('mainMenu').classList.remove('open');
    startGame(false);
  };
  document.getElementById('btnPractice').onclick = () => {
    document.getElementById('mainMenu').classList.remove('open');
    startGame(true);
  };
  document.getElementById('btnRestart').onclick = () => {
    document.getElementById('gameOverScreen').classList.remove('open');
    startGame(state.practice);
  };
  document.getElementById('btnMenu').onclick = () => {
    document.getElementById('gameOverScreen').classList.remove('open');
    document.getElementById('mainMenu').classList.add('open');
    state.mode = 'menu';
  };
});

// Loop
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (slowMo > 0) { slowMo -= dt; dt *= 0.35; }

  if (!cameraOn) drawRealisticSky(dt);
  else ctx.clearRect(0, 0, W, H);

  updateWind(dt);

  if (state.mode === 'playing' && player) {
    player.steer = input.steer;
    player.kheenching = input.kheencha;
    player.dheeling = input.dheel;
    player.update(dt);

    if (!state.practice) {
      spawnTimer -= dt;
      if (spawnTimer <= 0 && enemies.filter(e => e.alive).length < 2) {
        spawnEnemy();
        spawnTimer = 5 + Math.random() * 4;
      }
    }

    for (const e of enemies) {
      e.updateAI(dt, player);
      e.update(dt);
      checkFight(player, e, dt);
    }
    enemies = enemies.filter(e => e.alive || e.y < H + 50);

    // Update HUD
    document.getElementById('cutCount').textContent = state.cuts;
    document.getElementById('coinCount').textContent = store.coins;
    document.getElementById('distCount').textContent = Math.round(player.stringLength / 10) + 'm';
    const hpPct = clamp(player.manjaHp / 100, 0, 1) * 100;
    document.getElementById('manjaFill').style.width = hpPct + '%';
    document.getElementById('windArrow').style.transform = `rotate(${wind.angle * 57}deg)`;
    document.getElementById('windSpeed').textContent = (wind.speed * 24).toFixed(0) + ' km/h';
  }

  for (const e of enemies) { drawString(e); drawKite(e); }
  if (player && state.mode === 'playing') { drawString(player); drawKite(player); }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.fillStyle = '#ffd32a';
    ctx.fillRect(s.x, s.y, 4, 4);
  }
}
requestAnimationFrame(loop);
