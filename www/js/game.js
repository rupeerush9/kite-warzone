// ============ KITE WARZONE — ENGINE (Phase 3: Multiplayer) ============
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
let W, H;

function resize() {
  W = window.innerWidth; H = window.innerHeight;
  const d = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * d; canvas.height = H * d;
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
  ctx.setTransform(d, 0, 0, d, 0, 0);
  for (const id in remoteKites) remoteKites[id].anchorY = H - 110;
}
window.addEventListener('resize', resize);
resize();

// ---------- AR Camera ----------
const video = document.getElementById('cameraFeed');
let cameraOn = false;
(async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:'environment' }, audio:false });
    video.srcObject = stream; await video.play(); cameraOn = true;
  } catch(e) { cameraOn = false; video.style.display = 'none'; }
})();

const clouds = Array.from({length:6}, () => ({ x:Math.random()*2000, y:Math.random()*.5, s:40+Math.random()*60, v:5+Math.random()*12 }));
function drawSky(dt) {
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,'#3d7bc2'); g.addColorStop(.6,'#7ec8e3'); g.addColorStop(1,'#d8f3ff');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const c of clouds) {
    c.x += c.v*dt; if (c.x - c.s*2 > W) c.x = -c.s*2;
    const y = c.y*H;
    ctx.beginPath();
    ctx.arc(c.x,y,c.s*.6,0,7); ctx.arc(c.x+c.s*.5,y+6,c.s*.45,0,7); ctx.arc(c.x-c.s*.5,y+8,c.s*.4,0,7);
    ctx.fill();
  }
}

// ---------- State ----------
window.state = { mode:'menu', cuts:0, practice:false, multiplayer:false };
let player = null, enemies = [], spawnTimer = 2, slowMo = 0, sparks = [];
const remoteKites = {};

// ---------- Wind ----------
const wind = { angle:0, speed:.55, target:.55, t:0, gust:0 };
function updateWind(dt) {
  wind.t += dt;
  if (wind.t > 3.5) { wind.t = 0; wind.target = .3 + Math.random()*.95; wind.angle = (Math.random()-.5)*.9; }
  wind.speed += (wind.target - wind.speed) * dt * .6;
  wind.gust = Math.sin(performance.now()/600) * .08 * wind.speed;
  updateWindVolume(wind.speed);
}

// ---------- Kite ----------
class Kite {
  constructor(o) {
    Object.assign(this, o);
    this.vx = 0; this.vy = 0;
    this.stringLength = Math.hypot(this.x-this.anchorX, this.y-this.anchorY) * .95;
    this.maxString = Math.max(W,H) * 1.2;
    this.tension = 0; this.alive = true; this.angle = 0;
    this.flutter = Math.random()*10;
    this.manjaHp = 100 * this.manja.durability;
    this.kheenching = false; this.dheeling = false; this.steer = 0;
    this.size = 26 + this.def.lift * 6;
    this.aiT = 0; this.aiTargetX = this.x; this.aiTargetY = this.y; this.aiMode = 'hover';
  }

  update(dt) {
    this.flutter += dt * 6;
    if (!this.alive) {
      this.vy += 500*dt; this.vx *= (1-.5*dt);
      this.x += this.vx*dt + Math.sin(this.flutter*2)*40*dt;
      this.y += this.vy*dt; this.angle += 4*dt;
      return;
    }
    const S = this.def;
    const dx = this.x-this.anchorX, dy = this.y-this.anchorY;
    const dist = Math.hypot(dx,dy) || 1;
    this.tension = clamp((dist - this.stringLength*.82) / (this.stringLength*.18), 0, 1);

    const ws = wind.speed + wind.gust;
    let fx = Math.cos(wind.angle) * ws * 160;
    let fy = -S.lift * (120 + ws*260) * (.35 + .65*this.tension);
    fy += 320 * (1.05 - this.tension*.55);

    fx += this.steer * 260 * S.speed;
    if (this.kheenching) {
      this.stringLength = Math.max(140, this.stringLength - 200*dt);
      fy -= 340 * S.speed; fx += this.steer * 200;
      if (Math.random() < .1) playSFX('kheencha');
    }
    if (this.dheeling) {
      this.stringLength = Math.min(this.maxString, this.stringLength + 240*dt);
      fy += 90;
      if (Math.random() < .08) playSFX('dheel');
    }
    fx -= this.vx * (.8 + S.stability*.7);
    fy -= this.vy * (.8 + S.stability*.7);
    if (this.tension < .3) fx += Math.sin(this.flutter) * 60;

    this.vx += fx*dt; this.vy += fy*dt;

    let nx = this.x + this.vx*dt, ny = this.y + this.vy*dt;
    const rx = nx-this.anchorX, ry = ny-this.anchorY, rd = Math.hypot(rx,ry) || 1;
    if (rd > this.stringLength) {
      const s = this.stringLength/rd;
      nx = this.anchorX + rx*s; ny = this.anchorY + ry*s;
      const ux = rx/rd, uy = ry/rd, vr = this.vx*ux + this.vy*uy;
      if (vr > 0) { this.vx -= vr*ux; this.vy -= vr*uy; }
    }
    this.x = nx; this.y = ny;

    const tA = Math.atan2(this.vy,this.vx)*.4 + this.steer*.5 + Math.sin(this.flutter)*.08*(1.2-this.tension);
    this.angle += (tA - this.angle) * Math.min(1, dt*8) * (.5 + this.tension);
  }

  updateAI(dt, target) {
    if (!this.alive) return;
    this.aiT -= dt;
    if (this.aiT <= 0) {
      this.aiT = 1.2 + Math.random()*2.2;
      const r = Math.random();
      if (target && target.alive && r < .55) {
        this.aiMode = 'attack';
        const t = .35 + Math.random()*.45;
        this.aiTargetX = target.anchorX + (target.x-target.anchorX)*t + (Math.random()-.5)*80;
        this.aiTargetY = target.anchorY + (target.y-target.anchorY)*t + (Math.random()-.5)*60;
      } else if (r < .8) {
        this.aiMode = 'hover';
        this.aiTargetX = W*(.15+Math.random()*.7);
        this.aiTargetY = H*(.12+Math.random()*.4);
      } else {
        this.aiMode = 'climb';
        this.aiTargetX = this.x + (Math.random()-.5)*150;
        this.aiTargetY = Math.max(60, this.y - 150 - Math.random()*120);
      }
    }
    const dx = this.aiTargetX - this.x, dy = this.aiTargetY - this.y;
    this.steer = clamp(dx/140, -1, 1);
    this.kheenching = dy < -40 || (this.aiMode==='attack' && Math.hypot(dx,dy)>120 && Math.random()<.5);
    this.dheeling = !this.kheenching && (dy > 60 || this.stringLength < Math.hypot(this.x-this.anchorX,this.y-this.anchorY)*.93);
  }
}

// ---------- Remote Kite (dusre players — network se) ----------
class RemoteKite {
  constructor(id, d) {
    this.id = id;
    this.isPlayer = false;
    this.name = d.name || '???';
    this.def = getKite(d.kite) || KITES[0];
    this.manja = getManja(d.manja) || MANJAS[0];
    this.size = 26 + this.def.lift * 6;
    this.x = (d.x ?? .5) * W; this.y = (d.y ?? .35) * H;
    this.tx = this.x; this.ty = this.y;
    this.anchorX = (d.ax ?? .5) * W; this.tax = this.anchorX;
    this.anchorY = H - 110;
    this.angle = 0; this.tAngle = 0;
    this.tension = d.tension || 0;
    this.kheenching = !!d.kheench;
    this.alive = d.alive !== false;
    this.flutter = Math.random() * 10;
    this.vx = 0; this.vy = 0;
  }
  netUpdate(d) {
    this.tx = (d.x ?? .5) * W; this.ty = (d.y ?? .35) * H;
    this.tax = (d.ax ?? .5) * W;
    this.tAngle = d.angle || 0;
    this.tension = d.tension || 0;
    this.kheenching = !!d.kheench;
    this.name = d.name || this.name;
    const wasAlive = this.alive;
    this.alive = d.alive !== false;
    if (wasAlive && !this.alive) this.onDeath(d);
  }
  onDeath(d) {
    this.vy = -60; this.vx = (Math.random()-.5)*140;
    spawnConfetti(this.x, this.y);
    playSFX('cut');
    addShake(5);
    if (d.cutBy === MP.playerId) {
      // Maine kaati! 🔥
      state.cuts++;
      addStatCut();
      const bonus = registerCut();
      store.coins += 50; saveStore();
      playSFX('cheer');
      vibrate([80,30,120]);
      showBanner('🔥 KAI PO CHE! ' + this.name + ' ki kati!', '#2ed573');
    } else {
      showBanner('✂️ ' + this.name + ' ki patang kat gayi!', '#ffa502');
    }
  }
  update(dt) {
    this.flutter += dt * 6;
    if (!this.alive) {
      this.vy += 500*dt;
      this.x += this.vx*dt + Math.sin(this.flutter*2)*40*dt;
      this.y += this.vy*dt; this.angle += 4*dt;
      return;
    }
    const k = Math.min(1, dt * 8);
    this.x += (this.tx - this.x) * k;
    this.y += (this.ty - this.y) * k;
    this.anchorX += (this.tax - this.anchorX) * k;
    this.angle += (this.tAngle - this.angle) * k;
  }
}

function syncRemoteKites(dt) {
  const ps = MP.players;
  for (const id in ps) {
    if (id === MP.playerId) continue;
    if (!remoteKites[id]) remoteKites[id] = new RemoteKite(id, ps[id]);
    else remoteKites[id].netUpdate(ps[id]);
  }
  for (const id in remoteKites) {
    if (!ps[id]) delete remoteKites[id];
    else remoteKites[id].update(dt);
  }
}

// ---------- Fight (Pecha) ----------
function segInt(p1,p2,p3,p4) {
  const d1x=p2.x-p1.x, d1y=p2.y-p1.y, d2x=p4.x-p3.x, d2y=p4.y-p3.y;
  const den = d1x*d2y - d1y*d2x;
  if (Math.abs(den) < 1e-6) return null;
  const t = ((p3.x-p1.x)*d2y - (p3.y-p1.y)*d2x)/den;
  const u = ((p3.x-p1.x)*d1y - (p3.y-p1.y)*d1x)/den;
  return (t>=0 && t<=1 && u>=0 && u<=1) ? { x:p1.x+t*d1x, y:p1.y+t*d1y } : null;
}

function spawnHitSparks(hit) {
  if (Math.random() < .4) {
    sparks.push({ x:hit.x, y:hit.y, vx:(Math.random()-.5)*160, vy:(Math.random()-.5)*160, life:.35 });
    if (Math.random() < .15) playSFX('grind');
  }
}

function checkFight(a, b, dt) { // vs AI
  if (!a.alive || !b.alive || a.tension < .2 || b.tension < .2) return;
  const hit = segInt({x:a.anchorX,y:a.anchorY},{x:a.x,y:a.y},{x:b.anchorX,y:b.anchorY},{x:b.x,y:b.y});
  if (!hit) return;
  b.manjaHp -= a.manja.sharpness * (a.kheenching?1.7:1) * 55 * dt;
  a.manjaHp -= b.manja.sharpness * (b.kheenching?1.7:1) * 55 * dt;
  addShake(1.5);
  spawnHitSparks(hit);
  if (b.manjaHp <= 0) cutKite(b);
  else if (a.manjaHp <= 0) cutKite(a);
}

function checkFightRemote(p, r, dt) { // vs real player
  if (!p.alive || !r.alive || p.tension < .2 || r.tension < .2) return;
  const hit = segInt(
    {x:p.anchorX,y:p.anchorY},{x:p.x,y:p.y},
    {x:r.anchorX,y:r.anchorY},{x:r.x,y:r.y}
  );
  if (!hit) return;
  // Mujhe damage — USKE manja ki sharpness se (uska phone usko mere manja se damage karega)
  p.manjaHp -= r.manja.sharpness * (r.kheenching?1.7:1) * 55 * dt;
  addShake(2);
  spawnHitSparks(hit);
  if (p.manjaHp <= 0 && p.alive) {
    p.alive = false; p.vy = -60; p.vx = (Math.random()-.5)*140;
    slowMo = 1.1;
    playSFX('cut'); playSFX('gameover');
    addShake(10); addFlash('#ff4757', 0.2);
    vibrate([100,50,200]);
    startKillCam(p.x, p.y);
    showBanner('💔 ' + r.name + ' ne kaat diya!', '#ff4757');
    MP.reportDeath(r.id);
  }
}

function cutKite(k) { // AI wala
  k.alive = false; k.vx = (Math.random()-.5)*140; k.vy = -60;
  slowMo = 1.1; playSFX('cut');
  addShake(8); addFlash('#ffd32a', 0.15);
  vibrate([80, 30, 120]);
  startKillCam(k.x, k.y);
  spawnConfetti(k.x, k.y);

  if (k.isPlayer) {
    showBanner('💔 TERI PATANG KAT GAYI!', '#ff4757');
    playSFX('gameover');
    setTimeout(gameOver, 1700);
  } else {
    playSFX('cheer'); state.cuts++;
    addStatCut();
    registerCut();
    store.coins += 50; saveStore();
    showBanner('🔥 KAI PO CHE! ' + k.name + ' ki kati!', '#2ed573');
  }
}

// ---------- Multiplayer Match ----------
function startMultiplayerMatch() {
  player = new Kite({
    x: W/2, y: H*.35, anchorX: W/2, anchorY: H-110,
    def: getKite(store.equipKite), manja: getManja(store.equipManja),
    isPlayer: true, name: store.name
  });
  enemies = []; sparks = []; confetti = [];
  for (const id in remoteKites) delete remoteKites[id];
  state.mode = 'playing'; state.cuts = 0; state.practice = false; state.multiplayer = true;
  MP.matchActive = true;
  comboCount = 0;
  startWindSound();
  vibrate([50, 30, 50]);
  document.getElementById('hud').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  document.getElementById('aliveBox').style.display = 'block';
  document.getElementById('ctrlHint').textContent = gyroActive
    ? '📱 Phone tilt karo — patang steer hogi'
    : '◀ Drag karo — patang steer hogi ▶';
  showBanner('⚔️ PECHA SHURU!', '#ffd32a');
  playSFX('cheer');
}

function checkMpEnd() {
  if (!MP.matchActive || !state.multiplayer) return;
  const ids = Object.keys(MP.players);
  if (ids.length < 2) return;
  let alive = 0, winner = null;
  for (const id of ids) {
    if (MP.players[id].alive !== false) { alive++; winner = id; }
  }
  if (alive <= 1) {
    MP.matchActive = false;
    setTimeout(() => showMpEnd(winner), 1500);
  }
}

function showMpEnd(winnerId) {
  const meWin = winnerId === MP.playerId;
  state.mode = 'mpend';
  stopWindSound();
  document.getElementById('hud').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  addStatMatch(meWin);

  if (meWin) {
    store.coins += 200; saveStore();
    playSFX('cheer'); vibrate([100,50,100,50,300]);
    spawnConfetti(W/2, H/3); spawnConfetti(W/3, H/2); spawnConfetti(W*2/3, H/2);
  } else playSFX('gameover');

  const winnerName = MP.players[winnerId] ? MP.players[winnerId].name : '???';
  document.getElementById('mpEndTitle').textContent =
    meWin ? '🏆 TUM JEET GAYE!' : '😢 ' + winnerName + ' JEETA!';

  // Scoreboard
  const rows = Object.entries(MP.players)
    .sort((a,b) => (b[1].cuts||0) - (a[1].cuts||0))
    .map(([id,p],i) =>
      `${i===0?'👑':(i+1)+'.'} ${p.name||'???'} — ✂️ ${p.cuts||0} ${p.alive!==false?'🪁':'💔'}`
    ).join('<br>');
  document.getElementById('mpEndBoard').innerHTML =
    rows + (meWin ? '<br><br>🪙 <b>+200 WINNER BONUS!</b>' : '');

  document.getElementById('btnMpLobby').style.display = MP.isHost ? 'block' : 'none';
  showMenu(document.getElementById('mpEndScreen'));
}

// ---------- Drawing ----------
function shade(hex, amt) {
  const n = parseInt(hex.slice(1),16);
  const r = clamp((n>>16)+amt,0,255), g = clamp(((n>>8)&255)+amt,0,255), b = clamp((n&255)+amt,0,255);
  return `rgb(${r},${g},${b})`;
}

function drawKite(k) {
  ctx.save(); ctx.translate(k.x,k.y); ctx.rotate(k.angle);
  const s = k.size;
  ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(s*.8,0); ctx.lineTo(0,s); ctx.lineTo(-s*.8,0); ctx.closePath();
  ctx.fillStyle = k.def.color; ctx.fill();
  ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(s*.8,0); ctx.lineTo(0,0); ctx.closePath();
  ctx.fillStyle = shade(k.def.color,35); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,s); ctx.lineTo(-s*.8,0); ctx.closePath();
  ctx.fillStyle = shade(k.def.color,-30); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(0,-s); ctx.lineTo(0,s); ctx.moveTo(-s*.8,0); ctx.lineTo(s*.8,0); ctx.stroke();
  ctx.strokeStyle = shade(k.def.color,-20); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0,s);
  for (let i=1;i<=4;i++) ctx.lineTo(Math.sin(k.flutter+i)*6, s+i*8);
  ctx.stroke(); ctx.restore();

  if (!k.isPlayer && k.alive) {
    ctx.font = '11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillText(k.name, k.x+1, k.y-k.size-9);
    ctx.fillStyle = '#fff'; ctx.fillText(k.name, k.x, k.y-k.size-10);
  }
}

function drawString(k) {
  if (!k.alive) return;
  const sag = (1-k.tension)*60 + 6;
  ctx.beginPath();
  ctx.moveTo(k.anchorX, k.anchorY);
  ctx.quadraticCurveTo((k.anchorX+k.x)/2, (k.anchorY+k.y)/2 + sag, k.x, k.y);
  ctx.strokeStyle = k.isPlayer ? 'rgba(255,235,150,.95)' : 'rgba(255,255,255,.55)';
  ctx.lineWidth = k.isPlayer ? 2.2 : 1.4;
  ctx.stroke();
}

function drawSpool() {
  if (!player || state.mode !== 'playing') return;
  ctx.save(); ctx.translate(player.anchorX, player.anchorY);
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath(); ctx.arc(0,0,16,0,7); ctx.fill();
  ctx.strokeStyle = '#5d3a17'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-16,0); ctx.lineTo(16,0); ctx.moveTo(0,-16); ctx.lineTo(0,16); ctx.stroke();
  ctx.restore();
  ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.fillText(store.name + ' (TUM)', player.anchorX, player.anchorY + 32);
}

// ---------- Particles ----------
const windP = [];
function updateWindP(dt) {
  if (windP.length < 35 && Math.random() < .6)
    windP.push({ x:-10, y:Math.random()*H*.8, life:2+Math.random()*2 });
  const ws = 60 + (wind.speed+wind.gust)*130;
  for (let i=windP.length-1;i>=0;i--) {
    const p = windP[i];
    p.x += (Math.cos(wind.angle)*ws + 40)*dt;
    p.y += Math.sin(wind.angle)*ws*.35*dt;
    p.life -= dt;
    if (p.life <= 0 || p.x > W+20) windP.splice(i,1);
  }
}
function drawWindP() {
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1.5;
  for (const p of windP) {
    ctx.globalAlpha = Math.min(1,p.life);
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(p.x-14, p.y-Math.sin(wind.angle)*5); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawSparks(dt) {
  for (let i=sparks.length-1;i>=0;i--) {
    const s = sparks[i];
    s.x += s.vx*dt; s.y += s.vy*dt; s.life -= dt;
    if (s.life <= 0) { sparks.splice(i,1); continue; }
    ctx.globalAlpha = s.life*3; ctx.fillStyle = '#ffd32a';
    ctx.fillRect(s.x-2, s.y-2, 4, 4);
  }
  ctx.globalAlpha = 1;
}

// ---------- Banner / HUD ----------
let bannerTO = null;
function showBanner(text, color) {
  const b = document.getElementById('banner');
  b.textContent = text; b.style.color = color;
  b.classList.add('show');
  clearTimeout(bannerTO);
  bannerTO = setTimeout(() => b.classList.remove('show'), 1500);
}

const weatherIcons = { sunny:'☀️', cloudy:'⛅', windy:'🌬️' };

function updateHUD() {
  document.getElementById('cutCount').textContent = state.cuts;
  document.getElementById('coinCount').textContent = store.coins;
  document.getElementById('weatherBox').textContent = weatherIcons[weatherMode];
  const cb = document.getElementById('comboBox');
  if (comboCount >= 2) {
    cb.style.display = 'block';
    document.getElementById('comboCount').textContent = comboCount;
  } else cb.style.display = 'none';

  if (state.multiplayer) {
    let alive = 0;
    for (const id in MP.players) if (MP.players[id].alive !== false) alive++;
    document.getElementById('aliveCount').textContent = alive + '/' + Object.keys(MP.players).length;
  }

  const pct = clamp(player.manjaHp/(100*player.manja.durability), 0, 1)*100;
  const f = document.getElementById('manjaFill');
  f.style.width = pct+'%';
  f.style.background = pct>50 ? '#2ed573' : pct>25 ? '#ffa502' : '#ff4757';
  document.getElementById('windArrow').style.transform = `rotate(${wind.angle*57.3}deg)`;
  document.getElementById('windSpeed').textContent = (wind.speed*20).toFixed(0)+' km/h';
}

// ---------- AI Game Flow ----------
const AI_NAMES = ['Raju','Bunty','Chintu','Monty','Sheru','Gabbar','PK','Toofan'];
function spawnEnemy() {
  const kd = KITES[Math.floor(Math.random()*Math.min(KITES.length, 2+Math.floor(state.cuts/3)))];
  const md = MANJAS[Math.floor(Math.random()*Math.min(MANJAS.length, 2+Math.floor(state.cuts/4)))];
  const ax = W*(.1+Math.random()*.8);
  enemies.push(new Kite({
    x: ax+(Math.random()-.5)*100, y: H*(.15+Math.random()*.25),
    anchorX: ax, anchorY: H-110, def: kd, manja: md, isPlayer: false,
    name: AI_NAMES[Math.floor(Math.random()*AI_NAMES.length)]
  }));
  playSFX('spawn');
}

function startGame(practice = false) {
  player = new Kite({
    x: W/2, y: H*.35, anchorX: W/2, anchorY: H-110,
    def: getKite(store.equipKite), manja: getManja(store.equipManja),
    isPlayer: true, name: store.name
  });
  enemies = []; sparks = []; confetti = [];
  for (const id in remoteKites) delete remoteKites[id];
  state.mode = 'playing'; state.cuts = 0; state.practice = practice; state.multiplayer = false;
  spawnTimer = 1.5; comboCount = 0;
  if (!practice) addStatMatch(false);
  startWindSound();
  if (!gyroCalibrated && gyroActive) calibrateGyro();

  document.getElementById('hud').style.display = 'flex';
  document.getElementById('controls').style.display = 'flex';
  document.getElementById('aliveBox').style.display = 'none';
  document.getElementById('ctrlHint').textContent = gyroActive
    ? '📱 Phone tilt karo — patang steer hogi'
    : '◀ Drag karo — patang steer hogi ▶';
}

function gameOver() {
  state.mode = 'gameover';
  stopWindSound();
  document.getElementById('hud').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  if (state.cuts > store.bestCuts) store.bestCuts = state.cuts;
  saveStore();
  document.getElementById('goStats').innerHTML =
    `🪁 Patangs cut: <b>${state.cuts}</b><br>🪙 Coins earned: <b>${state.cuts*50}</b><br>🏆 Best: <b>${store.bestCuts}</b>`;
  showMenu(document.getElementById('gameOverScreen'));
}

// ---------- Gyro & Sound Buttons ----------
window.addEventListener('load', () => {
  initStats();

  const btnGyro = document.getElementById('btnGyro');
  btnGyro.onclick = () => {
    if (!hasGyro()) { alert('❌ Gyroscope nahi hai is phone me!'); return; }
    if (!gyroActive) {
      initGyro();
      btnGyro.textContent = '🎮 GYRO: ON';
      btnGyro.classList.add('on');
      document.getElementById('ctrlHint').textContent = '📱 Phone tilt karo!';
    } else {
      gyroActive = false;
      window.removeEventListener('deviceorientation', onGyro);
      btnGyro.textContent = '🎮 GYRO: OFF';
      btnGyro.classList.remove('on');
      document.getElementById('ctrlHint').textContent = '◀ Drag karo ▶';
    }
    playSFX('click');
  };

  const btnSound = document.getElementById('btnSound');
  btnSound.onclick = () => {
    const on = toggleSound();
    btnSound.textContent = on ? '🔊 ON' : '🔇 OFF';
    btnSound.classList.toggle('on', on);
    if (on) playSFX('click');
  };
  btnSound.classList.add('on');

  document.getElementById('btnPractice').onclick = () => {
    store.name = document.getElementById('nameInput').value.trim() || 'Player';
    saveStore();
    hideMenu(document.getElementById('mainMenu'));
    startGame(true);
    playSFX('click');
  };

  document.getElementById('btnStats').onclick = () => {
    const s = getStats();
    document.getElementById('statsContent').innerHTML = `
      🪁 Total Cuts: <b>${s.totalCuts}</b><br>
      🎮 Total Matches: <b>${s.totalMatches}</b><br>
      🏆 MP Wins: <b>${s.totalWins}</b><br>
      🏅 Best in One Match: <b>${s.bestCuts}</b><br>
      🪙 Current Coins: <b>${store.coins}</b><br>
      🪁 Patang: <b>${store.ownedKites.length}/${KITES.length}</b> | 🧵 Manja: <b>${store.ownedManjas.length}/${MANJAS.length}</b>
    `;
    showMenu(document.getElementById('statsMenu'));
    playSFX('click');
  };
  document.getElementById('btnCloseStats').onclick = () => {
    hideMenu(document.getElementById('statsMenu'));
    playSFX('click');
  };
});

// ---------- Main Loop ----------
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min((now-last)/1000, .05);
  last = now;
  if (slowMo > 0) { slowMo -= dt; dt *= .3; }

  ctx.save();
  applyShake(ctx);
  applyKillCam(ctx, W, H);

  if (!cameraOn) drawSky(dt); else ctx.clearRect(0,0,W,H);

  updateWind(dt); updateWindP(dt);
  updateWeather(dt); updateCombo(dt); updateKillCam(dt);
  updateConfetti(dt);

  if (state.mode === 'playing' && player) {
    if (!gyroActive) {
      player.steer = input.steer;
      player.kheenching = input.kheencha;
      player.dheeling = input.dheel;
    } else {
      player.steer = gyroSteer;
      player.kheenching = input.kheencha || gyroLift > 0.3;
      player.dheeling = input.dheel || gyroLift < -0.3;
    }
    player.update(dt);

    if (state.multiplayer) {
      // 🌐 MULTIPLAYER
      MP.sendState(player);
      syncRemoteKites(dt);
      for (const id in remoteKites) checkFightRemote(player, remoteKites[id], dt);
      checkMpEnd();
    } else if (!state.practice) {
      // 🤖 AI BATTLE
      spawnTimer -= dt;
      const aliveCount = enemies.filter(e => e.alive).length;
      const maxE = Math.min(4, 1 + Math.floor(state.cuts/2));
      if (spawnTimer <= 0 && aliveCount < maxE) { spawnEnemy(); spawnTimer = 4 + Math.random()*4; }
    }

    for (const e of enemies) { e.updateAI(dt, player); e.update(dt); checkFight(player, e, dt); }
    enemies = enemies.filter(e => e.alive || e.y < H+80);
    updateHUD();
  }

  drawWeather(ctx, W, H);
  drawWindP();
  for (const id in remoteKites) { drawString(remoteKites[id]); drawKite(remoteKites[id]); }
  for (const e of enemies) { drawString(e); drawKite(e); }
  if (player && state.mode !== 'menu') { drawString(player); drawKite(player); drawSpool(); }
  drawSparks(dt);
  drawConfetti(ctx);

  ctx.restore();
  drawFlash(ctx, W, H, dt);
}
requestAnimationFrame(loop);
