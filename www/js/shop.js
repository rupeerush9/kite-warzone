/* Kite Warzone - Shop Renderer */
(function() {
  class ShopInterface {
    render(tabType) {
      const container = document.getElementById('shop-items-container');
      const tabKites = document.getElementById('tab-kites');
      const tabReels = document.getElementById('tab-reels');
      if (!container || !window.GameData) return;

      container.innerHTML = '';

      if (tabType === 'kites') {
        tabKites.classList.add('active');
        tabReels.classList.remove('active');

        window.GameData.kites.forEach(k => {
          const isOwned = window.GameData.ownedKites.includes(k.id);
          const isEquipped = window.GameData.equippedKite === k.id;

          const card = document.createElement('div');
          card.className = `shop-item-card ${isEquipped ? 'equipped' : ''}`;
          else if (item.inrPrice > 0) {
  actionBtnHTML = `<button onclick="window.WARZONE_PAY.buyItemDirect('${activeTab === 'kites' ? 'kite':'reel'}', ${item.id}, ${item.inrPrice}, '${item.name}')">⚡ UNLOCK ₹${item.inrPrice}</button>`;
}

          // Mathematical SVG Render
          let pointsStr = '';
          k.svgPoints.forEach(p => { pointsStr += `${p[0]},${p[1]} `; });

          card.innerHTML = `
            <div class="shop-item-preview">
              <svg width="60" height="60" viewBox="0 0 80 80">
                <polygon points="${pointsStr.trim()}" fill="${k.color1}" stroke="${k.color2}" stroke-width="2.5" />
                <line x1="40" y1="8" x2="40" y2="72" stroke="#ffffff" stroke-width="1.5" />
              </svg>
            </div>
            <div class="shop-item-name">${k.name}</div>
            <button class="shop-item-btn ${isOwned ? 'btn-equip' : 'btn-buy'}" onclick="window.ShopUI.handleAction('kites', ${k.id}, ${k.price})">
              ${isEquipped ? 'EQUIPPED' : (isOwned ? 'EQUIP' : `💰 ${k.price}`)}
            </button>
          `;
          container.appendChild(card);
        });
      } else {
        tabKites.classList.remove('active');
        tabReels.classList.add('active');

        window.GameData.reels.forEach(r => {
          const isOwned = window.GameData.ownedReels.includes(r.id);
          const isEquipped = window.GameData.equippedReel === r.id;

          const card = document.createElement('div');
          card.className = `shop-item-card ${isEquipped ? 'equipped' : ''}`;

          card.innerHTML = `
            <div class="shop-item-preview">
              <div style="width:48px;height:48px;border-radius:50%;background:${r.color};border:4px solid #8d6e63;box-shadow:0 3px 8px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;">
                <div style="width:14px;height:14px;border-radius:50%;background:#3e2723;"></div>
              </div>
            </div>
            <div class="shop-item-name">${r.name}</div>
            <button class="shop-item-btn ${isOwned ? 'btn-equip' : 'btn-buy'}" onclick="window.ShopUI.handleAction('reels', ${r.id}, ${r.price})">
              ${isEquipped ? 'EQUIPPED' : (isOwned ? 'EQUIP' : `💰 ${r.price}`)}
            </button>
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
})();
