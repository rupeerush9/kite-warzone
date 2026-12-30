// www/js/multiplayer.js - Friend Room Code System & Sync
class MultiplayerManager {
  constructor() {
    this.currentRoomCode = null;
    this.isHost = false;
    this.isConnected = false;
    this.setupListeners();
  }

  generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = 'WAR-';
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  setupListeners() {
    const btnOpen = document.getElementById('btn-open-multiplayer');
    const btnClose = document.getElementById('btn-close-multiplayer');
    const mpModal = document.getElementById('multiplayer-modal');
    const codeDisplay = document.getElementById('generated-room-code');
    const btnHost = document.getElementById('btn-host-start');
    const btnJoin = document.getElementById('btn-join-room');
    const btnCopy = document.getElementById('btn-copy-code');

    if (btnOpen) {
      btnOpen.addEventListener('click', () => {
        this.currentRoomCode = this.generateRoomCode();
        if (codeDisplay) codeDisplay.innerText = this.currentRoomCode;
        mpModal.classList.remove('hidden');
      });
    }

    if (btnClose) {
      btnClose.addEventListener('click', () => {
        mpModal.classList.add('hidden');
      });
    }

    if (btnCopy) {
      btnCopy.addEventListener('click', () => {
        navigator.clipboard.writeText(this.currentRoomCode || '');
        btnCopy.innerText = '✅ Copied!';
        setTimeout(() => (btnCopy.innerText = '📋 Copy'), 2000);
      });
    }

    if (btnHost) {
      btnHost.addEventListener('click', () => {
        this.isHost = true;
        this.startFriendBattle(this.currentRoomCode, true);
      });
    }

    if (btnJoin) {
      btnJoin.addEventListener('click', () => {
        const input = document.getElementById('input-room-code');
        const code = input ? input.value.trim().toUpperCase() : '';
        if (!code) {
          alert('Bhai, please room code daalo!');
          return;
        }
        this.isHost = false;
        this.startFriendBattle(code, false);
      });
    }
  }

  startFriendBattle(roomCode, isHost) {
    document.getElementById('multiplayer-modal').classList.add('hidden');
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('game-hud').classList.remove('hidden');

    const enemyBadge = document.getElementById('opponent-status-badge');
    if (enemyBadge) {
      enemyBadge.innerText = `👥 Friend in Room: ${roomCode}`;
    }

    if (window.showCommentaryBadge) {
      window.showCommentaryBadge('⚔️ ROOM CONNECTED! ⚔️', `Battle Room: ${roomCode}`);
    }

    // Launch multiplayer kite battle in game loop
    if (window.gameEngine) {
      window.gameEngine.isMultiplayer = true;
      window.gameEngine.startMatch();
    }
  }
}

window.multiplayerManager = new MultiplayerManager();
