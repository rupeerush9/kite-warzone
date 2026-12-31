/* Kite Warzone - Master Backend Server & Admin API */
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'database.json');

app.use(cors());
app.use(express.json());
app.use('/admin', express.static(path.join(__dirname, 'public/admin')));

// Master Database Initial State
const defaultDatabase = {
  adminConfig: {
    adminUser: 'admin',
    adminPass: 'warzone@2025',
    tokenSecret: 'kw_secret_token_9988'
  },
  gameConfig: {
    maintenance: false,
    maintenanceMsg: 'Kite Warzone is under scheduled server upgrade. We will be back shortly!',
    announcement: '🪁 Welcome to Kite Warzone! Kai Po Che season has officially started!',
    starterCoins: 2500,
    rewardPerCut: 150,
    globalDiscountPct: 0
  },
  players: {},
  stats: {
    totalPechas: 0,
    totalKitesCut: 0
  }
};

// Initialize / Load Database
function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDatabase, null, 2));
    return defaultDatabase;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return defaultDatabase;
  }
}

function saveDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

let DB = loadDB();

// -------------------------------------------------------------
// CLIENT API ENDPOINTS (Game Mobile Client Calls These)
// -------------------------------------------------------------

// 1. Fetch Remote Config & Live Notice
app.get('/api/config', (req, res) => {
  res.json({
    success: true,
    config: DB.gameConfig
  });
});

// 2. Player Cloud Sync (Auto Register / Save coins & stats)
app.post('/api/player/sync', (req, res) => {
  const { deviceId, name, coins, totalCuts, equippedKite, equippedReel } = req.body;
  if (!deviceId) return res.status(400).json({ error: 'Missing deviceId' });

  let player = DB.players[deviceId];
  const now = new Date().toISOString();

  if (!player) {
    // New Player Registration
    player = {
      deviceId,
      name: name || `Fighter_${deviceId.slice(-4)}`,
      coins: coins !== undefined ? coins : DB.gameConfig.starterCoins,
      totalCuts: totalCuts || 0,
      equippedKite: equippedKite || 1,
      equippedReel: equippedReel || 1,
      isBanned: false,
      createdAt: now,
      lastSeen: now
    };
    DB.players[deviceId] = player;
  } else {
    // Check Ban Status
    if (player.isBanned) {
      return res.status(403).json({ error: 'YOUR DEVICE HAS BEEN BANNED BY ADMIN' });
    }
    // Update active telemetry
    if (coins !== undefined) player.coins = coins;
    if (totalCuts !== undefined) player.totalCuts = totalCuts;
    if (equippedKite !== undefined) player.equippedKite = equippedKite;
    if (equippedReel !== undefined) player.equippedReel = equippedReel;
    player.lastSeen = now;
  }

  saveDB(DB);

  res.json({
    success: true,
    player,
    config: DB.gameConfig
  });
});

// 3. Report Kite Cut Event
app.post('/api/player/report-cut', (req, res) => {
  const { deviceId } = req.body;
  DB.stats.totalKitesCut++;
  DB.stats.totalPechas++;

  if (deviceId && DB.players[deviceId]) {
    DB.players[deviceId].totalCuts = (DB.players[deviceId].totalCuts || 0) + 1;
    DB.players[deviceId].coins = (DB.players[deviceId].coins || 0) + DB.gameConfig.rewardPerCut;
  }

  saveDB(DB);
  res.json({
    success: true,
    reward: DB.gameConfig.rewardPerCut,
    newBalance: deviceId && DB.players[deviceId] ? DB.players[deviceId].coins : null
  });
});

// -------------------------------------------------------------
// ADMIN PANEL API (Admin Dashboard Uses These)
// -------------------------------------------------------------

// Admin Authentication Middleware
function checkAdminAuth(req, res, next) {
  const token = req.headers['authorization'];
  if (!token || token !== DB.adminConfig.tokenSecret) {
    return res.status(401).json({ error: 'Unauthorized access' });
  }
  next();
}

// Admin Login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === DB.adminConfig.adminUser && password === DB.adminConfig.adminPass) {
    return res.json({ success: true, token: DB.adminConfig.tokenSecret });
  }
  res.status(401).json({ error: 'Invalid username or password' });
});

// Fetch Dashboard Overview Stats
app.get('/api/admin/overview', checkAdminAuth, (req, res) => {
  const playerList = Object.values(DB.players);
  const totalCoins = playerList.reduce((acc, p) => acc + (p.coins || 0), 0);
  const totalBanned = playerList.filter(p => p.isBanned).length;

  res.json({
    success: true,
    stats: {
      totalPlayers: playerList.length,
      totalCoinsEconomy: totalCoins,
      totalKitesCut: DB.stats.totalKitesCut,
      totalBannedPlayers: totalBanned
    },
    config: DB.gameConfig
  });
});

// Fetch All Players List
app.get('/api/admin/players', checkAdminAuth, (req, res) => {
  const list = Object.values(DB.players).sort((a, b) => new Date(b.lastSeen) - new Date(a.lastSeen));
  res.json({ success: true, players: list });
});

// Update Remote Game Config
app.post('/api/admin/config', checkAdminAuth, (req, res) => {
  const { maintenance, maintenanceMsg, announcement, rewardPerCut, starterCoins, globalDiscountPct } = req.body;

  if (maintenance !== undefined) DB.gameConfig.maintenance = Boolean(maintenance);
  if (maintenanceMsg !== undefined) DB.gameConfig.maintenanceMsg = maintenanceMsg;
  if (announcement !== undefined) DB.gameConfig.announcement = announcement;
  if (rewardPerCut !== undefined) DB.gameConfig.rewardPerCut = Number(rewardPerCut);
  if (starterCoins !== undefined) DB.gameConfig.starterCoins = Number(starterCoins);
  if (globalDiscountPct !== undefined) DB.gameConfig.globalDiscountPct = Number(globalDiscountPct);

  saveDB(DB);
  res.json({ success: true, config: DB.gameConfig });
});

// Manage Single Player (Coins, Ban/Unban)
app.post('/api/admin/player/update', checkAdminAuth, (req, res) => {
  const { deviceId, coins, isBanned } = req.body;
  if (!deviceId || !DB.players[deviceId]) {
    return res.status(404).json({ error: 'Player not found' });
  }

  if (coins !== undefined) DB.players[deviceId].coins = Number(coins);
  if (isBanned !== undefined) DB.players[deviceId].isBanned = Boolean(isBanned);

  saveDB(DB);
  res.json({ success: true, player: DB.players[deviceId] });
});

// -------------------------------------------------------------
// FRIEND ROOM MULTIPLAYER (HTTP polling; no extra npm dependency)
// -------------------------------------------------------------
const multiplayerRooms = new Map();

function getLiveRoom(code) {
  const key = String(code || '').trim().toUpperCase();
  const room = multiplayerRooms.get(key);
  if (room && Date.now() - room.updatedAt > 10 * 60 * 1000) {
    multiplayerRooms.delete(key);
    return null;
  }
  return room || null;
}

function createRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = 'WAR-';
    for (let i = 0; i < 4; i++) code += chars[Math.floor(Math.random() * chars.length)];
  } while (multiplayerRooms.has(code));
  return code;
}

app.post('/api/multiplayer/create', (req, res) => {
  const roomCode = createRoomCode();
  multiplayerRooms.set(roomCode, { host: null, guest: null, updatedAt: Date.now() });
  res.json({ success: true, roomCode });
});

app.post('/api/multiplayer/join', (req, res) => {
  const roomCode = String(req.body.roomCode || '').trim().toUpperCase();
  const room = getLiveRoom(roomCode);
  if (!room) return res.status(404).json({ success: false, error: 'Room nahi mila. Host se naya code lo.' });
  if (room.guest) return res.status(409).json({ success: false, error: 'Room already full hai.' });
  room.guest = { joinedAt: Date.now() };
  room.updatedAt = Date.now();
  res.json({ success: true, roomCode });
});

app.post('/api/multiplayer/state', (req, res) => {
  const roomCode = String(req.body.roomCode || '').trim().toUpperCase();
  const role = req.body.role;
  const state = req.body.state;
  const room = getLiveRoom(roomCode);
  if (!room) return res.status(404).json({ success: false, error: 'Room expire ho gaya. Dobara room banao.' });
  if (!['host', 'guest'].includes(role) || !state ||
      !Number.isFinite(Number(state.x)) || !Number.isFinite(Number(state.y))) {
    return res.status(400).json({ success: false, error: 'Invalid player state.' });
  }
  if (role === 'guest' && !room.guest) return res.status(403).json({ success: false, error: 'Pehle room join karo.' });
  room[role] = { x: Number(state.x), y: Number(state.y), angle: Number(state.angle) || 0,
    stringLength: Number(state.stringLength) || 120, tension: Number(state.tension) || 0.5,
    cut: Boolean(state.cut), updatedAt: Date.now() };
  room.updatedAt = Date.now();
  const opponent = room[role === 'host' ? 'guest' : 'host'];
  const connected = Boolean(opponent && Date.now() - opponent.updatedAt < 5000);
  res.json({ success: true, opponent: connected ? opponent : null, opponentConnected: connected });
});

app.post('/api/multiplayer/leave', (req, res) => {
  const roomCode = String(req.body.roomCode || '').trim().toUpperCase();
  const room = getLiveRoom(roomCode);
  if (room) {
    if (req.body.role === 'host') multiplayerRooms.delete(roomCode);
    else if (req.body.role === 'guest') room.guest = null;
  }
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🪁 Kite Warzone Master Server is RUNNING on port ${PORT}`);
  console.log(`👉 Web Admin Panel: http://localhost:${PORT}/admin`);
  console.log(`👉 Default Login: admin / warzone@2025`);
  console.log(`=======================================================`);
});
