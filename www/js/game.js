// www/js/game.js - 3D Real-Physics Kite Engine with Live AR Camera Sky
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

    // Player Kite State
    this.player = {
      x: this.W * 0.35,
      y: this.H * 0.45,
      vx: 0,
      vy: 0,
      angle: 0,
      stringLength: 350, // Depth
      tension: 1.0,
      isCut: false
    };

    // AI Opponent Kite State
    this.opponent = {
      x: this.W * 0.65,
      y: this.H * 0.40,
      vx: 0,
      vy: 0,
      angle: 0,
      stringLength: 380,
      tension: 1.0,
      isCut: false
    };

    this.init();
  }

  init() {
    this.resize();
    window.addEventListener('resize', () => this.resize());

    // Initialize Camera immediately
    this.initCamera();

    // Hook Camera Toggle Button
    const btnToggleSky = document.getElementById('btn-toggle-sky');
    if (btnToggleSky) {
      btnToggleSky.addEventListener('click', () => {
        this.isCameraActive = !this.isCameraActive;
        btnToggleSky.innerText = this.isCameraActive ? '📸 AR Sky: ON' : '⛅ Sky: Virtual';
        if (this.isCameraActive) {
          this.initCamera();
        }
      });
    }

    // Start 60 FPS Render Loop
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    this.W = this.canvas.width = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
  }

  initCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.log('Camera API not supported on this browser/webview');
      this.isCameraActive = false;
      return;
    }

    // Request Rear Camera (Back Facing)
    navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false
    }).then(stream => {
      this.cameraStream = stream;
      this.video.srcObject = stream;
      this.video.setAttribute('playsinline', true);
      this.video.play().catch(() => {});
      this.isCameraActive = true;
      console.log('✅ Real Sky AR Camera Stream Active!');
    }).catch(err => {
      console.warn('Camera access denied or unavailable, using virtual sky:', err);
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

    if (window.soundEngine) {
      window.soundEngine.playFestivalBGM();
    }
  }

  loop(timestamp) {
    this.update();
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }

  update() {
    if (!this.isGameRunning) return;

    // Read Joystick inputs from window.gameControls
    const steer = window.gameControls ? window.gameControls.steer : 0;
    const pitch = window.gameControls ? window.gameControls.pitch : 0;
    const isDheel = window.gameControls ? window.gameControls.isDheel : false;
    const isKheencha = window.gameControls ? window.gameControls.isKheencha : false;

    // Dheel: Releases thread -> kite moves further away -> scales down
    if (isDheel && this.player.stringLength < 1400) {
      this.player.stringLength += 3.5;
      if (window.soundEngine && Math.random() < 0.15) window.soundEngine.playDheel();
    }

    // Kheencha: Pulls thread hard -> kite rushes closer -> scales up
    if (isKheencha && this.player.stringLength > 120) {
      this.player.stringLength -= 4.5;
      this.player.y -= 1.8; // Quick lift on pull
      if (window.soundEngine && Math.random() < 0.2) window.soundEngine.playKheencha();
    }

    // Player Kite Movement (Wind Drift + Controls)
    if (!this.player.isCut) {
      this.player.vx = steer * 7.5;
      this.player.vy = pitch * 6.5 + (Math.sin(Date.now() * 0.003) * 0.6);
      this.player.angle = steer * 0.45;

      this.player.x += this.player.vx;
      this.player.y += this.player.vy;

      // Screen Boundary Clamping (Never leaves screen)
      this.player.x = Math.max(50, Math.min(this.W - 50, this.player.x));
      this.player.y = Math.max(50, Math.min(this.H - 90, this.player.y));
    } else {
      // Cut kite drifting away
      this.player.y += 2.5;
      this.player.x += 1.8;
      this.player.stringLength += 5;
    }

    // AI Opponent Movement
    if (!this.opponent.isCut) {
      const targetX = this.player.x + (Math.sin(Date.now() * 0.002) * 80);
      const targetY = this.player.y + (Math.cos(Date.now() * 0.0025) * 60);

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

    // Pecha / Cutting Detection
    this.checkPechaCollision(isKheencha);
  }

  checkPechaCollision(isPlayerPulling) {
    if (this.player.isCut || this.opponent.isCut) return;

    const dx = this.player.x - this.opponent.x;
    const dy = this.player.y - this.opponent.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // If strings cross
    if (dist < 55 && Math.abs(this.player.stringLength - this.opponent.stringLength) < 120) {
      if (window.soundEngine && Math.random() < 0.25) {
        window.soundEngine.playManjaGrind();
      }

      // Player cuts opponent if pulling hard with better speed
      if (isPlayerPulling && Math.random() < 0.05) {
        this.opponent.isCut = true;
        if (window.soundEngine) {
          window.soundEngine.playCutSound();
          setTimeout(() => window.soundEngine.playKaiPoCheVoice(), 200);
        }
        if (window.gameData) {
          window.gameData.coins += 150;
          window.gameData.save();
          const coinBadge = document.getElementById('hud-coin-count');
          if (coinBadge) coinBadge.innerText = window.gameData.coins;
        }
        alert('🎉 KAI PO CHEEE! Aapne opponent ki patang kaat di! (+150 Coins)');
      }
    }
  }

  render() {
    this.ctx.clearRect(0, 0, this.W, this.H);

    // 1. Draw Background: Real Camera Video OR Virtual Sky
    if (this.isCameraActive && this.video.readyState >= 2) {
      // Draw Live Rear Camera Frame
      this.ctx.drawImage(this.video, 0, 0, this.W, this.H);
    } else {
      // Virtual Sunset Sky
      const skyGrad = this.ctx.createLinearGradient(0, 0, 0, this.H);
      skyGrad.addColorStop(0, '#1a002c');
      skyGrad.addColorStop(0.5, '#b23b00');
      skyGrad.addColorStop(1, '#ffaa00');
      this.ctx.fillStyle = skyGrad;
      this.ctx.fillRect(0, 0, this.W, this.H);

      // Distant Rooftops Silhouette
      this.ctx.fillStyle = 'rgba(18, 10, 28, 0.85)';
      for (let x = 0; x < this.W; x += 60) {
        const roofH = 40 + Math.sin(x * 0.1) * 20;
        this.ctx.fillRect(x, this.H - roofH, 55, roofH);
      }
    }

    // 2. Draw Strings
    this.drawString(0, this.H, this.player.x, this.player.y, '#ffea00', this.player.isCut);
    this.drawString(this.W, this.H, this.opponent.x, this.opponent.y, '#00e5ff', this.opponent.isCut);

    // 3. Draw Kites with 3D Depth Scale
    const playerScale = Math.max(0.35, Math.min(1.8, 420 / this.player.stringLength));
    this.drawKite(this.player.x, this.player.y, playerScale, this.player.angle, '#ff3300', '#ffaa00');

    const oppScale = Math.max(0.35, Math.min(1.8, 420 / this.opponent.stringLength));
    this.drawKite(this.opponent.x, this.opponent.y, oppScale, this.opponent.angle, '#00c853', '#b2ff59');
  }

  drawString(startX, startY, endX, endY, color, isCut) {
    if (isCut) return;
    this.ctx.save();
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(startX, startY);
    // Cattenary line sag (realistic thread curve)
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2 + 35;
    this.ctx.quadraticCurveTo(midX, midY, endX, endY);
    this.ctx.stroke();
    this.ctx.restore();
  }

  drawKite(x, y, scale, angle, primaryColor, secondaryColor) {
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(angle);
    this.ctx.scale(scale, scale);

    const size = 38;

    // Kite Diamond Body
    this.ctx.beginPath();
    this.ctx.moveTo(0, -size);
    this.ctx.lineTo(size, 0);
    this.ctx.lineTo(0, size);
    this.ctx.lineTo(-size, 0);
    this.ctx.closePath();

    const grad = this.ctx.createLinearGradient(-size, 0, size, 0);
    grad.addColorStop(0, primaryColor);
    grad.addColorStop(1, secondaryColor);
    this.ctx.fillStyle = grad;
    this.ctx.fill();
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();

    // Bamboo Center Spines
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1.5;
    this.ctx.beginPath();
    this.ctx.moveTo(0, -size);
    this.ctx.lineTo(0, size);
    this.ctx.stroke();

    // Curved Horizontal Bow
    this.ctx.beginPath();
    this.ctx.moveTo(-size, 0);
    this.ctx.quadraticCurveTo(0, -size * 0.45, size, 0);
    this.ctx.stroke();

    // Triangular Tail (Punch)
    this.ctx.beginPath();
    this.ctx.moveTo(-10, size);
    this.ctx.lineTo(10, size);
    this.ctx.lineTo(0, size + 16);
    this.ctx.closePath();
    this.ctx.fillStyle = '#ffea00';
    this.ctx.fill();

    this.ctx.restore();
  }
}

window.gameEngine = new KiteGameEngine();
