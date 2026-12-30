// Add commentary banner and HD textures support in game.js
(function() {
  // Preload 4K Ultra HD Textures
  const skyTextures = {
    jaipur: new Image(),
    ahmedabad: new Image(),
    night: new Image()
  };
  skyTextures.jaipur.src = 'assets/textures/sky_jaipur_sunset_4k.bmp';
  skyTextures.ahmedabad.src = 'assets/textures/sky_ahmedabad_day_4k.bmp';
  skyTextures.night.src = 'assets/textures/sky_night_lanterns_4k.bmp';

  let currentSkyTheme = 'jaipur';

  // Function to show onscreen Desi Commentary badge
  window.showCommentaryBadge = function(text, subText) {
    let badge = document.getElementById('commentary-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'commentary-badge';
      badge.className = 'commentary-badge';
      document.body.appendChild(badge);
    }
    badge.innerHTML = `<span class="badge-main">${text}</span><span class="badge-sub">${subText || ''}</span>`;
    badge.classList.remove('badge-show');
    void badge.offsetWidth; // trigger reflow
    badge.classList.add('badge-show');
    setTimeout(() => {
      badge.classList.remove('badge-show');
    }, 2800);
  };

  // Modify cutting event handler to trigger Kai Po Che commentary
  const origTriggerVictory = window.triggerVictoryBanner;
  window.triggerVictoryBanner = function(coinsEarned) {
    if (window.soundEngine) {
      window.soundEngine.playCutSound();
      setTimeout(() => window.soundEngine.playKaiPoCheVoice(), 150);
    }
    window.showCommentaryBadge('🎉 KAI PO CHEEE! 🎉', '🔥 Wo Kaata! +150 Coins!');
    if (origTriggerVictory) origTriggerVictory(coinsEarned);
  };

  // Modify cut loss event to trigger Lapet Lapet commentary
  const origTriggerLoss = window.triggerLossBanner;
  window.triggerLossBanner = function() {
    if (window.soundEngine) {
      window.soundEngine.playCutSound();
      setTimeout(() => window.soundEngine.playLapetVoice(), 150);
    }
    window.showCommentaryBadge('⚡ ARREY LAPET LAPET! ⚡', 'Patang Cut Gayi!');
    if (origTriggerLoss) origTriggerLoss();
  };

  // Pecha collision commentary trigger (debounced)
  let lastPechaVoiceTime = 0;
  window.triggerPechaVoice = function() {
    const now = Date.now();
    if (now - lastPechaVoiceTime > 4000) {
      lastPechaVoiceTime = now;
      if (window.soundEngine) {
        window.soundEngine.playPechaBattleVoice();
      }
      window.showCommentaryBadge('⚔️ PECHA LAD GAYA! ⚔️', 'Kheench ya Dheel de!');
    }
  };
})();
