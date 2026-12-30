// ============ KITE WARZONE — CRASH-PROOF FIREBASE ============
let fbReady = false;

// 1. Check karo ki Firebase library internet se load hui ya nahi
if (typeof firebase !== 'undefined') {
  try {
    // Yahan agar aapke paas Firebase Console ki details hain toh daal sakte ho
    const firebaseConfig = {
      apiKey: "PASTE_YOUR_API_KEY",
      authDomain: "kite-warzone.firebaseapp.com",
      databaseURL: "https://kite-warzone-default-rtdb.firebaseio.com",
      projectId: "kite-warzone",
      storageBucket: "kite-warzone.appspot.com",
      messagingSenderId: "123456789",
      appId: "1:123456789:web:abcdef"
    };

    // Sirf tabhi initialize karo jab asli API key dali ho
    if (firebaseConfig.apiKey && firebaseConfig.apiKey !== "PASTE_YOUR_API_KEY") {
      firebase.initializeApp(firebaseConfig);
      fbReady = true;
      console.log("✅ Firebase Multiplayer Ready!");
    } else {
      console.log("ℹ️ Firebase key abhi set nahi hai. Single player & Battle chalenge.");
      fbReady = false;
    }
  } catch (err) {
    // Agar koi error aaye toh chup-chap pakad lo, game ko freeze mat hone do
    console.warn("⚠️ Firebase Error (Game crash hone se bacha liya):", err);
    fbReady = false;
  }
} else {
  console.log("ℹ️ Offline mode: Firebase library skip ho gayi.");
  fbReady = false;
}
