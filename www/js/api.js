/* Kite Warzone - Client Cloud Sync & Remote Admin Hook */
(function() {
  // Aapka server URL (Yahan apna backend server address likhein)
  // Local testing ke liye: 'http://localhost:3000'
  // Live server ke liye: 'https://your-kite-warzone-server.onrender.com'
  window.WARZONE_API_URL = localStorage.getItem('kw_api_url') || 'http://localhost:3000';

  class CloudSyncEngine {
    constructor() {
      this.deviceId = this.getOrCreateDeviceId();
      this.remoteConfig = null;
      this.isOnline = navigator.onLine;

      window.addEventListener('online', () => { this.isOnline = true; this.sync(); });
      window.addEventListener('offline', () => { this.isOnline = false; });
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

    async fetchRemoteConfig() {
      try {
        const res = await fetch(`${window.WARZONE_API_URL}/api/config`, { method: 'GET', signal: AbortSignal.timeout(3500) });
        const data = await res.json();
        if (data.success && data.config) {
          this.remoteConfig = data.config;
          this.applyRemoteConfig(data.config);
        }
      } catch (e) {
        console.warn('Backend server not reachable, running smoothly in offline mode.');
      }
    }

    applyRemoteConfig(cfg) {
      // 1. Maintenance check
      const maintModal = document.getElementById('maintenance-overlay');
      const maintMsg = document.getElementById('maintenance-msg');
      if (cfg.maintenance) {
        if (maintModal) maintModal.style.display = 'flex';
        if (maintMsg && cfg.maintenanceMsg) maintMsg.innerText = cfg.maintenanceMsg;
      } else {
        if (maintModal) maintModal.style.display = 'none';
      }

      // 2. Marquee Announcement check
      const banner = document.getElementById('live-announcement-bar');
      const bannerText = document.getElementById('announcement-ticker-text');
      if (cfg.announcement && cfg.announcement.trim() !== '') {
        if (banner) banner.style.display = 'block';
        if (bannerText) bannerText.innerText = cfg.announcement;
      } else {
        if (banner) banner.style.display = 'none';
      }
    }

    async sync() {
      const localCoins = window.GameData ? window.GameData.getCoins() : 2500;
      const equippedKite = localStorage.getItem('kw_equipped_kite') || 1;
      const equippedReel = localStorage.getItem('kw_equipped_reel') || 1;

      try {
        const res = await fetch(`${window.WARZONE_API_URL}/api/player/sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceId: this.deviceId,
            coins: localCoins,
            equippedKite,
            equippedReel
          }),
          signal: AbortSignal.timeout(4000)
        });

        if (res.status === 403) {
          alert('🚫 YOUR DEVICE HAS BEEN BANNED BY THE ADMIN.');
          document.body.innerHTML = '<div style="display:flex;height:100vh;align-items:center;justify-content:center;background:#000;color:#ff3b30;font-size:1.8rem;font-weight:bold;text-align:center;padding:20px;">ACCESS DENIED<br><span style="font-size:1rem;color:#fff;">Your device is banned from Kite Warzone.</span></div>';
          return;
        }

        const data = await res.json();
        if (data.success && data.player) {
          // If admin modified coins from dashboard, sync to client
          if (data.player.coins !== undefined && window.GameData) {
            window.GameData.setCoins(data.player.coins);
          }
        }
      } catch (e) {
        // Safe offline silent catch
      }
    }

    async reportCut() {
      try {
        const res = await fetch(`${window.WARZONE_API_URL}/api/player/report-cut`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceId: this.deviceId }),
          signal: AbortSignal.timeout(3000)
        });
        const data = await res.json();
        if (data.success && data.newBalance !== null && window.GameData) {
          window.GameData.setCoins(data.newBalance);
        }
      } catch (e) {
        // Offline cut: add default coins
        if (window.GameData) window.GameData.addCoins(150);
      }
    }
  }

  window.CloudSync = new CloudSyncEngine();
  window.addEventListener('DOMContentLoaded', () => {
    window.CloudSync.init();
  });
})();
