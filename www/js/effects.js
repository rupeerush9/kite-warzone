// ============ KITE WARZONE — EFFECTS ============
let shakeAmount = 0;
let flashAlpha = 0;
let flashColor = '#fff';
let comboCount = 0;
let comboTimer = 0;
let lastCutTime = 0;
let weatherMode = 'sunny'; // sunny, cloudy, windy
let weatherTimer = 0;
let sunRays = 0;

// ---------- Screen Shake ----------
function addShake(amt) {
  shakeAmount = Math.max(shakeAmount, amt);
}

function applyShake(ctx) {
  if (shakeAmount > 0.1) {
    const sx = (Math.random() - 0.5) * shakeAmount * 2;
    const sy = (Math.random() - 0.5) * shakeAmount * 2;
    ctx.translate(sx, sy);
    shakeAmount *= 0.88;
  } else {
    shakeAmount = 0;
  }
}

// ---------- Screen Flash ----------
function addFlash(color, alpha) {
  flashColor = color;
  flashAlpha = alpha;
}

function drawFlash(ctx, W, H, dt) {
  if (flashAlpha > 0.01) {
    ctx.globalAlpha = flashAlpha;
    ctx.fillStyle = flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    flashAlpha *= 0.85;
  }
}

// ---------- Combo System ----------
function registerCut() {
  const now = performance.now();
  if (now - lastCutTime < 6000) {
    comboCount++;
  } else {
    comboCount = 1;
  }
  lastCutTime = now;
  comboTimer = 6;

  let bonus = 0;
  if (comboCount >= 2) {
    bonus = comboCount * 25;
    store.coins += bonus;
    saveStore();
    showBanner(`🔥 COMBO x${comboCount}! +${bonus} coins`, '#ffd32a');
    playSFX('combo');
    vibrate([50, 30, 80]);
  }
  return bonus;
}

function updateCombo(dt) {
  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) comboCount = 0;
  }
}

// ---------- Weather System ----------
function updateWeather(dt) {
  weatherTimer -= dt;
  if (weatherTimer <= 0) {
    weatherTimer = 15 + Math.random() * 20;
    const modes = ['sunny', 'cloudy', 'windy'];
    weatherMode = modes[Math.floor(Math.random() * modes.length)];

    if (weatherMode === 'windy') {
      wind.target = 1.0 + Math.random() * 0.3;
      showBanner('🌬️ TEZ HAWA AA RAHI HAI!', '#3498db');
      vibrate([30, 20, 30]);
    } else if (weatherMode === 'cloudy') {
      wind.target = 0.4 + Math.random() * 0.3;
      showBanner('⛅ Baadal aa gaye!', '#95a5a6');
    } else {
      wind.target = 0.5 + Math.random() * 0.4;
      showBanner('☀️ Dhoop nikli!', '#f39c12');
    }
  }

  sunRays += dt * 0.5;
}

function drawWeather(ctx, W, H) {
  if (weatherMode === 'cloudy') {
    ctx.fillStyle = 'rgba(200,200,220,0.12)';
    ctx.fillRect(0, 0, W, H);
  } else if (weatherMode === 'windy') {
    ctx.fillStyle = 'rgba(180,220,255,0.06)';
    ctx.fillRect(0, 0, W, H);
  } else {
    // Sun rays
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.translate(W * 0.85, H * 0.08);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd32a';
      ctx.fillRect(-2, -80 - Math.sin(sunRays + i) * 10, 4, 80);
    }
    ctx.restore();
    // Sun
    ctx.beginPath();
    ctx.arc(W * 0.85, H * 0.08, 25 + Math.sin(sunRays) * 3, 0, 7);
    ctx.fillStyle = 'rgba(255,211,42,0.25)';
    ctx.fill();
  }
}

// ---------- Kill Cam ----------
let killCam = { active: false, x: 0, y: 0, zoom: 1, timer: 0 };

function startKillCam(x, y) {
  killCam = { active: true, x, y, zoom: 1, timer: 1.2 };
}

function updateKillCam(dt) {
  if (!killCam.active) return;
  killCam.timer -= dt;
  killCam.zoom = Math.min(2, killCam.zoom + dt * 2);
  if (killCam.timer <= 0) {
    killCam.active = false;
    killCam.zoom = 1;
  }
}

function applyKillCam(ctx, W, H) {
  if (!killCam.active) return;
  ctx.translate(W / 2, H / 2);
  ctx.scale(killCam.zoom, killCam.zoom);
  ctx.translate(-killCam.x, -killCam.y);
}

// ---------- Confetti (cut celebration) ----------
let confetti = [];

function spawnConfetti(x, y) {
  for (let i = 0; i < 30; i++) {
    confetti.push({
      x, y,
      vx: (Math.random() - 0.5) * 400,
      vy: -Math.random() * 350 - 50,
      w: 4 + Math.random() * 6,
      h: 4 + Math.random() * 6,
      color: ['#ff4757','#2ed573','#ffd32a','#3498db','#e056fd','#ff9f43'][Math.floor(Math.random()*6)],
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 720,
      life: 1.5 + Math.random()
    });
  }
}

function updateConfetti(dt) {
  for (let i = confetti.length - 1; i >= 0; i--) {
    const c = confetti[i];
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 300 * dt;
    c.rot += c.vr * dt;
    c.life -= dt;
    if (c.life <= 0 || c.y > H + 20) confetti.splice(i, 1);
  }
}

function drawConfetti(ctx) {
  for (const c of confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot * Math.PI / 180);
    ctx.globalAlpha = Math.min(1, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.w/2, -c.h/2, c.w, c.h);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------- Stats Tracking ----------
function initStats() {
  if (!localStorage.getItem('kw_totalCuts')) localStorage.setItem('kw_totalCuts', '0');
  if (!localStorage.getItem('kw_totalMatches')) localStorage.setItem('kw_totalMatches', '0');
  if (!localStorage.getItem('kw_totalWins')) localStorage.setItem('kw_totalWins', '0');
}

function addStatCut() {
  const t = parseInt(localStorage.getItem('kw_totalCuts') || '0');
  localStorage.setItem('kw_totalCuts', String(t + 1));
}

function addStatMatch(won) {
  const m = parseInt(localStorage.getItem('kw_totalMatches') || '0');
  localStorage.setItem('kw_totalMatches', String(m + 1));
  if (won) {
    const w = parseInt(localStorage.getItem('kw_totalWins') || '0');
    localStorage.setItem('kw_totalWins', String(w + 1));
  }
}

function getStats() {
  return {
    totalCuts: parseInt(localStorage.getItem('kw_totalCuts') || '0'),
    totalMatches: parseInt(localStorage.getItem('kw_totalMatches') || '0'),
    totalWins: parseInt(localStorage.getItem('kw_totalWins') || '0'),
    bestCuts: store.bestCuts
  };
}
