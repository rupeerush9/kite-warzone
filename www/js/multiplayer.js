// ============ KITE WARZONE — MULTIPLAYER (Room System) ============
const MP = {
  db: null,
  roomCode: null,
  playerId: null,
  isHost: false,
  hostId: null,
  inRoom: false,
  players: {},
  status: 'lobby',
  refs: [],
  lastSync: 0,
  matchActive: false,

  init() {
    if (!fbReady) return false;
    this.db = firebase.database();
    this.playerId = localStorage.getItem('kw_pid');
    if (!this.playerId) {
      this.playerId = 'p' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem('kw_pid', this.playerId);
    }
    return true;
  },

  genCode() {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let c = '';
    for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
    return c;
  },

  async createRoom() {
    if (!this.init()) { alert('❌ Firebase config set nahi hai!\n\nwww/js/firebase-config.js me apna config paste karo.'); return false; }
    if (!navigator.onLine) { alert('❌ Internet nahi hai!'); return false; }
    let code = this.genCode();
    const ref = this.db.ref('rooms/' + code);
    const snap = await ref.get();
    if (snap.exists()) { code = this.genCode(); } // collision retry
    this.roomCode = code;
    await ref.set({ host: this.playerId, status: 'lobby', createdAt: Date.now() });
    await this.joinAsPlayer();
    this.listenRoom();
    playSFX('cheer');
    return true;
  },

  async joinRoom(code) {
    if (!this.init()) { alert('❌ Firebase config set nahi hai!'); return false; }
    if (!navigator.onLine) { alert('❌ Internet nahi hai!'); return false; }
    code = (code || '').trim().toUpperCase();
    if (code.length !== 6) { alert('❌ Code 6 characters ka hota hai!'); return false; }
    const ref = this.db.ref('rooms/' + code);
    const snap = await ref.get();
    if (!snap.exists()) { alert('❌ Room nahi mila! Code check karo.'); return false; }
    const room = snap.val();
    if (room.status === 'playing') { alert('❌ Match chal raha hai!\nThoda wait karo, lobby aane pe join hoga.'); return false; }
    const count = room.players ? Object.keys(room.players).length : 0;
    if (count >= 10) { alert('❌ Room FULL hai! (10 players max)'); return false; }
    this.roomCode = code;
    await this.joinAsPlayer();
    this.listenRoom();
    playSFX('cheer');
    return true;
  },

  async joinAsPlayer() {
    const pRef = this.db.ref(`rooms/${this.roomCode}/players/${this.playerId}`);
    await pRef.set({
      name: store.name, kite: store.equipKite, manja: store.equipManja,
      alive: true, cuts: 0, x: .5, y: .35, ax: .5, angle: 0, tension: 0, kheench: false
    });
    pRef.onDisconnect().remove();
    this.inRoom = true;
  },

  listenRoom() {
    const roomRef = this.db.ref('rooms/' + this.roomCode);
    roomRef.on('value', snap => {
      const room = snap.val();
      if (!room) {
        if (this.inRoom) {
          this.cleanup();
          hideAllMenus(); showMenu($('mainMenu'));
          alert('🚪 Room band ho gaya.');
        }
        return;
      }
      this.hostId = room.host;
      this.isHost = (room.host === this.playerId);
      this.players = room.players || {};
      this.status = room.status;

      // Host migration — host chala gaya to pehla player host ban jaye
      if (room.players && !room.players[room.host]) {
        const ids = Object.keys(room.players);
        if (ids.length && ids[0] === this.playerId) {
          roomRef.child('host').set(this.playerId);
        }
      }

      updateLobbyUI();

      if (room.status === 'playing' && !this.matchActive) {
        hideAllMenus();
        startMultiplayerMatch();
      } else if (room.status === 'lobby') {
        this.matchActive = false;
        // apni patang reset karo
        const me = room.players && room.players[this.playerId];
        if (me && (me.alive === false || me.cuts > 0)) {
          roomRef.child('players/' + this.playerId).update({ alive: true, cuts: 0, cutBy: null });
        }
        if (state.mode === 'playing' || state.mode === 'mpend') backToLobbyUI();
      }
    });
    this.refs.push(roomRef);
  },

  // Apni patang ki position bhejo (10 baar/sec)
  sendState(k) {
    const now = performance.now();
    if (now - this.lastSync < 100 || !this.inRoom) return;
    this.lastSync = now;
    this.db.ref(`rooms/${this.roomCode}/players/${this.playerId}`).update({
      x: k.x / W, y: k.y / H, ax: k.anchorX / W,
      angle: +k.angle.toFixed(3), tension: +k.tension.toFixed(2),
      kheench: k.kheenching, alive: k.alive
    });
  },

  reportDeath(killerId) {
    if (!this.inRoom) return;
    this.db.ref(`rooms/${this.roomCode}/players/${this.playerId}`).update({
      alive: false, cutBy: killerId || null
    });
  },

  startMatch() { // sirf host
    if (!this.isHost || !this.inRoom) return;
    const updates = {};
    for (const pid in this.players) {
      updates[`rooms/${this.roomCode}/players/${pid}/alive`] = true;
      updates[`rooms/${this.roomCode}/players/${pid}/cuts`] = 0;
      updates[`rooms/${this.roomCode}/players/${pid}/cutBy`] = null;
    }
    updates[`rooms/${this.roomCode}/status`] = 'playing';
    this.db.ref().update(updates);
    playSFX('click');
  },

  backToLobby() { // sirf host — match ke baad
    if (!this.isHost || !this.inRoom) return;
    this.db.ref(`rooms/${this.roomCode}/status`).set('lobby');
    playSFX('click');
  },

  async leaveRoom() {
    if (!this.inRoom) return;
    const code = this.roomCode;
    this.cleanup();
    try {
      await this.db.ref(`rooms/${code}/players/${this.playerId}`).remove();
      const snap = await this.db.ref('rooms/' + code).get();
      const room = snap.val();
      if (room && (!room.players || Object.keys(room.players).length === 0)) {
        await this.db.ref('rooms/' + code).remove();
      }
    } catch (e) {}
    playSFX('click');
  },

  cleanup() {
    this.refs.forEach(r => { try { r.off(); } catch (e) {} });
    this.refs = [];
    this.inRoom = false; this.roomCode = null; this.isHost = false;
    this.matchActive = false; this.players = {};
  }
};

// ---------- LOBBY UI ----------
function hideAllMenus() {
  document.querySelectorAll('.menu').forEach(m => m.classList.remove('open'));
}

function updateLobbyUI() {
  if (!MP.inRoom) return;
  const codeEl = $('lobbyCode');
  if (!codeEl) return;
  codeEl.textContent = MP.roomCode;
  const ids = Object.keys(MP.players);
  $('lobbyCount').textContent = ids.length;
  const list = $('lobbyList');
  list.innerHTML = '';
  ids.forEach(id => {
    const p = MP.players[id];
    const kite = getKite(p.kite) || KITES[0];
    const row = document.createElement('div');
    row.className = 'lobby-row';
    row.innerHTML =
      `<span class="dot" style="background:${kite.color}"></span>` +
      `<b>${p.name || '???'}</b>` +
      (id === MP.playerId ? ' <span class="you">(TUM)</span>' : '') +
      (id === MP.hostId ? ' 👑' : '');
    list.appendChild(row);
  });
  $('btnStartMatch').style.display = MP.isHost ? 'block' : 'none';
  $('waitMsg').style.display = MP.isHost ? 'none' : 'block';
}

function backToLobbyUI() {
  stopWindSound();
  document.getElementById('hud').style.display = 'none';
  document.getElementById('controls').style.display = 'none';
  state.mode = 'menu';
  hideAllMenus();
  showMenu($('lobbyMenu'));
  updateLobbyUI();
}

// ---------- MP MENU BUTTONS ----------
window.addEventListener('load', () => {
  $('btnCreateRoom').onclick = async () => {
    store.name = $('nameInput').value.trim() || 'Player';
    saveStore();
    const btn = $('btnCreateRoom');
    btn.textContent = '⏳ BAN RAHA HAI...';
    const ok = await MP.createRoom();
    btn.textContent = '➕ CREATE ROOM';
    if (ok) { hideAllMenus(); showMenu($('lobbyMenu')); updateLobbyUI(); }
  };

  $('btnJoinRoom').onclick = async () => {
    store.name = $('nameInput').value.trim() || 'Player';
    saveStore();
    const code = $('roomCodeInput').value;
    const btn = $('btnJoinRoom');
    btn.textContent = '⏳ JOINING...';
    const ok = await MP.joinRoom(code);
    btn.textContent = '🚪 JOIN ROOM';
    if (ok) { hideAllMenus(); showMenu($('lobbyMenu')); updateLobbyUI(); }
  };

  $('btnMpBack').onclick = () => { hideAllMenus(); showMenu($('mainMenu')); playSFX('click'); };
  $('btnStartMatch').onclick = () => MP.startMatch();

  $('btnLeaveRoom').onclick = async () => {
    await MP.leaveRoom();
    hideAllMenus(); showMenu($('mainMenu'));
  };

  $('btnCopyCode').onclick = async () => {
    const txt = `🪁 KITE WARZONE\nMere room me aao! Code: ${MP.roomCode}\nPecha ladaenge! ⚔️`;
    try {
      await navigator.clipboard.writeText(txt);
      showBanner('📋 Code copy ho gaya!', '#2ed573');
    } catch (e) {
      prompt('Code copy karo:', MP.roomCode);
    }
    playSFX('click');
  };

  $('btnShareCode').onclick = () => {
    const txt = encodeURIComponent(`🪁 KITE WARZONE khelo mere saath!\nRoom Code: ${MP.roomCode}\nAao pecha ladayein! ⚔️`);
    window.open('https://wa.me/?text=' + txt, '_blank');
    playSFX('click');
  };

  $('btnMpLobby').onclick = () => MP.backToLobby();

  $('btnMpExit').onclick = async () => {
    await MP.leaveRoom();
    hideAllMenus(); showMenu($('mainMenu'));
  };
});
