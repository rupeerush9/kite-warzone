// ============ 100 KITES & MANJA SHOP LOGIC ============
const $ = id => document.getElementById(id);
let currentTab = 'kites'; // 'kites' or 'manjas'
let currentTier = 0; // 0 = ALL

function renderTierFilters() {
  const tf = $('tierFilters');
  tf.innerHTML = '';
  
  const allBtn = document.createElement('button');
  allBtn.className = 'tier-btn' + (currentTier === 0 ? ' active' : '');
  allBtn.textContent = 'ALL (1-100)';
  allBtn.onclick = () => { currentTier = 0; renderTierFilters(); renderShopItems(); };
  tf.appendChild(allBtn);

  for (let t = 1; t <= 10; t++) {
    const b = document.createElement('button');
    b.className = 'tier-btn' + (currentTier === t ? ' active' : '');
    b.textContent = `Tier ${t}`;
    b.onclick = () => { currentTier = t; renderTierFilters(); renderShopItems(); };
    tf.appendChild(b);
  }
}

function renderShopItems() {
  $('shopCoins').textContent = store.coins;
  const grid = $('shopGrid');
  grid.innerHTML = '';

  const list = currentTab === 'kites' ? KITES : MANJAS;
  const ownedList = currentTab === 'kites' ? store.ownedKites : store.ownedManjas;
  const equippedId = currentTab === 'kites' ? store.equipKite : store.equipManja;

  const filtered = currentTier === 0 ? list : list.filter(i => i.tier === currentTier);

  filtered.forEach(item => {
    const isOwned = ownedList.includes(item.id);
    const isEquipped = equippedId === item.id;

    const card = document.createElement('div');
    card.className = 'card' + (isEquipped ? ' equipped' : '');
    card.innerHTML = `
      <div class="card-kite" style="background:${item.color || '#f1c40f'}"></div>
      <b style="font-size:11px">${item.name}</b>
      <small>${currentTab === 'kites' ? `Lift ${item.lift} | Spd ${item.speed}` : `Sharp ${item.sharpness}x`}</small>
      <button>${isEquipped ? '✅ EQUIPPED' : isOwned ? 'EQUIP' : '🪙 ' + item.price}</button>
    `;

    card.querySelector('button').onclick = () => {
      if (!isOwned) {
        if (store.coins < item.price) {
          alert('❌ Coins kam hain! AI patang kaatkar coins kamayein!');
          return;
        }
        store.coins -= item.price;
        ownedList.push(item.id);
        SFX.kaiPoChe();
      }
      if (currentTab === 'kites') store.equipKite = item.id;
      else store.equipManja = item.id;

      saveStore();
      renderShopItems();
    };

    grid.appendChild(card);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  $('tabKites').onclick = () => {
    currentTab = 'kites';
    $('tabKites').classList.add('active');
    $('tabManjas').classList.remove('active');
    renderShopItems();
  };

  $('tabManjas').onclick = () => {
    currentTab = 'manjas';
    $('tabManjas').classList.add('active');
    $('tabKites').classList.remove('active');
    renderShopItems();
  };

  $('btnShop').onclick = () => {
    renderTierFilters();
    renderShopItems();
    $('shopMenu').classList.add('open');
  };

  $('btnCloseShop').onclick = () => {
    $('shopMenu').classList.remove('open');
    $('menuCoins').textContent = store.coins;
  };
});
