// ============ KITE WARZONE — FIREBASE CONFIG ============
// ⚠️⚠️ YAHAN APNA CONFIG PASTE KARO (Firebase console se — steps chat me) ⚠️⚠️
const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "PASTE_YOUR_PROJECT.firebaseapp.com",
  databaseURL: "https://PASTE_YOUR_PROJECT-default-rtdb.firebaseio.com",
  projectId: "PASTE_YOUR_PROJECT",
  storageBucket: "PASTE_YOUR_PROJECT.appspot.com",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID"
};

let fbReady = false;
const firebaseConfigured = Object.values(firebaseConfig).every(
  value => typeof value === 'string' &&
    value.length > 0 &&
    !value.startsWith('PASTE_') &&
    !value.includes('PASTE_YOUR_PROJECT')
);
try {
  if (!firebaseConfigured) {
    console.warn('Firebase config abhi set nahi hai. Multiplayer disabled rahega.');
  } else {
    firebase.initializeApp(firebaseConfig);
    fbReady = true;
    console.log('Firebase app initialized.');
  }
} catch (e) {
  fbReady = false;
  console.error('Firebase initialization failed:', e);
}
