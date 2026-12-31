/* Kite Warzone - Supabase Cloud Sync & Remote Admin Engine */
(function() {
  // Aapke Live Supabase Credentials Linked:
  const SUPABASE_URL = 'https://ejwjsvqnrdxxdgyjlkkk.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Jg02JwguhiGjdPZNGMeqDQ_ECo328R1';

  class SupabaseSyncEngine {
    constructor() {
      this.deviceId = this.getOrCreateDeviceId();
      this.headers = {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation'
      };

      // Online aane par automatically cloud sync karega
      window.addEventListener('online', () => this.sync());
    }

    getOrCreateDeviceId() {
      let id = localStorage.getItem('kw_device_id');
      if (!id) {
        id = 'KW_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
        localStorage.setItem('kw_device_id', id);
      }
      return id;
    }

    async init() {
      await this.fetchRemoteConfig();
      await this.sync();
    }

    // 1. Remote Admin Config (Maintenance Mode & Live Marquee Notice)
    async fetchRemoteConfig() {
      try {
        const url = `${SUPABASE_URL}/rest/v1/game_config?id=eq.1&select=*`;
        const res = await fetch(url, { headers: this.headers, signal: AbortSignal.timeout(4000) });
        const data = await res.json();

        if (Array.isArray(data) && data.length > 0) {
          const cfg = data[0];
          this.applyConfig(cfg);
        }
      } catch (e) {
        console.warn('Backend connection offline, running smoothly with local storage.');
      }
    }

    applyConfig(cfg) {
      // Maintenance Lock Screen
      const maintModal = document.getElementById('maintenance-overlay');
      const maintMsg = document.getElementById('maintenance-msg');
      if (cfg.maintenance) {
        if (maintModal) maintModal.style.display = 'flex';
        if (maintMsg && cfg.maintenance_msg) maintMsg.innerText = cfg.maintenance_msg;
      } else {
        if (maintModal) maintModal.style.display = 'none';
      }

      // Live Top Announcement Marquee
      const banner = document.getElementById('live-announcement-bar');
      const bannerText = document.getElementById('announcement-ticker-text');
      if (cfg.announcement && cfg.announcement.trim() !== '') {
        if (banner) banner.style.display = 'block';
        if (bannerText) bannerText.innerText = cfg.announcement;
      } else {
        if (banner) banner.style.display = 'none';
      }
    }

    // 2. Player Cloud Sync (Coin Sync, Ban Check & Equipment Save)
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

        const res = await fetch(url, {
          method: 'POST',
          headers: { ...this.headers, 'Prefer': 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(4500)
        });

        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          const player = data[0];

          // Ban System: Agar admin ne ban kiya ho to screen lock hogi
          if (player.is_banned) {
            document.body.innerHTML = `
              <div style="display:flex;height:100vh;flex-direction:column;align-items:center;justify-content:center;background:#0b0a12;color:#ff1744;text-align:center;padding:24px;">
                <h1 style="font-size:2.2rem;margin-bottom:12px;font-weight:900;">🚫 ACCESS RESTRICTED</h1>
                <p style="color:#ffffff;font-size:1.1rem;max-width:400px;line-height:1.5;">Your device has been banned from Kite Warzone by the Admin.</p>
              </div>`;
            return;
          }

          // Admin Coin Sync: Agar aapne Supabase table me coins badhaye to game me turant update ho
          if (player.coins !== undefined && window.GameData) {
            if (player.coins !== localCoins) {
              window.GameData.setCoins(player.coins);
            }
          }
        }
      } catch (e) {
        // Safe offline silent catch (game never crashes)
      }
    }

    // 3. Report Kite Cut Event (Auto Coin & Cut Count Sync)
    async reportCut() {
      const localCoins = window.GameData ? window.GameData.getCoins() : 2500;
      try {
        const url = `${SUPABASE_URL}/rest/v1/players?device_id=eq.${this.deviceId}`;
        await fetch(url, {
          method: 'PATCH',
          headers: this.headers,
          body: JSON.stringify({
            coins: localCoins,
            last_seen: new Date().toISOString()
          })
        });
      } catch (e) {
        // Safe offline silent catch
      }
    }
  }

  window.CloudSync = new SupabaseSyncEngine();
  window.addEventListener('DOMContentLoaded', () => {
    window.CloudSync.init();
  });
})();
