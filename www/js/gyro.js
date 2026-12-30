// ============ KITE WARZONE — GYROSCOPE ============
let gyroActive = false;
let gyroBeta = 0;   // forward/back tilt
let gyroGamma = 0;  // left/right tilt
let gyroAlpha = 0;  // compass rotation
let gyroCalibrated = false;
let calBeta = 0, calGamma = 0;
let gyroSteer = 0;
let gyroLift = 0;

function initGyro() {
  if (typeof DeviceOrientationEvent !== 'undefined' &&
      typeof DeviceOrientationEvent.requestPermission === 'function') {
    // iOS 13+ — permission needed
    DeviceOrientationEvent.requestPermission()
      .then(res => {
        if (res === 'granted') startGyro();
      })
      .catch(() => {});
  } else {
    startGyro();
  }
}

function startGyro() {
  window.addEventListener('deviceorientation', onGyro);
  gyroActive = true;
}

function onGyro(e) {
  if (!gyroCalibrated) {
    calBeta = e.beta || 0;
    calGamma = e.gamma || 0;
    gyroCalibrated = true;
  }
  gyroBeta = (e.beta || 0) - calBeta;
  gyroGamma = (e.gamma || 0) - calGamma;
  gyroAlpha = e.alpha || 0;

  // Steering from left/right tilt
  gyroSteer = clamp(gyroGamma / 30, -1, 1);

  // Lift control from forward/back tilt
  gyroLift = clamp(-gyroBeta / 25, -1, 1);

  // Apply to input if in game
  if (state.mode === 'playing' && gyroActive) {
    input.steer = gyroSteer;
    if (gyroLift > 0.3) {
      input.kheencha = true;
      input.dheel = false;
    } else if (gyroLift < -0.3) {
      input.kheencha = false;
      input.dheel = true;
    } else {
      input.kheencha = false;
      input.dheel = false;
    }
  }
}

// Recalibrate (center) gyroscope
function calibrateGyro() {
  gyroCalibrated = false;
}

// Check if gyroscope available
function hasGyro() {
  return 'DeviceOrientationEvent' in window;
}
