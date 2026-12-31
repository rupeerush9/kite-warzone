// www/js/shop.js - Renders 110 Kites & 100 Real Dor Reels
class ShopManager {
  constructor() {
    this.currentTab = 'kites';
    this.init();
  }

  init() {
    document.addEventListener('DOMContentLoaded', () => {
      const tabKites = document.getElementById('tab-kites');
      const tabManjas = document.getElementById('tab-manjas');

      if (tabKites) {
        tabKites.addEventListener('click', () => {
          this.currentTab = 'kites';
          tabKites.style.background = '#ff4500';
          if (tabManjas) tabManjas.style.background = '#333';
          this.renderItems();
        });
      }

      if (tabManjas) {
        tabManjas.addEventListener('click', () => {
          this.currentTab = 'manjas';
          tabManjas.style.background = '#ff4500';
          if (tabKites) tabKites.style.background = '#333';
          this.renderItems();
        });
      }
    });
  }

  renderItems() {
    const container = document.getElementById('shop-items-container');
    const coinsEl = document.getElementById('shop-coins');
    if (!container) return;

    if (coinsEl && window.gameData) {
      coinsEl.innerText = window.gameData.coins;
    }

    container.innerHTML = '';

    if (this.currentTab === 'kites') {
      window.gameData.kites.forEach(kite => {
        const isOwned = window.gameData.ownedKites.includes(kite.id);
        const isEquipped = window.gameData.equippedKite === kite.id;

        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div class="card-preview kite-svg-wrapper">
            ${kite.svg}
          </div>
          <div class="card-title">${kite.name}</div>
          <div class="card-stats">
            <span>⚡ Speed: ${kite.speed}x</span>
            <span>💨 Lift: ${kite.lift}x</span>
          </div>
          <div class="card-action" style="width:100%;">
            ${isEquipped ? `<button class="btn-shop-action btn-equipped" disabled>EQUIPPED</button>` :
              isOwned ? `<button class="btn-shop-action btn-equip" onclick="window.shopManager.equipKite(${kite.id})">EQUIP</button>` :
              `<button class="btn-shop-action btn-buy" onclick="window.shopManager.buyKite(${kite.id}, ${kite.price})">🪙 ${kite.price}</button>`}
          </div>
        `;
        container.appendChild(card);
      });
    } else {
      window.gameData.manjas.forEach(manja => {
        const isOwned = window.gameData.ownedManjas.includes(manja.id);
        const isEquipped = window.gameData.equippedManja === manja.id;

        const card = document.createElement('div');
        card.className = 'shop-card';
        card.innerHTML = `
          <div class="reel-box">
            <div class="reel-cap" style="background: ${manja.capColor}"></div>
            <div class="reel-thread" style="background: ${manja.gradient}"></div>
            <div class="reel-cap" style="background: ${manja.capColor}"></div>
          </div>
          <div class="card-title" style="margin-top:4px;">
            ${manja.name}
            ${manja.isRealCotton ? `<small style="display:block; color:#ff8a8a; font-size:9px;">(${manja.subtitle})</small>` : ''}
          </div>
          <div class="card-stats">
            <span>⚔️ Sharp: ${manja.sharpness}x</span>
            <span>🛡️ Shield: ${manja.durability}x</span>
          </div>
          <div class="card-action" style="width:100%;">
            ${isEquipped ? `<button class="btn-shop-action btn-equipped" disabled>EQUIPPED</button>` :
              isOwned ? `<button class="btn-shop-action btn-equip" onclick="window.shopManager.equipManja(${manja.id})">EQUIP</button>` :
              `<button class="btn-shop-action btn-buy" onclick="window.shopManager.buyManja(${manja.id}, ${manja.price})">🪙 ${manja.price}</button>`}
          </div>
        `;
        container.appendChild(card);
      });
    }
  }

  buyKite(id, price) {
    if (window.gameData.coins >= price) {
      window.gameData.coins -= price;
      window.gameData.ownedKites.push(id);
      window.gameData.equippedKite = id;
      window.gameData.save();
      this.renderItems();
      alert('🎉 Nayi Designer Patang Unlock & Equip Ho Gayi!');
    } else {
      alert('❌ Coins kam hain! Pecha jeet kar coins kamao.');
    }
  }

  equipKite(id) {
    window.gameData.equippedKite = id;
    window.gameData.save();
    this.renderItems();
  }

  buyManja(id, price) {
    if (window.gameData.coins >= price) {
      window.gameData.coins -= price;
      window.gameData.ownedManjas.push(id);
      window.gameData.equippedManja = id;
      window.gameData.save();
      this.renderItems();
      alert('🎉 Asli Dor Reel Unlock & Equip Ho Gayi!');
    } else {
      alert('❌ Coins kam hain! Pecha jeet kar coins kamao.');
    }
  }

  equipManja(id) {
    window.gameData.equippedManja = id;
    window.gameData.save();
    this.renderItems();
  }
}

window.shopManager = new ShopManager();
