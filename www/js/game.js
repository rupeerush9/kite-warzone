// ============ KITE WARZONE — HD AR ENGINE ============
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

// ---------- Camera & Sky Mode ----------
const video = document.getElementById('cameraFeed');
let cameraOn = true;
let forceVirtualSky = false;

async function startCamera() {
  if (forceVirtualSky) {
    video.style.display = 'none';
    return;
  }
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false
      });
      video.srcObject = stream;
      await video.play();
      video.style.display = 'block';
      cameraOn = true;
    } else {
      throw new Error('No Camera');
    }
  } catch(e) {
    console.log('Camera error, fallback to virtual HD sky:', e);
    cameraOn = false;
    video.style.display = 'none';
  }
}

// Button to toggle camera / virtual sky
document.getElementById('btnToggleCamera').onclick = () => {
  forceVirtualSky = !forceVirtualSky;
  const btn = document.getElementById('btnToggleCamera');
  if (forceVirtualSky) {
    btn.textContent = '⛅ Sky: VIRTUAL';
    video.style.display = 'none';
    cameraOn = false;
  } else {
    btn.textContent = '📷 Camera: ON';
    startCamera();
  }
};

// ---------- Photorealistic Sky Background ----------
const birds = Array.from({ length: 5 }, () => ({
  x: Math.random() * 1000,
  y: 50 + Math.random() * 200,
  s: 1.5 + Math.random() * 1.5,
  vx: 30 + Math.random() * 40
}));

function drawRealisticSky(dt) {
  // Vibrant Evening / Day Sky Gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#1e3c72');
  grad.addColorStop(0.4, '#2a5298');
  grad.addColorStop(0.75, '#f39c12');
  grad.addColorStop(1, '#e74c3c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Realistic Sun with Glow
  const sunX = W * 0.75, sunY = H * 0.22;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 140);
  sunGlow.addColorStop(0, 'rgba(255, 242, 0, 0.9)');
  sunGlow.addColorStop(0.3, 'rgba(255, 177, 0, 0.4)');
  sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 140, 0, Math.PI * 2);
  ctx.fill();

  // Distant Flying Birds
  ctx.strokeStyle = 'rgba(30, 30, 30, 0.7)';
  ctx.lineWidth = 1.8;
  for (const b of birds) {
    b.x += b.vx * dt;
    if (b.x > W + 50) b.x = -50;
    ctx.beginPath();
    ctx.arc(b.x - 8 * b.s, b.y, 8 * b.s, Math.PI * 1.2, 0);
    ctx.arc(b.x + 8 * b.s, b.y, 8 * b.s, Math.PI, Math.PI * 1.8);
    ctx.stroke();
  }

  // Rooftop Silhouettes at bottom
  ctx.fillStyle = '#0a0f18';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 45);
  ctx.lineTo(W * 0.2, H - 45);
  ctx.lineTo(W * 0.2, H - 75);
  ctx.lineTo(W * 0.45, H - 75);
  ctx.lineTo(W * 0.45, H - 55);
  ctx.lineTo(W * 0.7, H - 55);
  ctx.lineTo(W * 0.7, H - 85);
  ctx.lineTo(W * 0.9, H - 85);
  ctx.lineTo(W * 0.9, H - 40);
  ctx.lineTo(W, H - 40);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
}

// ---------- Game State & Variables ----------
window.state = { mode: 'menu', cuts: 0, practice: false };
let player = null, enemies = [], spawnTimer = 2, slowMo = 0, sparks = [];
let firkiAngle = 0;

// ---------- Wind Physics ----------
const wind = { angle: 0, speed: 0.6, target: 0.6, t: 0 };
function updateWind(dt) {
  wind.t += dt;
  if (wind.t > 4) {
    wind.t = 0;
    wind.target = 0.4 + Math.random() * 0.9;
    wind.angle = (Math.random() - 0.5) * 1.0;
  }
  wind.speed += (wind.target - wind.speed) * dt * 0.5;
}

// ---------- HD Kite Class ----------
class Kite {
  constructor(o) {
    Object.assign(this, o);
    this.vx = 0; this.vy = 0;
    this.stringLength = Math.hypot(this.x - this.anchorX, this.y - this.anchorY) * 0.95;
    this.tension = 0; this.alive = true; this.angle = 0;
    this.flutter = Math.random() * 10;
    this.manjaHp = 100 * (this.manja?.durability || 1.0);
    this.kheenching = false; this.dheeling = false; this.steer = 0;
    
    // BADA REALISTIC SIZE: Screen width ka ~22%
    this.size = Math.min(W, H) * 0.16 * (this.def.lift || 1.0);
    this.tailSegments = Array.from({ length: 8 }, () => ({ x: this.x, y: this.y }));
    this.aiT = 0; this.aiTargetX = this.x; this.aiTargetY = this.y;
  }

  update(dt) {
    this.flutter += dt * 8;

    // Cut hone ke baad girna
    if (!this.alive) {
      this.vy += 450 * dt;
      this.vx *= (1 - 0.4 * dt);
      this.x += this.vx * dt + Math.sin(this.flutter * 2) * 50 * dt;
      this.y += this.vy * dt;
      this.angle += 3 * dt;
      return;
    }

    const S = this.def;
    const dx = this.x - this.anchorX, dy = this.y - this.anchorY;
    const dist = Math.hypot(dx, dy) || 1;
    this.tension = Math.max(0, Math.min(1, (dist - this.stringLength * 0.82) / (this.stringLength * 0.18)));

    // Aerodynamic Forces
    let fx = Math.cos(wind.angle) * wind.speed * 200;
    let fy = -S.lift * (140 + wind.speed * 280) * (0.35 + 0.65 * this.tension);
    fy += 320 * (1.05 - this.tension * 0.55); // Gravity pull

    fx += this.steer * 340 * S.speed;

    if (this.kheenching) {
      this.stringLength = Math.max(120, this.stringLength - 260 * dt);
      fy -= 420 * S.speed;
      fx += this.steer * 240;
      firkiAngle += dt * 15;
    }
    if (this.dheeling) {
      this.stringLength = Math.min(Math.max(W, H) * 1.5, this.stringLength + 300 * dt);
      fy += 110;
      firkiAngle -= dt * 15;
    }

    fx -= this.vx * (0.8 + S.stability * 0.6);
    fy -= this.vy * (0.8 + S.stability * 0.6);

    this.vx += fx * dt;
    this.vy += fy * dt;

    // String boundary
    let nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
    const rx = nx - this.anchorX, ry = ny - this.anchorY, rd = Math.hypot(rx, ry) || 1;
    if (rd > this.stringLength) {
      const s = this.stringLength / rd;
      nx = this.anchorX + rx * s;
      ny = this.anchorY + ry * s;
      const ux = rx / rd, uy = ry / rd;
      const vr = this.vx * ux + this.vy * uy;
      if (vr > 0) { this.vx -= vr * ux; this.vy -= vr * uy; }
    }
    this.x = nx; this.y = ny;

    const tA = Math.atan2(this.vy, this.vx) * 0.35 + this.steer * 0.5;
    this.angle += (tA - this.angle) * Math.min(1, dt * 9);

    // Tail (Poonch) Physics
    let prevX = this.x, prevY = this.y + this.size;
    for (const seg of this.tailSegments) {
      seg.x += (prevX - seg.x) * dt * 12 + Math.sin(this.flutter) * 3;
      seg.y += (prevY - seg.y) * dt * 12 + 20 * dt;
      prevX = seg.x; prevY = seg.y;
    }
  }

  updateAI(dt, target) {
    if (!this.alive) return;
    this.aiT -= dt;
    if (this.aiT <= 0) {
      this.aiT = 1.0 + Math.random() * 2.0;
      if (target && target.alive && Math.random() < 0.65) {
        this.aiTargetX = target.x + (Math.random() - 0.5) * 80;
        this.aiTargetY = target.y + (Math.random() - 0.5) * 60;
      } else {
        this.aiTargetX = W * (0.2 + Math.random() * 0.6);
        this.aiTargetY = H * (0.15 + Math.random() * 0.35);
      }
    }
    const dx = this.aiTargetX - this.x, dy = this.aiTargetY - this.y;
    this.steer = Math.max(-1, Math.min(1, dx / 150));
    this.kheenching = dy < -30;
    this.dheeling = dy > 50;
  }
}

// ---------- HD Drawing Functions ----------

// Realistic Diamond Fighter Kite with Bamboo Sticks & Shading
function drawRealisticKite(k) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.rotate(k.angle);

  const s = k.size;

  // 1. Kite Shadow
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.85, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.85, 0);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fill();

  // 2. Paper Texture / Gradient (Left & Right Wing)
  const pGradL = ctx.createLinearGradient(-s, 0, 0, 0);
  pGradL.addColorStop(0, k.def.color);
  pGradL.addColorStop(1, '#ffffff');

  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.85, 0);
  ctx.closePath();
  ctx.fillStyle = pGradL;
  ctx.fill();

  const pGradR = ctx.createLinearGradient(0, 0, s, 0);
  pGradR.addColorStop(0, '#ffffff');
  pGradR.addColorStop(1, k.def.color);

  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.85, 0);
  ctx.lineTo(0, s);
  ctx.closePath();
  ctx.fillStyle = pGradR;
  ctx.fill();

  // 3. Bamboo Spine (Seedha Thadda)
  ctx.strokeStyle = '#d4a373';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.02);
  ctx.lineTo(0, s * 1.02);
  ctx.stroke();

  // 4. Curved Bamboo Arc (Kanni)
  ctx.strokeStyle = '#faedcd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, 0);
  ctx.quadraticCurveTo(0, -s * 0.95, s * 0.85, 0);
  ctx.stroke();

  // 5. Border Lines
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.85, 0);
  ctx.lineTo(0, s);
  ctx.lineTo(-s * 0.85, 0);
  ctx.closePath();
  ctx.stroke();

  // 6. Bridle String (Saddiyan / Tawaal)
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.3);
  ctx.lineTo(0, s * 0.2);
  ctx.lineTo(0, s * 0.7);
  ctx.stroke();

  ctx.restore();

  // 7. Dynamic Fluttering Cloth Tail (Poonch)
  if (k.tailSegments.length > 0) {
    ctx.beginPath();
    ctx.moveTo(k.tailSegments[0].x, k.tailSegments[0].y);
    for (let i = 1; i < k.tailSegments.length; i++) {
      ctx.lineTo(k.tailSegments[i].x, k.tailSegments[i].y);
    }
    ctx.strokeStyle = k.def.color;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Name tag
  if (!k.isPlayer && k.alive) {
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd32a';
    ctx.fillText(k.name, k.x, k.y - k.size - 14);
  }
}

// Glowing Glass Manja (String)
function drawGlowingString(k) {
  if (!k.alive) return;
  const sag = (1 - k.tension) * 55 + 4;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(k.anchorX, k.anchorY);
  ctx.quadraticCurveTo((k.anchorX + k.x) / 2, (k.anchorY + k.y) / 2 + sag, k.x, k.y);

  if (k.isPlayer) {
    // Glass Powder Shine (Yellow/White glow)
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = '#ffd32a';
    ctx.shadowBlur = 8;
  } else {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.8;
  }
  ctx.stroke();
  ctx.restore();
}

// 3D Rotating Wooden Charkhi (Spool) at Bottom
function drawCharkhi() {
  if (!player || state.mode !== 'playing') return;
  ctx.save();
  ctx.translate(player.anchorX, player.anchorY);

  // Outer wooden frame
  ctx.fillStyle = '#8B4513';
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();

  // Wound Colored Manja thread
  ctx.fillStyle = player.def.color;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();

  // Spool rotating spokes
  ctx.rotate(firkiAngle);
  ctx.strokeStyle = '#D2691E';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.rotate(Math.PI / 4);
  }

  ctx.restore();
}

// Pecha (String Cutting)
function checkFight(a, b, dt) {
  if (!a.alive || !b.alive || a.tension < 0.15 || b.tension < 0.15) return;

  // Simple bounding check for intersection
  const hit = (Math.abs(a.x - b.x) < 55 && Math.abs(a.y - b.y) < 55);
  if (!hit) return;

  b.manjaHp -= (a.manja?.sharpness || 1.0) * (a.kheenching ? 2.0 : 1.0) * 60 * dt;
  a.manjaHp -= (b.manja?.sharpness || 1.0) * (b.kheenching ? 2.0 : 1.0) * 60 * dt;

  // Sparks
  sparks.push({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    vx: (Math.random() - 0.5) * 180,
    vy: (Math.random() - 0.5) * 180,
    life: 0.3
  });

  if (b.manjaHp <= 0) cutKite(b);
  else if (a.manjaHp <= 0) cutKite(a);
}

function cutKite(k) {
  k.alive = false;
  k.vx = (Math.random() - 0.5) * 160;
  k.vy = -80;
  slowMo = 1.0;

  if (k.isPlayer) {
    showBanner('💔 TERI PATANG KAT GAYI!', '#ff4757');
    setTimeout(gameOver, 1600);
  } else {
    state.cuts++;
    store.coins += 50;
    saveStore();
    showBanner('🔥 KAI PO CHE! ' + k.name + ' ki kati!', '#2ed573');
  }
}

function showBanner(text, color) {
  const b = document.getElementById('banner');
  b.textContent = text;
  b.style.color = color;
  b.classList.add('show');
  setTimeout(() => b.classList.remove('show'), 1500);
}

// ---------- Game Controls & Lifecycle ----------
function spawnEnemy() {
  const kd = KITES[Math.floor(Math.random() * KITES.length)];
  const md = MANJAS[Math.floor(Math.random() * MANJAS.length)];
  enemies.push(new Kite({
    x: W * (0.15 + Math.random() * 0.7),
    y: H * (0.15 + Math.random() * 0.25),
    anchorX: W * (0.1 + Math.random() * 0.8),
    anchorY: H - 90,
    def: kd,
    manja: md,
    isPlayer: false,
    name: ['Raju Toofan', 'Bunty Fighter', 'Sheru Don', 'Gabbar'][Math.floor(Math.random() * 4)]
  }));
}

function startGame(practice = false) {
  player = new Kite({
    x: W / 2,
    y: H * 0.4,
    anchorX: W / 2,
    anchorY: H - 90,
    def: getKite(store.equipKite) || KITES[0],
    manja: getManja(store.equipManja) || MANJAS[0],
    isPlayer: true,
    name: store.name || 'Player'
  });

  enemies = [];
  sparks = [];
  state.mode = 'playing';
  state.cuts = 0;
  state.practice = practice;
  spawnTimer = 1.5;

  document.getElementById('hud').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  startCamera();
}

function gameOver() {
  state.mode = 'gameover';
  document.getElementById('hud').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  if (state.cuts > store.bestCuts) store.bestCuts = state.cuts;
  saveStore();
  document.getElementById('goStats').innerHTML =
    `✂️ Patang Kati: <b>${state.cuts}</b><br>🪙 Coins Kamaye: <b>${state.cuts * 50}</b><br>🏆 Best Record: <b>${store.bestCuts}</b>`;
  document.getElementById('gameOverScreen').classList.add('open');
}

// Menu Click Bindings (Guaranteed Execution)
window.addEventListener('DOMContentLoaded', () => {
  document.getElementById('btnPlay').onclick = () => {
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

// ---------- Main Game Loop ----------
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (slowMo > 0) { slowMo -= dt; dt *= 0.35; }

  // Draw background: Virtual Sky or Clear for Camera
  if (!cameraOn || forceVirtualSky) {
    drawRealisticSky(dt);
  } else {
    ctx.clearRect(0, 0, W, H);
  }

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
    enemies = enemies.filter(e => e.alive || e.y < H + 100);

    // Update HUD
    document.getElementById('cutCount').textContent = state.cuts;
    document.getElementById('coinCount').textContent = store.coins;
    const hpPct = Math.max(0, Math.min(1, player.manjaHp / 100)) * 100;
    document.getElementById('manjaFill').style.width = hpPct + '%';
    document.getElementById('windArrow').style.transform = `rotate(${wind.angle * 57}deg)`;
    document.getElementById('windSpeed').textContent = (wind.speed * 22).toFixed(0) + ' km/h';
  }

  // Draw Objects
  for (const e of enemies) {
    drawGlowingString(e);
    drawRealisticKite(e);
  }

  if (player && state.mode === 'playing') {
    drawGlowingString(player);
    drawRealisticKite(player);
    drawCharkhi();
  }

  // Draw Sparks
  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i];
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (s.life <= 0) { sparks.splice(i, 1); continue; }
    ctx.fillStyle = '#ffd32a';
    ctx.fillRect(s.x, s.y, 4, 4);
  }
}
requestAnimationFrame(loop);
