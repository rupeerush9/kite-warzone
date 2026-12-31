// www/js/game.js - Canvas Flying with Equipped Designer Kites & Reels
class KiteGameEngine {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.video = document.getElementById('camera-video');

    this.isCameraActive = true;
    this.cameraStream = null;
    this.isGameRunning = false;

    this.W = window.innerWidth;
    this.H = window.innerHeight;

    this.player = {
      x: this.W * 0.35,
      y: this.H * 0.45,
      vx: 0,
      vy: 0,
      angle: 0,
      stringLength: 350,
      isCut: false
    };

    this.opponent = {
      x: this.W * 0.65,
      y: this.H * 0.40,
      vx: 0,
      vy: 0,
      angle: 0,
      stringLength: 380,
      isCut: false
    };

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.initCamera();

    const btnToggleSky = document.getElementById('btn-toggle-sky');
    if (btnToggleSky) {
      btnToggleSky.addEventListener('click', () => {
        this.isCameraActive = !this.isCameraActive;
        btnToggleSky.innerText = this.isCameraActive ? '📸 AR Sky: ON' : '⛅ Sky: Virtual';
        if (this.isCameraActive) this.initCamera();
      });
    }

    requestAnimationFrame(() => this.loop());
  }

  resize() {
    this.W = this.canvas.width = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
  }

  initCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.isCameraActive = false;
      return;
    }

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    }).then(stream => {
      this.cameraStream = stream;
      this.video.srcObject = stream;
      this.video.setAttribute('playsinline', true);
      this.video.play().catch(() => {});
      this.isCameraActive = true;
    }).catch(() => {
      this.isCameraActive = false;
      const btn = document.getElementById('btn-toggle-sky');
      if (btn) btn.innerText = '⛅ Sky: Virtual';
    });
  }

  startMatch() {
    this.isGameRunning = true;
    this.player.x = this.W * 0.35;
    this.player.y = this.H * 0.45;
    this.player.stringLength = 350;
    this.player.isCut = false;

    this.opponent.x = this.W * 0.65;
    this.opponent.y = this.H * 0.40;
    this.opponent.stringLength = 380;
    this.opponent.isCut = false;

    if (window.soundEngine) window.soundEngine.playFestivalBGM();
  }

  loop() {
    this.update();
    this.render();
    requestAnimationFrame(() => this.loop());
  }

  update() {
    if (!this.isGameRunning) return;

    const steer = window.gameControls ? window.gameControls.steer : 0;
    const pitch = window.gameControls ? window.gameControls.pitch : 0;
    const isDheel = window.gameControls ? window.gameControls.isDheel : false;
    const isKheencha = window.gameControls ? window.gameControls.isKheencha : false;

    if (isDheel && this.player.stringLength < 1400) {
      this.player.stringLength += 3.5;
      if (window.soundEngine && Math.random() < 0.15) window.soundEngine.playDheel();
    }

    if (isKheencha && this.player.stringLength > 120) {
      this.player.stringLength -= 4.5;
      this.player.y -= 1.8;
      if (window.soundEngine && Math.random() < 0.2) window.soundEngine.playKheencha();
    }

    if (!this.player.isCut) {
      this.player.vx = steer * 7.5;
      this.player.vy = pitch * 6.5 + Math.sin(Date.now() * 0.003) * 0.6;
      this.player.angle = steer * 0.45;

      this.player.x += this.player.vx;
      this.player.y += this.player.vy;

      this.player.x = Math.max(50, Math.min(this.W - 50, this.player.x));
      this.player.y = Math.max(50, Math.min(this.H - 90, this.player.y));
    } else {
      this.player.y += 2.5;
      this.player.x += 1.8;
      this.player.stringLength += 5;
    }

    if (!this.opponent.isCut) {
      const targetX = this.player.x + Math.sin(Date.now() * 0.002) * 80;
      const targetY = this.player.y + Math.cos(Date.now() * 0.0025) * 60;

      this.opponent.x += (targetX - this.opponent.x) * 0.025;
      this.opponent.y += (targetY - this.opponent.y) * 0.025;
      this.opponent.angle = (targetX - this.opponent.x) * 0.004;

      this.opponent.x = Math.max(50, Math.min(this.W - 50, this.opponent.x));
      this.opponent.y = Math.max(50, Math.min(this.H - 90, this.opponent.y));
    } else {
      this.opponent.y += 3.2;
      this.opponent.x -= 1.5;
      this.opponent.stringLength += 6;
    }

    this.checkPechaCollision(isKheencha);
  }

  checkPechaCollision(isPlayerPulling) {
    if (this.player.isCut || this.opponent.isCut) return;

    const dx = this.player.x - this.opponent.x;
    const dy = this.player.y - this.opponent.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 55 && Math.abs(this.player.stringLength - this.opponent.stringLength) < 120) {
      if (window.soundEngine && Math.random() < 0.25) window.soundEngine.playManjaGrind();

      if (isPlayerPulling && Math.random() < 0.06) {
        this.opponent.isCut = true;
        if (window.soundEngine) {
          window.soundEngine.playCutSound();
          setTimeout(() => window.soundEngine.playKaiPoCheVoice(), 200);
        }
        if (window.gameData) {
          window.gameData.coins += 150;
          window.gameData.save();
          const badge = document.getElementById('hud-coin-count');
          if (badge) badge.innerText = window.gameData.coins;
        }
        alert('🎉 KAI PO CHEEE! Opponent ki patang kaat di! (+150 Coins)');
      }
    }
  }

  render() {
    this.ctx.clearRect(0, 0, this.W, this.H);

    // Camera Sky vs Virtual Sky
    if (this.isCameraActive && this.video.readyState >= 2) {
      this.ctx.drawImage(this.video, 0, 0, this.W, this.H);
    } else {
      const skyGrad = this.ctx.createLinearGradient(0, 0, 0, this.H);
      skyGrad.addColorStop(0, '#1a002c');
      skyGrad.addColorStop(0.5, '#b23b00');
      skyGrad.addColorStop(1, '#ffaa00');
      this.ctx.fillStyle = skyGrad;
      this.ctx.fillRect(0, 0, this.W, this.H);
    }

    // Get Equipped Player Manja & Kite
    const equippedKiteId = window.gameData ? window.gameData.equippedKite : 1;
    const equippedManjaId = window.gameData ? window.gameData.equippedManja : 1;

    const playerKite = (window.gameData && window.gameData.kites[equippedKiteId - 1]) || { primaryColor: '#ff4500', secondaryColor: '#ffaa00' };
    const playerManja = (window.gameData && window.gameData.manjas[equippedManjaId - 1]) || { threadColor: '#ffea00' };

    // Strings
    this.drawString(0, this.H, this.player.x, this.player.y, playerManja.threadColor, this.player.isCut);
    this.drawString(this.W, this.H, this.opponent.x, this.opponent.y, '#00e5ff', this.opponent.isCut);

    // Kites Scaling & Drawing
    const pScale = Math.max(0.35, Math.min(1.8, 420 / this.player.stringLength));
    this.drawProceduralKite(this.player.x, this.player.y, pScale, this.player.angle, playerKite);

    const oScale = Math.max(0.35, Math.min(1.8, 420 / this.opponent.stringLength));
    const opponentKite = (window.gameData && window.gameData.kites[12]) || { primaryColor: '#00c853', secondaryColor: '#b2ff59' };
    this.drawProceduralKite(this.opponent.x, this.opponent.y, oScale, this.opponent.angle, opponentKite);
  }

  drawString(startX, startY, endX, endY, color, isCut) {
    if (isCut) return;
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1.6;
    this.ctx.beginPath();
    this.ctx.moveTo(startX, startY);
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2 + 35;
    this.ctx.quadraticCurveTo(midX, midY, endX, endY);
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawProceduralKite(x, y, scale, angle, kiteData) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(angle);
    this.ctx.scale(scale * 0.75, scale * 0.75);

    // Draw user polygon points if present, else fallback
    if (kiteData && kiteData.points && kiteData.points.length > 0) {
      this.ctx.beginPath();
      const pts = kiteData.points;
      this.ctx.moveTo(pts[0][0] - 50, pts[0][1] - 48);
      for (let i = 1; i < pts.length; i++) {
        this.ctx.lineTo(pts[i][0] - 50, pts[i][1] - 48);
      }
      this.ctx.closePath();

      const grad = this.ctx.createLinearGradient(-40, 0, 40, 0);
      grad.addColorStop(0, kiteData.primaryColor);
      grad.addColorStop(1, kiteData.secondaryColor);
      this.ctx.fillStyle = grad;
      this.ctx.fill();
      this.ctx.strokeStyle = '#222';
      this.ctx.lineWidth = 1.5;
      this.ctx.stroke();

      // Spine & Bow
      this.ctx.strokeStyle = '#6b4423';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.moveTo(0, -42);
      this.ctx.lineTo(0, 42);
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.moveTo(-35, 0);
      this.ctx.quadraticCurveTo(0, -22, 35, 0);
      this.ctx.stroke();

      // Tail
      this.ctx.beginPath();
      this.ctx.moveTo(-10, 38);
      this.ctx.lineTo(10, 38);
      this.ctx.lineTo(0, 52);
      this.ctx.closePath();
      this.ctx.fillStyle = kiteData.secondaryColor;
      this.ctx.fill();
    } else {
      // Classic fallback
      const size = 38;
      this.ctx.beginPath();
      this.ctx.moveTo(0, -size);
      this.ctx.lineTo(size, 0);
      this.ctx.lineTo(0, size);
      this.ctx.lineTo(-size, 0);
      this.ctx.closePath();
      this.ctx.fillStyle = kiteData.primaryColor;
      this.ctx.fill();
    }

    this.ctx.restore();
  }
}

window.gameEngine = new KiteGameEngine();
