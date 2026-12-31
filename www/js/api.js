/* Kite Warzone - Safe Supabase Client (Zero Crash Guarantee) */
(function() {
  const SUPABASE_URL = 'https://ejwjsvqnrdxxdgyjlkkk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Jg02JwguhiGjdPZNGMeqDQ_ECo328R1';

  // Safe fetch with universal timeout (Compatible with all Android phones)
  function safeFetch(url, options = {}, timeoutMs = 3500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(url, { ...options, signal: controller.signal })
      .finally(() => clearTimeout(timer));
  }

  class SupabaseSyncEngine {
    constructor() {
      this.deviceId = this.getOrCreateDeviceId();
      this.headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      };

      window.addEventListener('online', () => this.sync());
    }

    getOrCreateDeviceId() {
      try {
        let id = localStorage.getItem('kw_device_id');
        if (!id) {
          id = 'KW_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
          localStorage.setItem('kw_device_id', id);
        }
        return id;
      } catch (e) {
        return 'KW_LOCAL_PLAYER';
      }
    }

    async init() {
      // Runs smoothly in background without ever freezing the main UI
      try {
        await this.fetchRemoteConfig();
        await this.sync();
      } catch (err) {
        console.warn('Running safely in offline mode');
      }
    }

    // 1. Remote Admin Config (Maintenance & Marquee)
    async fetchRemoteConfig() {
      try {
        const url = `${SUPABASE_URL}/rest/v1/game_config?id=eq.1&select=*`;
        const res = await safeFetch(url, { headers: this.headers });
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          this.applyConfig(data[0]);
        }
      } catch (e) {
        // Safe offline
      }
    }

    applyConfig(cfg) {
      // Maintenance Mode
      const maintModal = document.getElementById('maintenance-overlay');
      const maintMsg = document.getElementById('maintenance-msg');
      if (cfg && cfg.maintenance) {
        if (maintModal) maintModal.style.display = 'flex';
        if (maintMsg && cfg.maintenance_msg) maintMsg.innerText = cfg.maintenance_msg;
      } else {
        if (maintModal) maintModal.style.display = 'none';
      }

      // Marquee Announcement
      const banner = document.getElementById('live-announcement-bar');
      const bannerText = document.getElementById('announcement-ticker-text');
      if (cfg && cfg.announcement && cfg.announcement.trim() !== '') {
        if (banner) banner.style.display = 'block';
        if (bannerText) bannerText.innerText = cfg.announcement;
      } else {
        if (banner) banner.style.display = 'none';
      }
    }

    // 2. Player Cloud Sync
    async sync() {
      const localCoins = window.GameData ? window.GameData.getCoins() : 2500;
      const equippedKite = Number(localStorage.getItem('kw_equipped_kite')) || 1;
      const equippedReel = Number(localStorage.getItem('kw_equipped_reel')) || 1;

      try {
        const url = `${SUPABASE_URL}/rest/v1/players`;
        const body = [{
          device_id: this.deviceId,
          coins: localCoins,
          equipped_kite: equippedKite,
          equipped_reel: equippedReel,
          last_seen: new Date().toISOString()
        }];

        const res = await safeFetch(url, {
          method: 'POST',
          headers: { ...this.headers, 'Prefer': 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(body)
        });

        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const player = data[0];

          // Ban check
          if (player.is_banned) {
            document.body.innerHTML = `
              <div style="display:flex;height:100vh;flex-direction:column;align-items:center;justify-content:center;background:#0b0a12;color:#ff1744;text-align:center;padding:24px;">
                <h1 style="font-size:2.2rem;margin-bottom:12px;font-weight:900;">🚫 ACCESS RESTRICTED</h1>
                <p style="color:#ffffff;font-size:1.1rem;max-width:400px;line-height:1.5;">Your device has been banned from Kite Warzone by the Admin.</p>
              </div>`;
            return;
          }

          // Admin coin sync
          if (player.coins !== undefined && window.GameData && player.coins !== localCoins) {
            window.GameData.setCoins(player.coins);
          }
        }
      } catch (e) {
        // Safe offline
      }
    }

    // 3. Report Cut
    async reportCut() {
      const localCoins = window.GameData ? window.GameData.getCoins() : 2500;
      try {
        const url = `${SUPABASE_URL}/rest/v1/players?device_id=eq.${this.deviceId}`;
        await safeFetch(url, {
          method: 'PATCH',
          headers: this.headers,
          body: JSON.stringify({
            coins: localCoins,
            last_seen: new Date().toISOString()
          })
        });
      } catch (e) {
        // Safe offline
      }
    }
  }

  window.CloudSync = new SupabaseSyncEngine();
  setTimeout(() => {
    window.CloudSync.init();
  }, 100);
})();
