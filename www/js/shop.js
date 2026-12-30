// ============ SHOP & MENUS (Phase 3) ============
const $ = id => document.getElementById(id);
const showMenu = el => el.classList.add('open');
const hideMenu = el => el.classList.remove('open');

function shopCard({ color, name, price, owned, equipped, stats, onClick }) {
  const d = document.createElement('div');
  d.className = 'card' + (equipped ? ' equipped' : '');
  d.innerHTML = `
    <div class="card-kite" style="background:${color}"></div>
    <b>${name}</b><small>${stats}</small>
    <button>${equipped ? '✅ EQUIPPED' : owned ? 'EQUIP' : '🪙 ' + price}</button>`;
  d.querySelector('button').onclick = onClick;
  return d;
}

function renderShop() {
  $('shopCoins').textContent = store.coins;
  const kg = $('kiteShop'); kg.innerHTML = '';
  KITES.forEach(k => {
    const owned = store.ownedKites.includes(k.id);
    kg.appendChild(shopCard({
      color: k.color, name: k.name, price: k.price, owned,
      equipped: store.equipKite === k.id,
      stats: `Lift ${k.lift} | Speed ${k.speed} | Stable ${k.stability}`,
      onClick: () => {
        if (!owned) {
          if (store.coins < k.price) return alert('Coins kam hain! Battle jeeto 💰');
          store.coins -= k.price; store.ownedKites.push(k.id);
          playSFX('cheer');
        } else playSFX('click');
        store.equipKite = k.id; saveStore(); renderShop();
      }
    }));
  });
  const mg = $('manjaShop'); mg.innerHTML = '';
  MANJAS.forEach(m => {
    const owned = store.ownedManjas.includes(m.id);
    mg.appendChild(shopCard({
      color: '#f1c40f', name: m.name, price: m.price, owned,
      equipped: store.equipManja === m.id,
      stats: `Sharp ${m.sharpness} | Durable ${m.durability}`,
      onClick: () => {
        if (!owned) {
          if (store.coins < m.price) return alert('Coins kam hain! 💰');
          store.coins -= m.price; store.ownedManjas.push(m.id);
          playSFX('cheer');
        } else playSFX('click');
        store.equipManja = m.id; saveStore(); renderShop();
      }
    }));
  });
}

window.addEventListener('load', () => {
  $('nameInput').value = store.name;
  $('menuCoins').textContent = store.coins;
  $('menuBest').textContent = store.bestCuts;

  $('btnPlay').onclick = () => {
    store.name = $('nameInput').value.trim() || 'Player';
    saveStore(); hideMenu($('mainMenu')); startGame(false);
    playSFX('click');
  };
  $('btnShop').onclick = () => { renderShop(); showMenu($('shopMenu')); playSFX('click'); };
  $('btnCloseShop').onclick = () => { hideMenu($('shopMenu')); $('menuCoins').textContent = store.coins; playSFX('click'); };

  // 🌐 Multiplayer — ab UNLOCKED!
  $('btnMultiplayer').onclick = () => {
    store.name = $('nameInput').value.trim() || 'Player';
    saveStore();
    if (!fbReady) {
      alert('❌ Firebase setup nahi hua!\n\n1. console.firebase.google.com pe project banao\n2. Realtime Database on karo\n3. Config ko www/js/firebase-config.js me paste karo');
      return;
    }
    hideMenu($('mainMenu'));
    showMenu($('mpMenu'));
    playSFX('click');
  };

  $('btnRestart').onclick = () => { hideMenu($('gameOverScreen')); startGame(state.practice); playSFX('click'); };
  $('btnMenu').onclick = () => {
    hideMenu($('gameOverScreen'));
    $('menuCoins').textContent = store.coins;
    $('menuBest').textContent = store.bestCuts;
    state.mode = 'menu'; showMenu($('mainMenu'));
    playSFX('click');
  };
});
