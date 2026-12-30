# 🪁 KITE WARZONE

AR camera background aur AI kite-fighting gameplay wala Capacitor Android project.

## Features
- Camera background (permission required; camera unavailable ho to animated sky)
- Wind movement and kite physics
- DHEEL / KHEENCHA touch controls
- AI opponents
- Kite and manja shop
- Coins and best-score save

## GitHub Actions se APK banana
1. GitHub par naya repository banao.
2. Is project ke saare files repository mein upload/push karo.
3. `Actions` tab kholo.
4. `Build Kite Warzone APK` workflow select karo.
5. `Run workflow` dabao.
6. Build complete hone ke baad workflow run ke page par **Artifacts** section se `KiteWarzone-APK` download karo.

Workflow `main` branch par push hone par bhi automatically run hoga.

## Local setup
```bash
npm install
npx cap add android
npx cap sync android
```

Android Studio se `android` folder open karke build bhi kar sakte ho.

## Important
- Ye workflow **debug APK** banata hai; Play Store release ke liye signed release AAB alag se configure karna hoga.
- Camera permission ke liye Android runtime permission aur HTTPS/secure WebView context zaroori hain.
- Multiplayer button abhi placeholder hai; actual online multiplayer backend is package mein included nahi hai.
## Phase 2 additions

- `www/js/sound.js` — game ambience and sound effects.
- `www/js/gyro.js` — device motion / gyroscope support.
- `www/js/effects.js` — visual effects.
- Updated `www/index.html`, `www/css/style.css`, `www/js/game.js`, and `www/js/shop.js`.

## GitHub build

The GitHub Actions workflow builds an Android debug APK and uploads it as a workflow artifact.
Capacitor generates the native `android/` project during the workflow, so that generated folder
is intentionally excluded from Git by `.gitignore`.
