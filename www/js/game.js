/* Kite Warzone - Hyper-Realistic Flight Engine with Infinite Distance */
class KiteEngine {
  constructor(canvas, videoElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.video = videoElement;
    this.running = false;
    this.lastTime = performance.now();
    this.arEnabled = true;

    this.wind = { speed: 18, angle: -Math.PI * 0.45, gustTime: 0, targetSpeed: 18 };

    this.uiDist = document.getElementById('tele-dist');
    this.uiWind = document.getElementById('tele-wind');
    this.uiWindArrow = document.getElementById('tele-wind-arrow');
    this.uiTensionBar = document.getElementById('tele-tension-bar');
    this.uiTensionLabel = document.getElementById('tele-tension-label');

    this.resize();
    window.addEventListener('resize', () => this.resize());

    this.player = this.createKite(true);
    this.enemy = this.createKite(false);

    this.particles = [];
    this.clouds = this.initClouds();
    this.sound = window.AudioEngine;
  }

  resize() {
    this.W = this.canvas.width = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
  }

  initClouds() {
    const clouds = [];
    for (let i = 0; i < 7; i++) {
      clouds.push({
        x: Math.random() * 2000,
        y: 40 + Math.random() * (this.H * 0.45),
        speed: 8 + Math.random() * 12,
        scale: 0.6 + Math.random() * 0.8
      });
    }
    return clouds;
  }

  createKite(isPlayer) {
    return {
      isPlayer,
      x: isPlayer ? this.W * 0.35 : this.W * 0.65,
      y: isPlayer ? this.H * 0.55 : this.H * 0.4,
      vx: 0,
      vy: 0,
      stringLength: isPlayer ? 120 : 135, // Infinite distance in meters
      angle: -Math.PI / 2,
      targetAngle: -Math.PI / 2,
      tiltRoll: 0,
      flutterPhase: 0,
      tension: 0.5,
      tail: [{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0},{x:0,y:0}],
      hp: 100,
      cut: false,
      cutFallVx: 0,
      cutFallVy: 0,
      spinSpeed: 0,
      anchorX: isPlayer ? this.W * 0.22 : this.W * 0.78,
      anchorY: this.H + 20
    };
  }

  start() {
    this.running = true;
    this.lastTime = performance.now();
    this.loop();
  }

  stop() {
    this.running = false;
  }

  loop() {
    if (!this.running) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.updateWind(dt);
    this.update(dt);
    this.render();

    requestAnimationFrame(() => this.loop());
  }

  updateWind(dt) {
    this.wind.gustTime += dt;
    if (this.wind.gustTime > 3.5) {
      this.wind.gustTime = 0;
      this.wind.targetSpeed = 14 + Math.random() * 18;
      this.wind.angle += (Math.random() - 0.5) * 0.25;
    }
    this.wind.speed += (this.wind.targetSpeed - this.wind.speed) * dt * 0.8;
  }

  update(dt) {
    const ctrl = window.InputControls || { joy: { x: 0, y: 0, active: false }, dheel: false, kheencha: false };

    this.updatePlayerKite(dt, ctrl);
    if (this.isMultiplayer && this.remoteOpponent) {
      const remote = this.remoteOpponent;
      const targetX = remote.x * this.W;
      const targetY = remote.y * this.H;
      this.enemy.x += (targetX - this.enemy.x) * Math.min(1, dt * 14);
      this.enemy.y += (targetY - this.enemy.y) * Math.min(1, dt * 14);
      this.enemy.angle += (remote.angle - this.enemy.angle) * Math.min(1, dt * 12);
      this.enemy.stringLength = remote.stringLength || this.enemy.stringLength;
      this.enemy.tension = remote.tension ?? this.enemy.tension;
      this.enemy.cut = Boolean(remote.cut);
      this.enemy.flutterPhase += dt * 30;
      this.enemy.vx = 0;
      this.enemy.vy = 0;
    } else {
      this.updateEnemyKite(dt);
    }
    this.updateTailChain(this.player, dt);
    this.updateTailChain(this.enemy, dt);
    this.checkPechaCollision(dt);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.alpha -= dt * 1.5;
      if (p.alpha <= 0) this.particles.splice(i, 1);
    }

    this.updateTelemetry();
  }

  updatePlayerKite(dt, ctrl) {
    const k = this.player;
    if (k.cut) {
      this.updateCutKite(k, dt);
      return;
    }

    // Infinite Distance Physics
    if (ctrl.dheel) {
      const rate = 45 + Math.min(220, k.stringLength * 0.08);
      k.stringLength += rate * dt;
      k.tension = Math.max(0.08, k.tension - dt * 2.5);
      if (this.sound) this.sound.playDheelSound();
    } else if (ctrl.kheencha) {
      const pull = 35 + Math.min(120, k.stringLength * 0.04);
      k.stringLength = Math.max(30, k.stringLength - pull * dt);
      k.tension = Math.min(1.0, k.tension + dt * 4.0);
      if (this.sound) this.sound.playKheenchaSound();
    } else {
      k.tension += (0.45 - k.tension) * dt * 1.5;
    }

    // Steering & Chakkar
    if (ctrl.joy.active && (Math.abs(ctrl.joy.x) > 0.08 || Math.abs(ctrl.joy.y) > 0.08)) {
      k.targetAngle = Math.atan2(ctrl.joy.y, ctrl.joy.x);
      let diff = k.targetAngle - k.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;

      const turnRate = k.tension < 0.25 ? 5.5 : 8.5;
      k.angle += diff * turnRate * dt;
      k.tiltRoll = Math.max(-0.6, Math.min(0.6, diff * 1.8));
    } else {
      let naturalDiff = -Math.PI / 2 - k.angle;
      while (naturalDiff < -Math.PI) naturalDiff += Math.PI * 2;
      while (naturalDiff > Math.PI) naturalDiff -= Math.PI * 2;
      const sway = Math.sin(performance.now() * 0.003) * 0.15;
      k.angle += (naturalDiff + sway) * 2.2 * dt;
      k.tiltRoll *= 0.92;
    }

    // Thrust & Wind Lift
    const dirX = Math.cos(k.angle);
    const dirY = Math.sin(k.angle);
    const forwardThrust = (k.tension > 0.65) ? (320 + k.tension * 280) : (60 * k.tension);

    const windX = Math.cos(this.wind.angle) * this.wind.speed * (1.2 - k.tension * 0.6);
    const windY = Math.sin(this.wind.angle) * this.wind.speed * (1.2 - k.tension * 0.6);

    k.vx += (dirX * forwardThrust + windX) * dt;
    k.vy += (dirY * forwardThrust + windY + 80) * dt;

    k.vx *= Math.pow(0.86, dt * 60);
    k.vy *= Math.pow(0.86, dt * 60);

    k.x += k.vx * dt;
    k.y += k.vy * dt;
    if (ctrl.joy.active) {
      k.x += ctrl.joy.x * this.W * 0.3 * dt;
      k.y += ctrl.joy.y * this.H * 0.45 * dt;
    }

    k.flutterPhase += dt * (k.tension * 45 + 15);

    // Keep within view
    const margin = 50;
    if (k.x < margin) { k.x = margin; k.vx *= -0.3; }
    if (k.x > this.W - margin) { k.x = this.W - margin; k.vx *= -0.3; }
    if (k.y < margin) { k.y = margin; k.vy *= -0.3; }
    if (k.y > this.H - 120) { k.y = this.H - 120; k.vy *= -0.4; }
  }

  updateEnemyKite(dt) {
    const e = this.enemy;
    if (e.cut) {
      this.updateCutKite(e, dt);
      return;
    }

    const time = performance.now() * 0.001;
    const dx = this.player.x - e.x;
    const dy = this.player.y - e.y;
    const distToPlayer = Math.hypot(dx, dy);

    e.stringLength += (this.player.stringLength * 1.05 - e.stringLength) * dt * 0.6;

    if (distToPlayer > 180) {
      e.targetAngle = Math.atan2(dy, dx);
    } else {
      e.targetAngle = Math.atan2(dy, dx) + Math.sin(time * 3) * 1.4;
    }

    let diff = e.targetAngle - e.angle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    e.angle += diff * 4.5 * dt;

    const thrust = 180 + Math.sin(time * 2) * 90;
    e.vx += Math.cos(e.angle) * thrust * dt;
    e.vy += (Math.sin(e.angle) * thrust + 70) * dt;
    e.vx *= Math.pow(0.88, dt * 60);
    e.vy *= Math.pow(0.88, dt * 60);

    e.x += e.vx * dt;
    e.y += e.vy * dt;

    const margin = 50;
    if (e.x < margin) e.x = margin;
    if (e.x > this.W - margin) e.x = this.W - margin;
    if (e.y < margin) e.y = margin;
    if (e.y > this.H - 120) e.y = this.H - 120;
  }

  updateTailChain(k, dt) {
    if (!k.tail) return;
    const scale = this.calculateScale(k.stringLength);
    const rootX = k.x - Math.cos(k.angle) * (36 * scale);
    const rootY = k.y - Math.sin(k.angle) * (36 * scale);

    k.tail[0].x = rootX;
    k.tail[0].y = rootY;

    const segDist = 14 * scale;
    for (let i = 1; i < k.tail.length; i++) {
      const prev = k.tail[i - 1];
      const curr = k.tail[i];
      const wave = Math.sin(performance.now() * 0.008 + i * 0.8) * (8 * scale);
      const targetX = prev.x - Math.cos(this.wind.angle) * segDist + wave;
      const targetY = prev.y - Math.sin(this.wind.angle) * segDist + (12 * scale);

      curr.x += (targetX - curr.x) * dt * 14;
      curr.y += (targetY - curr.y) * dt * 14;
    }
  }

  updateCutKite(k, dt) {
    k.spinSpeed += 0.8 * dt;
    k.angle += k.spinSpeed * dt;
    k.cutFallVx += Math.cos(this.wind.angle) * 35 * dt;
    k.cutFallVy += 55 * dt;
    k.stringLength += 160 * dt;
    k.x += k.cutFallVx * dt;
    k.y += k.cutFallVy * dt;
  }

  checkPechaCollision(dt) {
    if (this.player.cut || this.enemy.cut) return;

    const dist = Math.hypot(this.player.x - this.enemy.x, this.player.y - this.enemy.y);
    const depthDiff = Math.abs(this.player.stringLength - this.enemy.stringLength);

    if (dist < 80 && depthDiff < 200) {
      if (this.sound) this.sound.playFrictionSound();

      if (Math.random() < 0.45) {
        this.particles.push({
          x: (this.player.x + this.enemy.x) * 0.5,
          y: (this.player.y + this.enemy.y) * 0.5,
          vx: (Math.random() - 0.5) * 180,
          vy: (Math.random() - 0.5) * 180,
          color: Math.random() > 0.5 ? '#ffd700' : '#ffffff',
          alpha: 1.0,
          size: 2 + Math.random() * 3
        });
      }

      const c = window.InputControls || {};
      const bonus = 1 + ((window.GameData && window.GameData.equippedReel) || 1) * 0.01;
      this.enemy.hp -= (c.kheencha ? 45 : c.dheel ? 28 : 12) * bonus * dt;
      this.player.hp -= (c.kheencha ? 14 : c.dheel ? 10 : 24) * dt;
      if (this.enemy.hp <= 0) this.cutKite(this.enemy, 'KAI PO CHE! WOH KATA!');
      else if (this.player.hp <= 0) this.cutKite(this.player, 'PATANG KAT GAYI!');
    }
  }

  cutKite(k, text) {
    k.cut = true;
    k.cutFallVx = k.isPlayer ? -40 : 60;
    k.cutFallVy = -60;
    if (this.sound) this.sound.playCutSound();
    if (!k.isPlayer) {
      if (this.sound) this.sound.playKaiPoChe();
      if (window.GameData) window.GameData.addCoins(150);
    }
    this.showCutBanner(text);
    setTimeout(() => {
      if (k.isPlayer) this.player = this.createKite(true);
      else this.enemy = this.createKite(false);
    }, 3000);
  }

  showCutBanner(text) {
    const banner = document.getElementById('cut-banner');
    if (!banner) return;
    banner.innerText = text;
    banner.classList.add('visible');
    setTimeout(() => {
      banner.classList.remove('visible');
    }, 2500);
  }

  calculateScale(distMeters) {
    return Math.max(0.12, (this.H / 400) * 360 / (150 + distMeters * 1.2));
  }

  updateTelemetry() {
    if (this.uiDist) {
      const d = Math.round(this.player.stringLength);
      this.uiDist.innerText = d < 1000 ? `${d} m` : `${(d / 1000).toFixed(2)} km`;
    }

    if (this.uiTensionBar) {
      const pct = Math.round(this.player.tension * 100);
      this.uiTensionBar.style.width = `${pct}%`;
      if (pct > 70) {
        this.uiTensionBar.style.background = 'linear-gradient(90deg, #ff9800, #ff2222)';
        if (this.uiTensionLabel) this.uiTensionLabel.innerText = 'KHEENCHA (TAUT)';
      } else if (pct < 30) {
        this.uiTensionBar.style.background = 'linear-gradient(90deg, #00e5ff, #1de9b6)';
        if (this.uiTensionLabel) this.uiTensionLabel.innerText = 'DHEEL (SLACK)';
      } else {
        this.uiTensionBar.style.background = 'linear-gradient(90deg, #ffd700, #ff9800)';
        if (this.uiTensionLabel) this.uiTensionLabel.innerText = 'BALANCED';
      }
    }

    if (this.uiWind) this.uiWind.innerText = `${Math.round(this.wind.speed)} km/h`;
    if (this.uiWindArrow) {
      const deg = (this.wind.angle * 180) / Math.PI;
      this.uiWindArrow.style.transform = `rotate(${deg}deg)`;
    }
  }

  render() {
    this.ctx.clearRect(0, 0, this.W, this.H);

    if (this.arEnabled && this.video && this.video.readyState >= 2) {
      try {
        const v = this.video;
        const s = Math.max(this.W / v.videoWidth, this.H / v.videoHeight);
        const vw = v.videoWidth * s, vh = v.videoHeight * s;
        this.ctx.drawImage(v, (this.W - vw) / 2, (this.H - vh) / 2, vw, vh);
      } catch (err) {
        this.renderVirtualSky();
      }
    } else {
      this.renderVirtualSky();
    }

    // Clouds
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    for (const c of this.clouds) {
      c.x += c.speed * 0.016;
      if (c.x > this.W + 200) c.x = -200;
      this.ctx.beginPath();
      this.ctx.arc(c.x, c.y, 40 * c.scale, 0, Math.PI * 2);
      this.ctx.arc(c.x + 35 * c.scale, c.y - 10 * c.scale, 50 * c.scale, 0, Math.PI * 2);
      this.ctx.arc(c.x + 70 * c.scale, c.y, 35 * c.scale, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Manja Strings
    this.renderManjaString(this.enemy, '#ff3b30');
    const equippedReel = (window.GameData && window.GameData.getEquippedReel) ? window.GameData.getEquippedReel() : null;
    const playerDorColor = (equippedReel && equippedReel.color) ? equippedReel.color : '#ffd700';
    this.renderManjaString(this.player, playerDorColor);

    // Kites
    this.renderKite(this.enemy);
    this.renderKite(this.player);

    // Sparks
    for (const p of this.particles) {
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = Math.max(0, p.alpha);
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }
    this.ctx.globalAlpha = 1.0;
  }

  renderVirtualSky() {
    const grad = this.ctx.createLinearGradient(0, 0, 0, this.H);
    grad.addColorStop(0, '#102042');
    grad.addColorStop(0.4, '#e65c00');
    grad.addColorStop(0.7, '#f9d423');
    grad.addColorStop(1, '#662d91');
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.W, this.H);

    const sunGrad = this.ctx.createRadialGradient(this.W * 0.5, this.H * 0.5, 10, this.W * 0.5, this.H * 0.5, 140);
    sunGrad.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
    sunGrad.addColorStop(0.3, 'rgba(255, 180, 50, 0.4)');
    sunGrad.addColorStop(1, 'rgba(255, 120, 0, 0)');
    this.ctx.fillStyle = sunGrad;
    this.ctx.beginPath();
    this.ctx.arc(this.W * 0.5, this.H * 0.5, 140, 0, Math.PI * 2);
    this.ctx.fill();
  }

  renderManjaString(k, color) {
    if (k.cut) return;
    const scale = this.calculateScale(k.stringLength);
    const sag = (1.1 - k.tension) * (70 + Math.min(220, k.stringLength * 0.06));
    const midX = (k.anchorX + k.x) * 0.5 + Math.cos(this.wind.angle) * (sag * 0.8);
    const midY = (k.anchorY + k.y) * 0.5 + sag;

    this.ctx.beginPath();
    this.ctx.moveTo(k.anchorX, k.anchorY);
    this.ctx.quadraticCurveTo(midX, midY, k.x, k.y);

    this.ctx.lineWidth = Math.max(0.65, Math.min(2.5, 2.2 * scale));
    this.ctx.strokeStyle = color;
    this.ctx.globalAlpha = Math.max(0.35, Math.min(0.95, 1.0 - (k.stringLength / 18000)));
    this.ctx.stroke();
    this.ctx.globalAlpha = 1.0;
  }

  renderKite(k) {
    this.ctx.save();
    this.ctx.translate(k.x, k.y);

    const scale = this.calculateScale(k.stringLength);
    const flutter = Math.sin(k.flutterPhase) * (0.04 * (k.tension + 0.2));

    this.ctx.rotate(k.angle + Math.PI / 2 + k.tiltRoll * 0.35 + flutter);
    this.ctx.scale(scale, scale);

    this.ctx.globalAlpha = Math.max(0.4, Math.min(1.0, 1.0 - (k.stringLength / 22000)));

    if (k.isPlayer) {
      const eqKite = (window.GameData && window.GameData.getEquippedKite) ? window.GameData.getEquippedKite() : null;
      this.drawKiteGraphics(eqKite ? eqKite.svgPoints : null, eqKite ? eqKite.color1 : '#ffd700', eqKite ? eqKite.color2 : '#ff2222');
    } else {
      this.drawKiteGraphics(null, '#00e5ff', '#9c27b0');
    }

    if (scale < 0.25) {
      this.ctx.fillStyle = '#ffffff';
      this.ctx.beginPath();
      this.ctx.arc(0, 0, 14, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();

    // Multi-segment tail
    if (k.tail) {
      this.ctx.beginPath();
      this.ctx.moveTo(k.tail[0].x, k.tail[0].y);
      for (let i = 1; i < k.tail.length; i++) {
        this.ctx.lineTo(k.tail[i].x, k.tail[i].y);
      }
      this.ctx.strokeStyle = k.isPlayer ? '#ffea00' : '#ff4081';
      this.ctx.lineWidth = Math.max(1, 3 * scale);
      this.ctx.stroke();

      for (let i = 1; i < k.tail.length; i++) {
        this.ctx.fillStyle = (i % 2 === 0) ? '#ff1744' : '#00e676';
        this.ctx.beginPath();
        this.ctx.arc(k.tail[i].x, k.tail[i].y, Math.max(1.5, 4 * scale), 0, Math.PI * 2);
        this.ctx.fill();
      }
    }
  }

  drawKiteGraphics(pts, c1, c2) {
    const W = 80, H = 80;
    this.ctx.save();
    this.ctx.beginPath();
    if (pts && pts.length >= 3) {
      this.ctx.moveTo(pts[0][0] - 40, pts[0][1] - 40);
      for (let i = 1; i < pts.length; i++) {
        this.ctx.lineTo(pts[i][0] - 40, pts[i][1] - 40);
      }
      this.ctx.closePath();
    } else {
      this.ctx.moveTo(0, -H * 0.55);
      this.ctx.lineTo(W * 0.55, 0);
      this.ctx.lineTo(0, H * 0.55);
      this.ctx.lineTo(-W * 0.55, 0);
      this.ctx.closePath();
    }

    const grad = this.ctx.createLinearGradient(-W * 0.5, 0, W * 0.5, 0);
    grad.addColorStop(0, c1);
    grad.addColorStop(0.5, c1);
    grad.addColorStop(0.51, c2);
    grad.addColorStop(1, c2);
    this.ctx.fillStyle = grad;
    this.ctx.fill();

    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2.5;
    this.ctx.stroke();

    // Thattha & Kamani
    this.ctx.beginPath();
    this.ctx.moveTo(0, -H * 0.55);
    this.ctx.lineTo(0, H * 0.55);
    this.ctx.strokeStyle = '#d7ccc8';
    this.ctx.lineWidth = 2.2;
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(-W * 0.55, 0);
    this.ctx.quadraticCurveTo(0, -H * 0.28, W * 0.55, 0);
    this.ctx.strokeStyle = '#bcaaa4';
    this.ctx.lineWidth = 2.2;
    this.ctx.stroke();

    this.ctx.restore();
  }
}

window.KiteEngine = KiteEngine;
