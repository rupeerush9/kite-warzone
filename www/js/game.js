
// www/js/game.js
// FINAL MERGED VERSION
// Realistic Kite Physics + Unlimited Distance + Original Kite Design

class KiteGameEngine {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.video = document.getElementById('camera-video');

    this.isCameraActive = true;
    this.cameraStream = null;
    this.isGameRunning = false;

    this.imageCache = {};
    this.lastTime = 0;
    this.time = 0;

    this.W = window.innerWidth;
    this.H = window.innerHeight;

    this.windX = 0;
    this.windY = 0;
    this.gust = 0;

    this.player = this.newKite(0.35, 0.45, 350);
    this.opponent = this.newKite(0.65, 0.40, 380);

    this.init();
  }

  newKite(px, py, dist) {
    const x = this.W * px;
    const y = this.H * py;

    return {
      x,
      y,
      vx: 0,
      vy: 0,
      angle: 0,
      stringLength: dist,
      tension: 0.5,
      sag: 35,
      isCut: false,
      tail: Array.from(
        { length: 12 },
        () => ({ x, y })
      )
    };
  }

  init() {
    this.resize();

    window.addEventListener('resize', () => this.resize());

    this.initCamera();

    const btn = document.getElementById('btn-toggle-sky');

    if (btn) {
      btn.addEventListener('click', () => {
        this.isCameraActive = !this.isCameraActive;

        btn.innerText = this.isCameraActive
          ? '📸 AR Sky: ON'
          : '⛅ Sky: Virtual';

        if (this.isCameraActive) {
          this.initCamera();
        }
      });
    }

    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    this.W = this.canvas.width = window.innerWidth;
    this.H = this.canvas.height = window.innerHeight;
  }

  initCamera() {
    if (this.cameraStream) return;

    if (
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      this.isCameraActive = false;
      return;
    }

    navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' }
      },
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

      if (btn) {
        btn.innerText = '⛅ Sky: Virtual';
      }
    });
  }

  startMatch() {
    this.player = this.newKite(0.35, 0.45, 350);
    this.opponent = this.newKite(0.65, 0.40, 380);

    this.isGameRunning = true;

    const coins = document.getElementById('hud-coin-count');

    if (coins && window.gameData) {
      coins.innerText = window.gameData.coins;
    }

    if (window.soundEngine) {
      window.soundEngine.playFestivalBGM();
    }
  }

  loop(now) {
    const dt = this.lastTime
      ? Math.min(3, (now - this.lastTime) / 16.67)
      : 1;

    this.lastTime = now;
    this.time += dt / 60;

    if (this.isGameRunning) {
      this.update(dt);
    }

    this.render(dt);

    requestAnimationFrame((t) => this.loop(t));
  }

  // Distance ke hisaab se kite size
  getScale(kite) {
    return Math.max(
      0.04,
      Math.min(
        2.4,
        0.9 * Math.pow(
          350 / Math.max(70, kite.stringLength),
          0.8
        )
      )
    );
  }

  update(dt) {
    const c = window.gameControls || {};

    const steer = c.steer || 0;
    const pitch = c.pitch || 0;

    const p = this.player;
    const o = this.opponent;

    const t = this.time;

    const isDheel = !!c.isDheel;
    const isKheencha = !!c.isKheencha;

    // ---------------------------------
    // WIND + REALISTIC GUST
    // ---------------------------------

    this.gust =
      Math.sin(t * 0.9) * 0.35 +
      Math.sin(t * 2.3 + 1.4) * 0.18 +
      Math.sin(t * 4.7) * 0.06;

    this.windX = 0.45 + this.gust;

    this.windY =
      -0.18 +
      Math.cos(t * 1.3) * 0.22 +
      Math.sin(t * 3.7) * 0.08;

    // ---------------------------------
    // UNLIMITED STRING DISTANCE
    // ---------------------------------

    if (isDheel && !isKheencha) {
      p.stringLength +=
        (4.2 + Math.abs(this.windX) * 1.2) * dt;

      p.tension = Math.max(
        0.05,
        p.tension - 0.05 * dt
      );

      if (
        window.soundEngine &&
        Math.random() < 0.08
      ) {
        window.soundEngine.playDheel();
      }
    }

    if (isKheencha) {
      p.stringLength = Math.max(
        70,
        p.stringLength - 5.2 * dt
      );

      p.tension = Math.min(
        1,
        p.tension + 0.06 * dt
      );

      if (
        window.soundEngine &&
        Math.random() < 0.12
      ) {
        window.soundEngine.playKheencha();
      }
    }

    if (!isDheel && !isKheencha) {
      p.tension +=
        (0.45 - p.tension) * 0.03 * dt;
    }

    // ---------------------------------
    // PLAYER REALISTIC MOVEMENT
    // ---------------------------------

    if (!p.isCut) {
      const depth = Math.max(
        0.25,
        Math.min(
          1.2,
          420 / Math.max(70, p.stringLength)
        )
      );

      let targetVX;
      let targetVY;
      let grip;

      if (isKheencha) {
        targetVX =
          Math.sin(p.angle) * 9 +
          steer * 3;

        targetVY =
          -Math.cos(p.angle) * 7 +
          pitch * 3;

        grip = 0.14;

      } else if (isDheel) {
        targetVX =
          steer * 2.5 +
          this.windX * 2.2;

        targetVY =
          pitch * 2 +
          0.7 +
          this.windY * 1.5;

        grip = 0.035;

      } else {
        targetVX =
          steer * 6.5 +
          this.windX;

        targetVY =
          pitch * 5.5 +
          this.windY;

        grip = 0.07;
      }

      this.moveKite(
        p,
        targetVX * depth,
        targetVY * depth,
        grip,
        dt
      );

      // Turning tilt
      let targetAngle =
        steer * 1.1 +
        Math.sin(t * 4) *
        (isDheel ? 0.45 : 0.08);

      if (isKheencha) {
        targetAngle = steer * 1.3;
      }

      p.angle +=
        (targetAngle - p.angle) *
        0.08 * dt;

      // String sag
      const targetSag = isKheencha
        ? 5
        : isDheel
        ? 110
        : 35;

      p.sag +=
        (targetSag - p.sag) *
        0.1 * dt;

    } else {
      p.y += 2.5 * dt;
      p.x += 1.8 * dt;
      p.stringLength += 6 * dt;
      p.angle += 0.03 * dt;
    }

    // ---------------------------------
    // OPPONENT AI
    // ---------------------------------

    if (!o.isCut) {
      const tx =
        p.x +
        Math.sin(t * 1.6) * 120;

      const ty =
        p.y +
        Math.cos(t * 2.1) * 80;

      const vx =
        Math.max(
          -5,
          Math.min(5, (tx - o.x) * 0.03)
        ) + this.windX;

      const vy =
        Math.max(
          -4,
          Math.min(4, (ty - o.y) * 0.03)
        ) + this.windY;

      this.moveKite(
        o,
        vx,
        vy,
        0.06,
        dt
      );

      o.angle +=
        (vx * 0.12 - o.angle) *
        0.07 * dt;

      o.sag +=
        (45 - o.sag) * 0.06 * dt;

      o.stringLength +=
        (p.stringLength - o.stringLength) *
        0.008 * dt;

    } else {
      o.x -= 1.5 * dt;
      o.y += 2.5 * dt;
      o.stringLength += 6 * dt;
      o.angle += 0.06 * dt;
    }

    this.checkPecha(isKheencha, dt);
  }

  // ---------------------------------
  // MOVEMENT + SCREEN BOUNDARY
  // ---------------------------------

  moveKite(k, targetVX, targetVY, grip, dt) {
    const blend = Math.min(1, grip * dt);

    k.vx += (targetVX - k.vx) * blend;
    k.vy += (targetVY - k.vy) * blend;

    k.x += k.vx * dt;
    k.y += k.vy * dt;

    const margin = 20 + 30 * this.getScale(k);

    const x = Math.max(
      margin,
      Math.min(this.W - margin, k.x)
    );

    const y = Math.max(
      margin,
      Math.min(this.H - 90, k.y)
    );

    if (x !== k.x) k.vx *= -0.2;
    if (y !== k.y) k.vy *= -0.2;

    k.x = x;
    k.y = y;
  }

  // ---------------------------------
  // KITE CUTTING
  // ---------------------------------

  checkPecha(isPulling, dt) {
    const p = this.player;
    const o = this.opponent;

    if (p.isCut || o.isCut) return;

    const reach =
      20 + 40 * Math.min(1.3, this.getScale(p));

    const near =
      Math.hypot(
        p.x - o.x,
        p.y - o.y
      ) < reach;

    const sameDepth =
      Math.abs(p.stringLength - o.stringLength) <
      Math.max(120, p.stringLength * 0.25);

    if (!near || !sameDepth) return;

    if (
      window.soundEngine &&
      Math.random() < 0.25
    ) {
      window.soundEngine.playManjaGrind();
    }

    if (isPulling && Math.random() < 0.05 * dt) {
      o.isCut = true;

      if (window.soundEngine) {
        window.soundEngine.playCutSound();

        setTimeout(() => {
          if (window.soundEngine) {
            window.soundEngine.playKaiPoCheVoice();
          }
        }, 200);
      }

      if (window.gameData) {
        window.gameData.coins += 150;
        window.gameData.save();

        const coins =
          document.getElementById('hud-coin-count');

        if (coins) {
          coins.innerText = window.gameData.coins;
        }
      }

      alert(
        '🎉 KAI PO CHEEE! Opponent ki patang kaat di! (+150 Coins)'
      );

      if (window.gameControls) {
        window.gameControls.isKheencha = false;
      }
    }
  }

  // ---------------------------------
  // SVG KITE IMAGE SUPPORT
  // ---------------------------------

  getKiteImage(kite) {
    if (!kite || !kite.svg || !kite.id) {
      return null;
    }

    if (!this.imageCache[kite.id]) {
      const img = new Image();

      let svg = kite.svg;

      if (!svg.includes('xmlns=')) {
        svg = svg.replace(
          '<svg',
          '<svg xmlns="http://www.w3.org/2000/svg"'
        );
      }

      img.src =
        'data:image/svg+xml;charset=utf-8,' +
        encodeURIComponent(svg);

      this.imageCache[kite.id] = img;
    }

    return this.imageCache[kite.id];
  }

  // ---------------------------------
  // MAIN RENDER
  // ---------------------------------

  render(dt) {
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.W, this.H);

    if (
      this.isCameraActive &&
      this.video &&
      this.video.readyState >= 2
    ) {
      ctx.drawImage(
        this.video,
        0,
        0,
        this.W,
        this.H
      );

    } else {
      const sky = ctx.createLinearGradient(
        0, 0, 0, this.H
      );

      sky.addColorStop(0, '#1a002c');
      sky.addColorStop(0.5, '#b23b00');
      sky.addColorStop(1, '#ffaa00');

      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, this.W, this.H);
    }

    const data = window.gameData;

    const myKite =
      data && data.kites
        ? data.kites[data.equippedKite - 1]
        : null;

    const myManja =
      data && data.manjas
        ? data.manjas[data.equippedManja - 1]
        : null;

    const enemyKite =
      data && data.kites
        ? data.kites[12]
        : null;

    // Strings
    this.drawString(
      0,
      this.H,
      this.player,
      myManja ? myManja.threadColor : '#ffea00'
    );

    this.drawString(
      this.W,
      this.H,
      this.opponent,
      '#00e5ff'
    );

    // Opponent tail + kite
    this.drawKite(
      this.opponent,
      enemyKite,
      dt
    );

    // Player tail + kite
    this.drawKite(
      this.player,
      myKite,
      dt
    );

    // Distance meter
    if (this.isGameRunning) {
      ctx.save();

      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;

      const text =
        '📏 Doori: ' +
        Math.round(this.player.stringLength / 10) +
        ' m';

      ctx.strokeText(
        text,
        this.W / 2,
        64
      );

      ctx.fillText(
        text,
        this.W / 2,
        64
      );

      ctx.restore();
    }
  }

  // ---------------------------------
  // REALISTIC STRING
  // ---------------------------------

  drawString(startX, startY, kite, color) {
    if (kite.isCut) return;

    const ctx = this.ctx;

    ctx.save();

    ctx.strokeStyle = color;

    ctx.lineWidth = Math.max(
      0.6,
      Math.min(2, this.getScale(kite) * 1.8)
    );

    ctx.beginPath();

    ctx.moveTo(startX, startY);

    const midX = (startX + kite.x) / 2;
    const midY = (startY + kite.y) / 2;

    const sag = Math.max(
      4,
      kite.sag
    );

    const windShift =
      Math.sin(this.time * 2 + startX) *
      Math.min(24, kite.stringLength * 0.006);

    ctx.quadraticCurveTo(
      midX + windShift,
      midY + sag,
      kite.x,
      kite.y
    );

    ctx.stroke();

    ctx.restore();
  }

  // ---------------------------------
  // ORIGINAL KITE + ANIMATED TAIL
  // ---------------------------------

  drawKite(k, kite, dt) {
    const ctx = this.ctx;

    const s = this.getScale(k);

    const color =
      kite && kite.secondaryColor
        ? kite.secondaryColor
        : '#ffea00';

    // Tail root
    const root = {
      x: k.x - Math.sin(k.angle) * 55 * s,
      y: k.y + Math.cos(k.angle) * 55 * s
    };

    k.tail[0].x = root.x;
    k.tail[0].y = root.y;

    const segmentLength = 7 * s;

    // 12 segment tail animation
    for (let i = 1; i < k.tail.length; i++) {
      const point = k.tail[i];
      const prev = k.tail[i - 1];

      point.x +=
        Math.sin(this.time * 9 - i * 0.7) *
        s * dt;

      point.y += 1.8 * s * dt;

      const dx = point.x - prev.x;
      const dy = point.y - prev.y;

      const distance = Math.hypot(dx, dy) || 1;

      point.x =
        prev.x +
        (dx / distance) * segmentLength;

      point.y =
        prev.y +
        (dy / distance) * segmentLength;
    }

    // Draw tail
    ctx.save();

    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.8, 3 * s);

    ctx.beginPath();
    ctx.moveTo(root.x, root.y);

    k.tail.forEach(point => {
      ctx.lineTo(point.x, point.y);
    });

    ctx.stroke();

    ctx.restore();

    // Kite body
    ctx.save();

    ctx.translate(k.x, k.y);
    ctx.rotate(k.angle);

    const bank =
      1 - Math.min(0.3, Math.abs(k.vx) * 0.035);

    const flutter =
      1 + Math.sin(this.time * 22) * 0.025;

    ctx.scale(
      s * bank,
      s * flutter
    );

    // Prefer original SVG artwork
    const img =
      kite && kite.svg
        ? this.getKiteImage(kite)
        : null;

    if (
      img &&
      img.complete &&
      img.naturalWidth > 0
    ) {
      ctx.drawImage(
        img,
        -50,
        -48,
        100,
        130
      );

    } else if (
      kite &&
      kite.points &&
      kite.points.length > 0
    ) {
      // Procedural original shop design
      const pts = kite.points;

      ctx.beginPath();

      ctx.moveTo(
        pts[0][0] - 50,
        pts[0][1] - 48
      );

      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(
          pts[i][0] - 50,
          pts[i][1] - 48
        );
      }

      ctx.closePath();

      const grad = ctx.createLinearGradient(
        -40, 0, 40, 0
      );

      grad.addColorStop(
        0,
        kite.primaryColor || '#ff4500'
      );

      grad.addColorStop(
        1,
        kite.secondaryColor || '#ffaa00'
      );

      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Bamboo spine
      ctx.strokeStyle = '#6b4423';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(0, -42);
      ctx.lineTo(0, 42);
      ctx.stroke();

      // Curved bow
      ctx.beginPath();

      ctx.moveTo(-35, 0);

      ctx.quadraticCurveTo(
        0,
        -22 + Math.sin(this.time * 5) * 1.5,
        35,
        0
      );

      ctx.stroke();

    } else {
      // Safe fallback kite
      ctx.fillStyle =
        kite && kite.primaryColor
          ? kite.primaryColor
          : '#ff4500';

      ctx.beginPath();

      ctx.moveTo(0, -42);
      ctx.lineTo(42, 0);
      ctx.lineTo(0, 42);
      ctx.lineTo(-42, 0);

      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#222';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Fluttering tail ribbon
    const tailFlutter =
      Math.sin(this.time * 6.5 + k.x * 0.01) * 7;

    ctx.beginPath();

    ctx.moveTo(0, 50);

    ctx.quadraticCurveTo(
      tailFlutter,
      63,
      -tailFlutter * 0.7,
      78
    );

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.restore();
  }
}

window.gameEngine = new KiteGameEngine();
