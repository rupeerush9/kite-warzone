/* Kite Warzone - 110 Mathematical Kites & 100 Dor Reels Master Database */
(function() {
  class GameDataManager {
    constructor() {
      this.coins = Number(localStorage.getItem('kw_coins') ?? 2500);
      this.equippedKite = Number(localStorage.getItem('kw_equipped_kite')) || 1;
      this.equippedReel = Number(localStorage.getItem('kw_equipped_reel')) || 1;
      this.ownedKites = JSON.parse(localStorage.getItem('kw_owned_kites') || '[1]');
      this.ownedReels = JSON.parse(localStorage.getItem('kw_owned_reels') || '[1]');
      this.kites = this.generate110Kites();
      this.reels = this.generate100Reels();
      this.updateCoinDisplays();
    }
    getCoins() { return this.coins; }
    setCoins(amount) {
      this.coins = Math.max(0, Math.round(amount));
      localStorage.setItem('kw_coins', this.coins);
      this.updateCoinDisplays();
    }
    addCoins(amount) {
      this.coins += amount;
      localStorage.setItem('kw_coins', this.coins);
      this.updateCoinDisplays();
      if (window.CloudSync && typeof window.CloudSync.reportCut === 'function') {
        window.CloudSync.reportCut();
      }
    }
    updateCoinDisplays() {
      const el1 = document.getElementById('hud-coins');
      const el2 = document.getElementById('shop-coins');
      if (el1) el1.innerText = this.coins;
      if (el2) el2.innerText = this.coins;
    }
    getEquippedKite() {
      return this.kites.find(k => k.id === this.equippedKite) || this.kites[0];
    }
    getEquippedReel() {
      return this.reels.find(r => r.id === this.equippedReel) || this.reels[0];
    }

    // ⚡ Payment Success होने पर Item हमेशा के लिए Unlock और Equip करने का फंक्शन
    unlockItemPermanently(type, id) {
      id = Number(id);
      if (type === 'kite') {
        if (!this.ownedKites.includes(id)) {
          this.ownedKites.push(id);
          localStorage.setItem('kw_owned_kites', JSON.stringify(this.ownedKites));
        }
        this.equippedKite = id;
        localStorage.setItem('kw_equipped_kite', this.equippedKite);
      } else if (type === 'reel') {
        if (!this.ownedReels.includes(id)) {
          this.ownedReels.push(id);
          localStorage.setItem('kw_owned_reels', JSON.stringify(this.ownedReels));
        }
        this.equippedReel = id;
        localStorage.setItem('kw_equipped_reel', this.equippedReel);
      }
    }

    generate110Kites() {
      const groups = [
        "Bahubhuj", "Tez Taare", "Mote Taare", "Phool", "Pankhudi",
        "Jhalar", "Lambi Guddi", "Tedhi Fighter", "Pankh Rocket", "Gol Chaukor", "Classic Sultan"
      ];
      const colors = ["#ffd700", "#ff1744", "#00e5ff", "#00e676", "#ff9100", "#d500f9", "#2979ff", "#ffffff"];
      const list = [];
      for (let i = 1; i <= 110; i++) {
        const grp = groups[Math.floor((i - 1) / 10)];
        const subId = ((i - 1) % 10) + 1;
        const color1 = colors[(i - 1) % colors.length];
        const color2 = colors[i % colors.length];
        // 100 alag shapes + 10 classic patang
        const k = i - 1, q = Math.floor(k / 10), n = (k % 10) + 3;
        const { cos: c, sin: s, abs: A, PI } = Math;
        const pts = q === 10 ? [[40, 4], [76, 40], [40, 76], [4, 40]] : [];
        for (let j = 0; q < 10 && j < 120; j++) {
          const t = j * PI / 60, w = A((t * n / PI) % 2 - 1);
          const r = [
            () => c(PI / n) / c(t % (2 * PI / n) - PI / n),
            () => .35 + .65 * w, () => .65 + .35 * w,
            () => .75 + .25 * c(n * t), () => .5 + .5 * A(c(n * t / 2)),
            () => .9 + .1 * c((n + 9) * t), () => .7 + .2 * c(2 * t) + .1 * c(n * t),
            () => .75 + .25 * s(n * t) * c(t), () => .7 + .3 * c(t) * c(n * t),
            () => (A(c(t)) ** n + A(s(t)) ** n) ** (-1 / n)
          ][q]();
          pts.push([40 + 34 * r * s(t), 40 - 34 * r * c(t)]);
        }

        // 💰 80 Patang (31 se 110) par ₹3 se ₹20 ka Real Price
        let inrPrice = 0;
        if (i >= 31 && i <= 50) inrPrice = 3;
        else if (i >= 51 && i <= 70) inrPrice = 5;
        else if (i >= 71 && i <= 85) inrPrice = 8;
        else if (i >= 86 && i <= 95) inrPrice = 12;
        else if (i >= 96 && i <= 105) inrPrice = 15;
        else if (i >= 106 && i <= 110) inrPrice = 20;

        list.push({
          id: i,
          name: `${grp} #${subId}`,
          price: i === 1 ? 0 : 250 + i * 45,
          inrPrice: inrPrice, // ₹3 se ₹20
          color1,
          color2,
          svgPoints: pts
        });
      }
      return list;
    }

    generate100Reels() {
      const list = [];
      const branded = [
        { name: "Panda No. 5", color: "#ffffff", price: 0 },
        { name: "Panda 8 Special", color: "#00e5ff", price: 450 },
        { name: "Super Sankal 8", color: "#ff1744", price: 800 },
        { name: "Panda Titanium", color: "#e0e0e0", price: 1200 },
        { name: "Panda Gold 1000", color: "#ffd700", price: 1800 },
        { name: "Genda Brand White", color: "#fffde7", price: 2400 },
        { name: "Chain 24 Carat Manja", color: "#ff9100", price: 3200 }
      ];
      for (let i = 1; i <= 100; i++) {
        // 💰 80 Reels (21 se 100) par ₹3 se ₹20 ka Real Price
        let inrPrice = 0;
        if (i >= 21 && i <= 40) inrPrice = 3;
        else if (i >= 41 && i <= 60) inrPrice = 5;
        else if (i >= 61 && i <= 75) inrPrice = 8;
        else if (i >= 76 && i <= 85) inrPrice = 12;
        else if (i >= 86 && i <= 95) inrPrice = 15;
        else if (i >= 96 && i <= 100) inrPrice = 20;

        if (i <= 7) {
          list.push({
            id: i,
            name: branded[i - 1].name,
            price: branded[i - 1].price,
            inrPrice: 0, // Branded 1-7 starting reels coins se rahengi
            color: branded[i - 1].color,
            isBranded: true
          });
        } else {
          const threadColors = ["#ff5252", "#e040fb", "#7c4dff", "#536dfe", "#18ffff", "#69f0ae", "#ffd740", "#ff6e40"];
          const c = threadColors[(i - 8) % threadColors.length];
          list.push({
            id: i,
            name: `Spool Reel #${i}`,
            price: 3000 + (i * 75),
            inrPrice: inrPrice, // ₹3 se ₹20
            color: `hsl(${(i * 49) % 360},80%,55%)`,
            isBranded: false
          });
        }
      }
      return list;
    }
  }

  window.GameData = new GameDataManager();
  // Bridge compatibility (taaki dono me se koi bhi naam ho to chale)
  window.WARZONE_DATA = window.GameData;
})();
