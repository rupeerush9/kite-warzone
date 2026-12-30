// ============ KITE WARZONE — SOUND SYSTEM ============
let audioCtx = null;
let windNoise = null;
let windGain = null;
let soundEnabled = true;

function getAudioCtx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

// ---------- Wind Ambience (hawa ki awaaz) ----------
function startWindSound() {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.3;
    }
    windNoise = ctx.createBufferSource();
    windNoise.buffer = buffer;
    windNoise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.5;
    windGain = ctx.createGain();
    windGain.gain.value = 0.03;
    windNoise.connect(filter);
    filter.connect(windGain);
    windGain.connect(ctx.destination);
    windNoise.start();
  } catch(e) {}
}

function updateWindVolume(windSpeed) {
  if (windGain) {
    windGain.gain.value = 0.01 + windSpeed * 0.06;
  }
}

function stopWindSound() {
  if (windNoise) {
    try { windNoise.stop(); } catch(e) {}
    windNoise = null;
  }
}

// ---------- SFX ----------
function playSFX(type) {
  if (!soundEnabled) return;
  try {
    const ctx = getAudioCtx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);

    switch(type) {
      case 'cut': // Patang kati!
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(800, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.4);
        g.gain.setValueAtTime(0.2, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        o.start(); o.stop(ctx.currentTime + 0.4);
        break;

      case 'grind': // Manja grind
        o.type = 'sawtooth';
        o.frequency.value = 60 + Math.random() * 80;
        g.gain.setValueAtTime(0.05, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
        o.start(); o.stop(ctx.currentTime + 0.06);
        break;

      case 'cheer': // Kai Po Che!
        [523, 659, 784, 1047].forEach((f, i) => {
          const oo = ctx.createOscillator();
          const gg = ctx.createGain();
          oo.connect(gg); gg.connect(ctx.destination);
          oo.type = 'triangle';
          oo.frequency.value = f;
          gg.gain.setValueAtTime(0, ctx.currentTime + i * 0.1);
          gg.gain.linearRampToValueAtTime(0.15, ctx.currentTime + i * 0.1 + 0.02);
          gg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.3);
          oo.start(ctx.currentTime + i * 0.1);
          oo.stop(ctx.currentTime + i * 0.1 + 0.3);
        });
        break;

      case 'dheel': // Thread release
        o.type = 'sine';
        o.frequency.setValueAtTime(300, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.1);
        g.gain.setValueAtTime(0.08, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        o.start(); o.stop(ctx.currentTime + 0.15);
        break;

      case 'kheencha': // Thread pull
        o.type = 'square';
        o.frequency.setValueAtTime(200, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.08);
        g.gain.setValueAtTime(0.1, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        o.start(); o.stop(ctx.currentTime + 0.1);
        break;

      case 'spawn': // New enemy
        o.type = 'triangle';
        o.frequency.setValueAtTime(400, ctx.currentTime);
        o.frequency.linearRampToValueAtTime(600, ctx.currentTime + 0.15);
        g.gain.setValueAtTime(0.06, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
        o.start(); o.stop(ctx.currentTime + 0.2);
        break;

      case 'gameover': // Sad sound
        o.type = 'sine';
        o.frequency.setValueAtTime(400, ctx.currentTime);
        o.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 1);
        g.gain.setValueAtTime(0.15, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
        o.start(); o.stop(ctx.currentTime + 1);
        break;

      case 'combo': // Combo bonus
        [880, 1100, 1320].forEach((f, i) => {
          const oo = ctx.createOscillator();
          const gg = ctx.createGain();
          oo.connect(gg); gg.connect(ctx.destination);
          oo.type = 'sine';
          oo.frequency.value = f;
          gg.gain.setValueAtTime(0, ctx.currentTime + i * 0.06);
          gg.gain.linearRampToValueAtTime(0.12, ctx.currentTime + i * 0.06 + 0.01);
          gg.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.06 + 0.15);
          oo.start(ctx.currentTime + i * 0.06);
          oo.stop(ctx.currentTime + i * 0.06 + 0.15);
        });
        break;

      case 'click': // UI button
        o.type = 'square';
        o.frequency.value = 800;
        g.gain.setValueAtTime(0.05, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);
        o.start(); o.stop(ctx.currentTime + 0.03);
        break;
    }
  } catch(e) {}
}

// ---------- Vibration ----------
function vibrate(pattern) {
  if (navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

// ---------- Toggle Sound ----------
function toggleSound() {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) stopWindSound();
  else if (state.mode === 'playing') startWindSound();
  return soundEnabled;
}
