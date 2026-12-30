// ============ KITE WARZONE — DATA ============
const KITES = [
  { id:'cheel', name:'Cheel', price:0, lift:1.0, speed:1.0, stability:1.0, color:'#e74c3c' },
  { id:'pari', name:'Pari', price:250, lift:1.25, speed:0.9, stability:1.15, color:'#9b59b6' },
  { id:'tukkal', name:'Tukkal', price:600, lift:0.95, speed:1.35, stability:0.9, color:'#f39c12' },
  { id:'fighter', name:'Fighter X', price:1200, lift:1.1, speed:1.55, stability:0.8, color:'#2ecc71' },
  { id:'box', name:'Box Destroyer', price:2500, lift:1.4, speed:1.15, stability:1.3, color:'#3498db' }
];
const MANJAS = [
  { id:'cotton', name:'Cotton Classic', price:0, sharpness:1.0, durability:1.3 },
  { id:'bareilly', name:'Bareilly Special', price:350, sharpness:1.5, durability:1.0 },
  { id:'nylon', name:'Nylon Sharp', price:800, sharpness:1.9, durability:0.85 },
  { id:'mono', name:'Mono Fighter', price:1800, sharpness:2.4, durability:0.65 }
];
const store = {
  coins: parseInt(localStorage.getItem('kw_coins') || '300', 10),
  ownedKites: JSON.parse(localStorage.getItem('kw_kites') || '["cheel"]'),
  ownedManjas: JSON.parse(localStorage.getItem('kw_manjas') || '["cotton"]'),
  equipKite: localStorage.getItem('kw_eqKite') || 'cheel',
  equipManja: localStorage.getItem('kw_eqManja') || 'cotton',
  name: localStorage.getItem('kw_name') || 'Player',
  bestCuts: parseInt(localStorage.getItem('kw_best') || '0', 10)
};
function saveStore() {
  localStorage.setItem('kw_coins', store.coins);
  localStorage.setItem('kw_kites', JSON.stringify(store.ownedKites));
  localStorage.setItem('kw_manjas', JSON.stringify(store.ownedManjas));
  localStorage.setItem('kw_eqKite', store.equipKite);
  localStorage.setItem('kw_eqManja', store.equipManja);
  localStorage.setItem('kw_name', store.name);
  localStorage.setItem('kw_best', store.bestCuts);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const getKite = id => KITES.find(k => k.id === id) || KITES[0];
const getManja = id => MANJAS.find(m => m.id === id) || MANJAS[0];
