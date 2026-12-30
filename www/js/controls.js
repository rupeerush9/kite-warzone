// Add In-Game Back Button Handler in www/js/controls.js
document.addEventListener('DOMContentLoaded', () => {
  const btnInGameBack = document.getElementById('btn-in-game-back');
  if (btnInGameBack) {
    btnInGameBack.addEventListener('click', () => {
      if (confirm('Kya aap sach me battle chhodkar Main Menu par jaana chahte hain?')) {
        // Return to Start Screen
        document.getElementById('game-hud').classList.add('hidden');
        document.getElementById('start-screen').classList.remove('hidden');
        if (window.soundEngine) {
          window.soundEngine.stopFestivalBGM();
        }
        if (window.gameEngine) {
          window.gameEngine.isGameRunning = false;
        }
      }
    });
  }

  // Singleplayer button wire
  const btnSingle = document.getElementById('btn-start-singleplayer');
  if (btnSingle) {
    btnSingle.addEventListener('click', () => {
      document.getElementById('start-screen').classList.add('hidden');
      document.getElementById('game-hud').classList.remove('hidden');
      const enemyBadge = document.getElementById('opponent-status-badge');
      if (enemyBadge) enemyBadge.innerText = '⚔️ AI Opponent';
      if (window.gameEngine) {
        window.gameEngine.isMultiplayer = false;
        window.gameEngine.startMatch();
      }
    });
  }
});
