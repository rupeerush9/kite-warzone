/* Kite Warzone - Real-time Friend Room Multiplayer */
(function () {
  class MultiplayerManager {
    constructor() {
      this.roomCode = null;
      this.role = null;
      this.timer = null;
      this.busy = false;
      this.api = '/api/multiplayer';
      this.setupListeners();
    }
    async request(path, options = {}) {
      const response = await fetch(this.api + path, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.success === false) throw new Error(data.error || 'Server error');
      return data;
    }
    setupListeners() {
      const open = document.getElementById('btn-open-multi');
      const close = document.getElementById('btn-close-multi');
      const host = document.getElementById('btn-host-room');
      const join = document.getElementById('btn-join-room');
      const copy = document.getElementById('btn-copy-code');
      if (open) open.onclick = () => window.GameActions.openMultiplayer();
      if (close) close.onclick = () => window.GameActions.closeMultiplayer();
      if (host) host.onclick = () => this.createRoom();
      if (join) join.onclick = () => this.joinRoom();
      if (copy) copy.onclick = () => this.copyCode();
    }
    showStatus(message, error = false) {
      const el = document.getElementById('multi-status');
      if (el) {
        el.textContent = message;
        el.style.color = error ? '#ff7070' : '#7CFFB2';
      }
    }
    async createRoom() {
      try {
        this.showStatus('Room ban raha hai...');
        const result = await this.request('/create', { method: 'POST', body: '{}' });
        this.roomCode = result.roomCode;
        this.role = 'host';
        document.getElementById('room-code-display').textContent = this.roomCode;
        this.showStatus('Room ready! Friend ko code bhejo. Friend join karega toh battle shuru hogi.');
        this.startGame();
        this.startSync();
      } catch (error) {
        this.showStatus(error.message + ' — server URL/deployment check karo.', true);
      }
    }
    async joinRoom() {
      const input = document.getElementById('input-join-code');
      const code = (input ? input.value : '').trim().toUpperCase();
      if (!code) return this.showStatus('Pehle friend ka room code daalo.', true);
      try {
        this.showStatus('Room join ho raha hai...');
        const result = await this.request('/join', { method: 'POST', body: JSON.stringify({ roomCode: code }) });
        this.roomCode = result.roomCode;
        this.role = 'guest';
        this.showStatus('Room join ho gaya! Battle shuru.');
        this.startGame();
        this.startSync();
      } catch (error) {
        this.showStatus(error.message, true);
      }
    }
    startGame() {
      document.getElementById('screen-multi').classList.remove('active');
      document.getElementById('screen-start').classList.remove('active');
      document.getElementById('hud-container').style.display = 'block';
      window.GameActions.initEngine();
      window.GameActions.startMultiplayerGame();
    }
    getState() {
      const game = window.GameActions.getEngine();
      if (!game || !game.player) return null;
      const k = game.player;
      return { x: k.x / game.W, y: k.y / game.H, angle: k.angle,
        stringLength: k.stringLength, tension: k.tension, cut: k.cut };
    }
    startSync() {
      if (this.timer) clearInterval(this.timer);
      this.timer = setInterval(() => this.sync(), 120);
      this.sync();
    }
    async sync() {
      if (!this.roomCode || this.busy) return;
      const state = this.getState();
      if (!state) return;
      this.busy = true;
      try {
        const result = await this.request('/state', { method: 'POST',
          body: JSON.stringify({ roomCode: this.roomCode, role: this.role, state }) });
        const game = window.GameActions.getEngine();
        if (game) {
          game.isMultiplayer = true;
          game.remoteOpponent = result.opponent || null;
          const badge = document.getElementById('opponent-status-badge');
          if (badge) badge.textContent = result.opponentConnected ? '🌐 FRIEND CONNECTED' : '⌛ WAITING FOR FRIEND';
        }
      } catch (error) {
        this.showStatus('Connection lost: ' + error.message, true);
      } finally { this.busy = false; }
    }
    async copyCode() {
      if (!this.roomCode) return this.showStatus('Pehle room create karo.', true);
      try {
        await navigator.clipboard.writeText(this.roomCode);
        this.showStatus('Room code copied: ' + this.roomCode);
      } catch (_) { this.showStatus('Room code: ' + this.roomCode); }
    }
    async leave() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      if (this.roomCode) {
        try { await this.request('/leave', { method: 'POST',
          body: JSON.stringify({ roomCode: this.roomCode, role: this.role }) }); } catch (_) {}
      }
      this.roomCode = null; this.role = null;
      const game = window.GameActions.getEngine();
      if (game) { game.isMultiplayer = false; game.remoteOpponent = null; game.enemy = game.createKite(false); }
    }
  }
  window.multiplayerManager = new MultiplayerManager();
})();