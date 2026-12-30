// ============ KITE WARZONE — 100 KITES & 100 MANJAS ============

// Procedural generator for 100 UNIQUE KITES across 10 TIERS
const KITE_NAMES = [
  "Cheel", "Pari", "Tukkal", "Fighter", "Toofan", "Sultan", "Garuda", "Dragon", 
  "Phoenix", "Shahrukh", "Badshah", "Sholay", "Tiranga", "Ravan", "Bazooka",
  "Titan", "Ghost", "Thunder", "Viper", "Cobra"
];

const TIER_PREFIX = [
  "Local", "Desi", "Bareilly", "Rampur", "Jaipur", 
  "National", "Pro Champion", "Godfather", "Mythic", "Legendary"
];

const COLORS = [
  "#e74c3c", "#f39c12", "#2ecc71", "#3498db", "#9b59b6", 
  "#ff4757", "#2ed573", "#1e90ff", "#ffa502", "#e056fd"
];

// Generate 100 Kites
const KITES = [];
for (let i = 0; i < 100; i++) {
  const tier = Math.floor(i / 10) + 1;
  const nameIdx = i % KITE_NAMES.length;
  const prefixIdx = Math.floor(i / 10);
  const color = COLORS[i % COLORS.length];

  KITES.push({
    id: `kite_${i + 1}`,
    tier: tier,
    name: `${TIER_PREFIX[prefixIdx]} ${KITE_NAMES[nameIdx]} #${i + 1}`,
    price: i === 0 ? 0 : Math.round((i * 180) + (tier * tier * 150)),
    lift: +(0.9 + (tier * 0.12) + (i % 3) * 0.05).toFixed(2),
    speed: +(0.85 + (tier * 0.14) + (i % 4) * 0.04).toFixed(2),
    stability: +(0.8 + (tier * 0.10)).toFixed(2),
    color: color
  });
}

// Procedural generator for 100 UNIQUE MANJAS across 10 TIERS
const MANJA_BRANDS = [
  "Cotton Classic", "Bareilly Special", "Panda Fighter", "Monofilament X",
  "Titanium Glass", "Nylon Sharp", "Razor Edge", "Dragon Tooth", 
  "Carbon Extreme", "Godfather 12-Cord"
];

const MANJAS = [];
for (let i = 0; i < 100; i++) {
  const tier = Math.floor(i / 10) + 1;
  const brandIdx = i % MANJA_BRANDS.length;
  const prefixIdx = Math.floor(i / 10);

  MANJAS.push({
    id: `manja_${i + 1}`,
    tier: tier,
    name: `T${tier} ${TIER_PREFIX[prefixIdx]} ${MANJA_BRANDS[brandIdx]} #${i + 1}`,
    price: i === 0 ? 0 : Math.round((i * 150) + (tier * tier * 130)),
    sharpness: +(1.0 + (tier * 0.6) + (i % 3) * 0.15).toFixed(2),
    durability: +(1.0 + (tier * 0.35) + (i % 2) * 0.1).toFixed(2)
  });
}

// Store & Inventory
const store = {
  coins: parseInt(localStorage.getItem('kw_coins') || '500'),
  ownedKites: JSON.parse(localStorage.getItem('kw_kites') || '["kite_1"]'),
  ownedManjas: JSON.parse(localStorage.getItem('kw_manjas') || '["manja_1"]'),
  equipKite: localStorage.getItem('kw_eqKite') || 'kite_1',
  equipManja: localStorage.getItem('kw_eqManja') || 'manja_1',
  name: localStorage.getItem('kw_name') || 'Patangbaaz',
  bestCuts: parseInt(localStorage.getItem('kw_best') || '0'),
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

const getKite = id => KITES.find(k => k.id === id) || KITES[0];
const getManja = id => MANJAS.find(m => m.id === id) || MANJAS[0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
