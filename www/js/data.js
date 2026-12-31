// www/js/data.js - 110 Mathematical Kites & 100 Real Dor Reels Database
class GameData {
  constructor() {
    this.coins = parseInt(localStorage.getItem('kw_coins') || '2500', 10);
    this.equippedKite = parseInt(localStorage.getItem('kw_equipped_kite') || '1', 10);
    this.equippedManja = parseInt(localStorage.getItem('kw_equipped_manja') || '1', 10);
    this.ownedKites = JSON.parse(localStorage.getItem('kw_owned_kites') || '[1]');
    this.ownedManjas = JSON.parse(localStorage.getItem('kw_owned_manjas') || '[1]');

    this.kites = this.generate110Kites();
    this.manjas = this.generate100Manjas();
  }

  save() {
    localStorage.setItem('kw_coins', this.coins.toString());
    localStorage.setItem('kw_equipped_kite', this.equippedKite.toString());
    localStorage.setItem('kw_equipped_manja', this.equippedManja.toString());
    localStorage.setItem('kw_owned_kites', JSON.stringify(this.ownedKites));
    localStorage.setItem('kw_owned_manjas', JSON.stringify(this.ownedManjas));
  }

  // User's Procedural Shape Generator for Kites (0 to 99 + 100-109 simple)
  getKiteShape(k) {
    const pts = [], g = Math.floor(k / 10), n = (k % 10) + 3;
    for (let i = 0; i < 120; i++) {
      const t = (i * Math.PI) / 60;
      const saw = Math.abs(((t * n) / Math.PI) % 2 - 1);
      const r = [
        Math.cos(Math.PI / n) / Math.cos((t % ((2 * Math.PI) / n)) - Math.PI / n), // bahubhuj
        0.35 + 0.65 * saw,                                                          // tez taare
        0.65 + 0.35 * saw,                                                          // mote taare
        0.75 + 0.25 * Math.cos(n * t),                                              // phool
        0.5 + 0.5 * Math.abs(Math.cos((n * t) / 2)),                                // pankhudi
        0.9 + 0.1 * Math.cos((n + 9) * t),                                          // jhalar
        0.7 + 0.2 * Math.cos(2 * t) + 0.1 * Math.cos(n * t),                        // lambi
        0.75 + 0.25 * Math.sin(n * t) * Math.cos(t),                               // tedhi
        0.7 + 0.3 * Math.cos(t) * Math.cos(n * t),                                 // pankh
        Math.pow(Math.abs(Math.cos(t)) ** n + Math.abs(Math.sin(t)) ** n, -1 / n)  // gol-chaukor
      ][g] || (0.7 + 0.3 * saw);
      pts.push([50 + 42 * r * Math.sin(t), 48 - 42 * r * Math.cos(t)]);
    }
    return pts;
  }

  generate110Kites() {
    const C = ['#e63946', '#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#1d3557', '#06a77d', '#ffffff', '#111111', '#00b4d8'];
    const groupNames = ['Bahubhuj', 'Tez Taare', 'Mote Taare', 'Phool', 'Pankhudi', 'Jhalar', 'Lambi Guddi', 'Tedhi Fighter', 'Pankh Rocket', 'Gol Chaukor', 'Classic Sultan'];
    const list = [];

    for (let k = 0; k < 110; k++) {
      const simple = k >= 100;
      const a = C[simple ? k - 100 : k % 10];
      const b = C[(k + 1 + Math.floor(k / 10) % 8) % 10];
      const c = C[(k + 5) % 10];
      const p = simple ? [[50, 6], [92, 48], [50, 92], [8, 48]] : this.getKiteShape(k);
      const s = p.map(q => q.join(',')).join(' ');

      const design = simple ? '' : [
        `<rect x="50" width="50" height="100" fill="${b}"/>`,
        `<rect y="48" width="100" height="52" fill="${b}"/>`,
        `<circle cx="50" cy="48" r="22" fill="${b}"/><circle cx="50" cy="48" r="10" fill="${c}"/>`,
        `<path d="M0 25H100M0 48H100M0 71H100" stroke="${b}" stroke-width="10"/>`,
        `<path d="M25 0V100M50 0V100M75 0V100" stroke="${b}" stroke-width="10"/>`,
        `<path d="M0 0L100 100M100 0L0 100" stroke="${b}" stroke-width="16"/>`,
        `<polygon points="50,20 75,48 50,76 25,48" fill="${b}"/>`
      ][(k + Math.floor(k / 10)) % 7];

      // Procedural SVG Kite
      const svg = `<svg viewBox="0 0 100 130">
        <clipPath id="ck_${k}"><polygon points="${s}"/></clipPath>
        <g clip-path="url(#ck_${k})"><rect width="100" height="100" fill="${a}"/>${design}</g>
        <polygon points="${s}" fill="none" stroke="#333" stroke-width="1"/>
        <path d="M50 ${p[0][1]}V${simple ? 92 : 80}M15 48Q50 12 85 48" fill="none" stroke="#6b4423" stroke-width="1.8"/>
        <polygon points="50,${simple ? 90 : 78} 40,104 60,104" fill="${b}"/>
        <path d="M50 104q-8 7 0 13t0 13" fill="none" stroke="#fff" stroke-width="1.2"/>
      </svg>`;

      const tier = Math.ceil((k + 1) / 11);
      const groupName = groupNames[Math.floor(k / 10)] || 'Special Edition';
      const price = k === 0 ? 0 : (k * 120 + (tier * 280));

      list.push({
        id: k + 1,
        index: k,
        name: `${groupName} #${k + 1}`,
        tier: tier,
        primaryColor: a,
        secondaryColor: b,
        points: p,
        svg: svg,
        speed: (1.0 + (k * 0.022)).toFixed(2),
        lift: (1.0 + (k * 0.016)).toFixed(2),
        price: price
      });
    }
    return list;
  }

  generate100Manjas() {
    const real = [
      ['Panda No.5', 'Vardhman'],
      ['Panda 8', 'Vardhman'],
      ['Super Sankal 8', 'Coats'],
      ['Panda Titanium', 'Panda'],
      ['Panda Gold', 'Vardhman'],
      ['Genda', 'Coats'],
      ['Chain 24 Carat', 'Coats']
    ];

    const list = [];

    for (let i = 0; i < 100; i++) {
      const col = `hsl(${(i * 49) % 360},${i % 2 ? 65 : 85}%,${40 + (i % 3) * 10}%)`;
      const r = real[i];
      const threadColor = r ? '#f4f1e8' : col;
      const capColor = r ? col : '#6b4423';
      const name = r ? `${r[0]}` : `Dor Reel #${i + 1}`;
      const subtitle = r ? `${r[1]}` : `Special Manja`;
      const tier = Math.ceil((i + 1) / 10);
      const price = i === 0 ? 0 : (i * 140 + (tier * 250));

      list.push({
        id: i + 1,
        index: i,
        name: name,
        subtitle: subtitle,
        isRealCotton: !!r,
        threadColor: threadColor,
        capColor: capColor,
        gradient: `repeating-linear-gradient(${175 + (i % 5) * 3}deg, ${threadColor} 0 ${3 + (i % 4)}px, #888 ${3 + (i % 4)}px ${4 + (i % 4)}px)`,
        sharpness: (1.0 + ((i + 1) * 0.06)).toFixed(2),
        durability: (1.0 + ((i + 1) * 0.035)).toFixed(2),
        price: price
      });
    }
    return list;
  }
}

window.gameData = new GameData();
