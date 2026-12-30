// www/js/data.js - 100 Unique Kites & 100 Unique Manjas Database
class GameData {
  constructor() {
    this.coins = parseInt(localStorage.getItem('kw_coins') || '2500', 10); // 2500 Starter Coins
    this.equippedKite = parseInt(localStorage.getItem('kw_equipped_kite') || '1', 10);
    this.equippedManja = parseInt(localStorage.getItem('kw_equipped_manja') || '1', 10);
    this.ownedKites = JSON.parse(localStorage.getItem('kw_owned_kites') || '[1]');
    this.ownedManjas = JSON.parse(localStorage.getItem('kw_owned_manjas') || '[1]');

    this.kites = this.generate100Kites();
    this.manjas = this.generate100Manjas();
  }

  save() {
    localStorage.setItem('kw_coins', this.coins.toString());
    localStorage.setItem('kw_equipped_kite', this.equippedKite.toString());
    localStorage.setItem('kw_equipped_manja', this.equippedManja.toString());
    localStorage.setItem('kw_owned_kites', JSON.stringify(this.ownedKites));
    localStorage.setItem('kw_owned_manjas', JSON.stringify(this.ownedManjas));
  }

  generate100Kites() {
    const list = [];
    const shapes = ['Guddi', 'Tukkal', 'Cheel', 'Fighter', 'Pari', 'Panchkoni', 'Dragon', 'Rocket', 'Sultan', 'Tsunami'];
    const colors = [
      ['#ff3300', '#ffaa00'], ['#0072ff', '#00c6ff'], ['#00c853', '#b2ff59'],
      ['#d500f9', '#ff4081'], ['#ffd600', '#ff6d00'], ['#212121', '#ff1744'],
      ['#00e5ff', '#1de9b6'], ['#ff1744', '#f50057'], ['#7c4dff', '#651fff'], ['#ff9100', '#ffd600']
    ];

    for (let i = 1; i <= 100; i++) {
      const tier = Math.ceil(i / 10);
      const shape = shapes[(i - 1) % shapes.length];
      const colorPair = colors[(i - 1) % colors.length];
      const price = i === 1 ? 0 : (i * 180 + (tier * 350));

      list.push({
        id: i,
        name: `Tier ${tier} - ${shape} #${i}`,
        tier: tier,
        shape: shape,
        primaryColor: colorPair[0],
        secondaryColor: colorPair[1],
        speed: (1.0 + (i * 0.025)).toFixed(2),
        lift: (1.0 + (i * 0.018)).toFixed(2),
        turnRate: (1.0 + (tier * 0.12)).toFixed(2),
        price: price
      });
    }
    return list;
  }

  generate100Manjas() {
    const list = [];
    const types = ['Bareilly Sadi', 'Panda 9-Cord', 'Vardhman Glass', 'Cotton Special', 'Titanium Mono', 'Diamond Super', 'Cyber Carbon', 'Dragon Fire', 'Ghost Sharp', 'Emperor 12-Cord'];
    const reelColors = ['#ff1744', '#00e676', '#2979ff', '#ffea00', '#d500f9', '#ff9100', '#00e5ff', '#f50057', '#ffffff', '#212121'];

    for (let i = 1; i <= 100; i++) {
      const tier = Math.ceil(i / 10);
      const type = types[(i - 1) % types.length];
      const color = reelColors[(i - 1) % reelColors.length];
      const price = i === 1 ? 0 : (i * 150 + (tier * 300));

      list.push({
        id: i,
        name: `${type} #${i}`,
        tier: tier,
        color: color,
        sharpness: (1.0 + (i * 0.06)).toFixed(2),
        durability: (1.0 + (i * 0.035)).toFixed(2),
        price: price
      });
    }
    return list;
  }
}

window.gameData = new GameData();
