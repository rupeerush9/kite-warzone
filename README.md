# 🪁 KITE WARZONE
AR Camera + Realistic Physics + 10-Player Multiplayer kite fighting game!

## 🎮 Features
- 📷 AR Mode — real camera sky background
- 🌬️ Real wind physics + weather system
- 🎮 Gyroscope tilt steering
- 📈 Kheencha / 📉 Dheel controls
- ⚔️ AI Battle + Practice Mode
- 🌐 MULTIPLAYER — 10 players, room code joining
- 🔥 Combo system, kill cam, confetti, vibration
- 🛒 Shop — 5 patang, 4 manja brands

## 🌐 Multiplayer Setup (Firebase)
1. console.firebase.google.com → New project `kite-warzone`
2. Build → Realtime Database → Create → "Start in test mode"
3. Project settings → Add Web App → copy config
4. Paste config in `www/js/firebase-config.js`
5. Push → GitHub Actions se APK ready!

## 📲 Build
Push to `main` → Actions tab → Download `KiteWarzone-APK` artifact


## GitHub Actions workflow

The workflow file must be committed at exactly:
`.github/workflows/build-apk.yml`

After pushing this folder's contents (including the hidden `.github` folder) to the
`main` branch, open the repository's **Actions** tab. You can also start it manually
with **Build Kite Warzone APK → Run workflow**. The APK is uploaded as the
`KiteWarzone-APK` artifact when the build succeeds.

## Firebase multiplayer configuration

Replace the placeholder values in `www/js/firebase-config.js` with the Web App
configuration from your own Firebase project. Enable Realtime Database and configure
database security rules before allowing other people to use multiplayer. Do not leave
a public database in unrestricted test mode.
