/* Kite Warzone - Shop Renderer */
(function() {
  class ShopInterface {
    constructor() {
      this.currentTab = 'kites';
    }

    render(tabType) {
      if (tabType) this.currentTab = tabType;
      else tabType = this.currentTab;

      const container = document.getElementById('shop-items-container');
      const tabKites = document.getElementById('tab-kites');
      const tabReels = document.getElementById('tab-reels');
      if (!container || !window.GameData) return;

      container.innerHTML = '';

      if (tabType === 'kites') {
        if (tabKites) tabKites.classList.add('active');
        if (tabReels) tabReels.classList.remove('active');

        window.GameData.kites.forEach(k => {
          const isOwned = window.GameData.ownedKites.includes(k.id);
          const isEquipped = window.GameData.equippedKite === k.id;
          const card = document.createElement('div');
          card.className = `shop-item-card ${isEquipped ? 'equipped' : ''}`;

          // Button Decision: EQUIPPED vs EQUIP vs REAL MONEY (₹3-₹20) vs COINS
          let btnHTML = '';
          if (isEquipped) {
            btnHTML = `<button class="shop-item-btn btn-equipped" disabled>EQUIPPED</button>`;
          } else if (isOwned) {
            btnHTML = `<button class="shop-item-btn btn-equip" onclick="window.ShopUI.handleAction('kites', ${k.id}, 0)">EQUIP</button>`;
          } else if (k.inrPrice && k.inrPrice > 0) {
            btnHTML = `<button class="shop-item-btn btn-upi-unlock" onclick="window.WARZONE_PAY.buyItemDirect('kite', ${k.id}, ${k.inrPrice}, '${k.name}')">⚡ UNLOCK ₹${k.inrPrice}</button>`;
          } else {
            btnHTML = `<button class="shop-item-btn btn-buy" onclick="window.ShopUI.handleAction('kites', ${k.id}, ${k.price})">💰 ${k.price}</button>`;
          }

          // Mathematical SVG Render
          let pointsStr = '';
          if (k.svgPoints && k.svgPoints.length > 0) {
            k.svgPoints.forEach(p => { pointsStr += `${p[0]},${p[1]} `; });
          }

          card.innerHTML = `
            <div class="shop-item-preview">
              <svg width="60" height="60" viewBox="0 0 80 80">
                <polygon points="${pointsStr.trim()}" fill="${k.color1}" stroke="${k.color2}" stroke-width="2.5" />
                <line x1="40" y1="8" x2="40" y2="72" stroke="#ffffff" stroke-width="1.5" />
              </svg>
            </div>
            <div class="shop-item-name">${k.name}</div>
            ${btnHTML}
          `;
          container.appendChild(card);
        });
      } else {
        if (tabKites) tabKites.classList.remove('active');
        if (tabReels) tabReels.classList.add('active');

        window.GameData.reels.forEach(r => {
          const isOwned = window.GameData.ownedReels.includes(r.id);
          const isEquipped = window.GameData.equippedReel === r.id;
          const card = document.createElement('div');
          card.className = `shop-item-card ${isEquipped ? 'equipped' : ''}`;

          // Button Decision: EQUIPPED vs EQUIP vs REAL MONEY (₹3-₹20) vs COINS
          let btnHTML = '';
          if (isEquipped) {
            btnHTML = `<button class="shop-item-btn btn-equipped" disabled>EQUIPPED</button>`;
          } else if (isOwned) {
            btnHTML = `<button class="shop-item-btn btn-equip" onclick="window.ShopUI.handleAction('reels', ${r.id}, 0)">EQUIP</button>`;
          } else if (r.inrPrice && r.inrPrice > 0) {
            btnHTML = `<button class="shop-item-btn btn-upi-unlock" onclick="window.WARZONE_PAY.buyItemDirect('reel', ${r.id}, ${r.inrPrice}, '${r.name}')">⚡ UNLOCK ₹${r.inrPrice}</button>`;
          } else {
            btnHTML = `<button class="shop-item-btn btn-buy" onclick="window.ShopUI.handleAction('reels', ${r.id}, ${r.price})">💰 ${r.price}</button>`;
          }

          card.innerHTML = `
            <div class="shop-item-preview">
              <div style="width:48px;height:48px;border-radius:50%;background:${r.color};border:4px solid #8d6e63;box-shadow:0 3px 8px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;">
                <div style="width:14px;height:14px;border-radius:50%;background:#3e2723;"></div>
              </div>
            </div>
            <div class="shop-item-name">${r.name}</div>
            ${btnHTML}
          `;
          container.appendChild(card);
        });
      }
    }

    handleAction(type, id, price) {
      if (!window.GameData) return;

      if (type === 'kites') {
        if (window.GameData.ownedKites.includes(id)) {
          window.GameData.equippedKite = id;
          localStorage.setItem('kw_equipped_kite', id);
        } else {
          if (window.GameData.coins >= price) {
            window.GameData.setCoins(window.GameData.coins - price);
            window.GameData.ownedKites.push(id);
            localStorage.setItem('kw_owned_kites', JSON.stringify(window.GameData.ownedKites));
            window.GameData.equippedKite = id;
            localStorage.setItem('kw_equipped_kite', id);
          } else {
            alert('Not enough coins!');
          }
        }
        this.render('kites');
      } else {
        if (window.GameData.ownedReels.includes(id)) {
          window.GameData.equippedReel = id;
          localStorage.setItem('kw_equipped_reel', id);
        } else {
          if (window.GameData.coins >= price) {
            window.GameData.setCoins(window.GameData.coins - price);
            window.GameData.ownedReels.push(id);
            localStorage.setItem('kw_owned_reels', JSON.stringify(window.GameData.ownedReels));
            window.GameData.equippedReel = id;
            localStorage.setItem('kw_equipped_reel', id);
          } else {
            alert('Not enough coins!');
          }
        }
        this.render('reels');
      }
    }
  }

  window.ShopUI = new ShopInterface();
  // Payment engine ke sath compatible banane ke liye:
  window.WARZONE_SHOP = window.ShopUI;
})();
