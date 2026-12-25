import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { BIKE_CLASSES, WEATHER_MODES, ROAD_CONDITIONS } from './data/bikes.js';
import { EXPEDITION_TOTAL_LEN, ROUTE_ZONES, getZoneAt, getSurfaceAt, getElevationAt, sampleRoad } from './data/route.js';
import { buildMotorcycle } from './graphics/bikeBuilder.js';
import { buildExpeditionWorld } from './graphics/worldBuilder.js';
import { createWeatherSystem } from './graphics/weather.js';
import { loadRealAssets } from './graphics/pbrLoader.js';
import { SoundEngine } from './audio/soundEngine.js';

// --- Renderer & Scene Setup ---
const canvas = document.getElementById('scene-canvas');
const visorCanvas = document.getElementById('visor-canvas');
const visorCtx = visorCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.15, 1100);

// Cinematic Post-Processing Pipeline (tasteful highlight bloom with zero white washout!)
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.12, // crisp restrained glow
  0.35, // tight halo
  1.32  // only true bright emissive highlights bloom (sun, headlights, LEDs)
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());
let ultraGfx = true;

// World, Weather, Audio
const world = buildExpeditionWorld(scene);
const weatherSys = createWeatherSystem(scene, renderer);
const sound = new SoundEngine();

// Stream Real 2K CC0 HDRI Skyboxes, 1K PBR Texture Sets, and Photogrammetric 3D Boulders!
const loadBar = document.getElementById('loading-bar');
const loadStatus = document.getElementById('loading-status');
const loadScreen = document.getElementById('loading-screen');
loadRealAssets(renderer, (pct, label) => {
  if (loadBar) loadBar.style.width = `${Math.max(8, Math.round(pct * 100))}%`;
  if (loadStatus) loadStatus.textContent = `Loaded ${label} (${Math.round(pct * 100)}%)`;
})
  .then((assets) => {
    weatherSys.setRealAssets(assets);
    world.applyRealAssets(assets);
    if (loadScreen) loadScreen.classList.add('fade-out');
  })
  .catch(() => {
    if (loadScreen) loadScreen.classList.add('fade-out');
  });
// Safety fade-out so UI is always reachable even on very slow connections
setTimeout(() => {
  if (loadScreen && !loadScreen.classList.contains('fade-out')) {
    loadScreen.classList.add('fade-out');
  }
}, 9000);

// --- Game State ---
const state = {
  mode: 'garage', // 'garage' | 'riding'
  bikeIndex: 3, // default to Zanskar 450 ADV
  paintIndex: 0,
  weatherMode: 'auto', // 'auto' or explicit weather id
  s: 20, // distance along spline (meters)
  lane: -1.1, // lateral offset from road center
  speed: 0, // m/s
  rpm: 1350,
  gear: 1,
  autoTrans: true,
  steer: 0,
  lean: 0,
  wheelRot: 0,
  bounceY: 0,
  bounceVel: 0,
  fuel: 100, // %
  o2: 100, // %
  headlightOn: false,
  manualLight: false,
  camMode: 0, // 0 chase, 1 cockpit/helmet, 2 cinematic low
  lastZoneIdx: -1,
  lastPassTime: 0,
  nearDhaba: false,
  slipAmount: 0,
  shake: 0,
  crashCooldown: 0,
  showcaseAngle: 0.62,
  exhaustTimer: 0,
  sprayTimer: 0,
  alertText: '',
  alertTimer: 0,
  paused: false,
  countdown: 0,
  prevRank: 8,
  raceMs: 0,
};

let bikeObj = null;
let currentSpec = BIKE_CLASSES[state.bikeIndex];

function spawnBike(index, paintIdx = 0) {
  if (bikeObj) {
    scene.remove(bikeObj.root);
  }
  state.bikeIndex = index;
  state.paintIndex = paintIdx;
  currentSpec = BIKE_CLASSES[index];
  bikeObj = buildMotorcycle(currentSpec, paintIdx);
  scene.add(bikeObj.root);
  sound.setBike(currentSpec);
  state.rpm = currentSpec.idleRpm;
  state.gear = 1;
  state.fuel = Math.max(state.fuel, 85);
  updateGarageCard();
  syncDrawerActive();
}

// --- Visor Rain Droplets FX ---
const droplets = [];
function resizeVisor() {
  visorCanvas.width = window.innerWidth;
  visorCanvas.height = window.innerHeight;
}
resizeVisor();

function updateVisorFX(dt, weatherId, surface, speedKmh, o2, lightningFlash) {
  const ctx = visorCtx;
  ctx.clearRect(0, 0, visorCanvas.width, visorCanvas.height);

  // Add droplets on rain, hail, or water crossings!
  const spawnRate =
    weatherId === 'rain' ? 14 :
    weatherId === 'hail' ? 7 :
    surface === 'water' && speedKmh > 12 ? 12 :
    0;

  if (state.mode === 'riding' && spawnRate > 0 && droplets.length < 75 && Math.random() < spawnRate * dt) {
    droplets.push({
      x: Math.random() * visorCanvas.width,
      y: Math.random() * visorCanvas.height * 0.85,
      r: 2 + Math.random() * 4.5,
      vy: 18 + Math.random() * 35 + speedKmh * 0.4,
      life: 1.8 + Math.random() * 2.2,
    });
  }

  for (let i = droplets.length - 1; i >= 0; i--) {
    const d = droplets[i];
    d.life -= dt;
    d.y += d.vy * dt * (state.camMode === 1 ? 1.4 : 0.7);
    if (d.life <= 0 || d.y > visorCanvas.height) {
      droplets.splice(i, 1);
      continue;
    }
    const alpha = Math.min(0.65, d.life * 0.45) * (state.camMode === 1 ? 1.0 : 0.48);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(215, 238, 255, ${alpha * 0.42})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.72})`;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  if (state.mode === 'riding' && speedKmh > 80) {
    const intensity = Math.min(0.45, ((speedKmh - 80) / 110) * 0.42);
    const cx = visorCanvas.width * 0.5;
    const cy = visorCanvas.height * 0.48;
    const outerR = Math.hypot(cx, cy);
    ctx.strokeStyle = `rgba(255,255,255,${intensity.toFixed(2)})`;
    ctx.lineWidth = 1.4;
    const lines = 18;
    for (let i = 0; i < lines; i++) {
      const ang = (i / lines) * Math.PI * 2 + (performance.now() * 0.002 + i * 1.7) % 0.35;
      const r0 = outerR * (0.64 + ((i * 37) % 10) * 0.02);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * outerR, cy + Math.sin(ang) * outerR);
      ctx.stroke();
    }
  }

  document.getElementById('fx-lightning').style.opacity = lightningFlash.toFixed(2);
  document.getElementById('fx-frost').style.opacity =
    state.mode === 'riding' && (weatherId === 'snow' || surface === 'ice')
      ? (weatherId === 'snow' ? '0.88' : '0.45')
      : '0';
  document.getElementById('fx-dust').style.opacity =
    state.mode === 'riding' && weatherId === 'dust' ? '0.78' : '0';
  document.getElementById('fx-ams').style.opacity =
    state.mode === 'riding' && o2 < 52 ? ((52 - o2) / 52 * 0.65).toFixed(2) : '0';
}

// --- Elevation Profile Mini-Chart ---
function drawElevationProfile() {
  const ec = document.getElementById('elev-profile');
  if (!ec) return;
  const ctx = ec.getContext('2d');
  const w = ec.width;
  const h = ec.height;
  ctx.clearRect(0, 0, w, h);

  const minE = 2700;
  const maxE = 5500;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(245, 158, 11, 0.36)');
  grad.addColorStop(1, 'rgba(34, 211, 238, 0.04)');

  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = 0; i <= 72; i++) {
    const s = (i / 72) * EXPEDITION_TOTAL_LEN;
    const e = getElevationAt(s);
    const x = (i / 72) * w;
    const y = h - ((e - minE) / (maxE - minE)) * (h - 6) - 2;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const s = (i / 72) * EXPEDITION_TOTAL_LEN;
    const e = getElevationAt(s);
    const x = (i / 72) * w;
    const y = h - ((e - minE) / (maxE - minE)) * (h - 6) - 2;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Current rider dot
  const px = (state.s / EXPEDITION_TOTAL_LEN) * w;
  const py = h - ((getElevationAt(state.s) - minE) / (maxE - minE)) * (h - 6) - 2;
  ctx.beginPath();
  ctx.arc(px, py, 3.8, 0, Math.PI * 2);
  ctx.fillStyle = '#22d3ee';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.4;
  ctx.stroke();
}

// --- Input Handling ---
const keys = { up: false, down: false, left: false, right: false, brakeHard: false };

function setAlert(msg, duration = 2.0) {
  state.alertText = msg;
  state.alertTimer = duration;
  const el = document.getElementById('alert-pill');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function showPassBanner(eyebrow, title, sub) {
  document.getElementById('pass-eyebrow').textContent = eyebrow;
  document.getElementById('pass-title').textContent = title;
  document.getElementById('pass-sub').textContent = sub;
  const b = document.getElementById('pass-banner');
  b.classList.remove('hidden');
  state.lastPassTime = performance.now();
}

function shiftGear(dir) {
  if (state.mode !== 'riding') return;
  const next = Math.max(1, Math.min(currentSpec.gears, state.gear + dir));
  if (next !== state.gear) {
    state.gear = next;
    sound.playGearShift();
  }
}

function refuelAtDhaba() {
  if (!state.nearDhaba) return;
  state.fuel = 100;
  state.o2 = 100;
  sound.playPassChime();
  showPassBanner('MAGGI & CHAI STOP', 'REFUELED & RECHARGED', 'Warm chai restored O2 stamina • Tank topped to 100%');
}

function cycleCamera() {
  state.camMode = (state.camMode + 1) % 3;
  const labels = ['CHASE', 'HELMET POV', 'SCENIC'];
  document.getElementById('btn-cam').textContent = `CAM: ${labels[state.camMode]}`;
}

function toggleLights() {
  state.manualLight = !state.manualLight;
  document.getElementById('btn-light').classList.toggle('active', state.manualLight);
}

function toggleMute() {
  const next = !sound.muted;
  sound.setMuted(next);
  document.getElementById('btn-mute').textContent = next ? 'MUTED' : 'SFX';
  document.getElementById('btn-audio-intro').textContent = next ? 'SOUND: OFF' : 'SOUND: ON';
}

window.addEventListener('keydown', (e) => {
  if (e.target && ['SELECT', 'INPUT'].includes(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') keys.up = true;
  if (k === 's' || e.key === 'ArrowDown') keys.down = true;
  if (k === 'a' || e.key === 'ArrowLeft') keys.left = true;
  if (k === 'd' || e.key === 'ArrowRight') keys.right = true;
  if (e.code === 'Space') { keys.brakeHard = true; e.preventDefault(); }
  if (k === 'e' || e.key === 'Shift') shiftGear(1);
  if (k === 'q') shiftGear(-1);
  if (k === 'c' && state.mode === 'riding') cycleCamera();
  if (k === 'l' && state.mode === 'riding') toggleLights();
  if (k === 'h') sound.playHorn();
  if (k === 'm') toggleMute();
  if (k === 'r') refuelAtDhaba();
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'w' || e.key === 'ArrowUp') keys.up = false;
  if (k === 's' || e.key === 'ArrowDown') keys.down = false;
  if (k === 'a' || e.key === 'ArrowLeft') keys.left = false;
  if (k === 'd' || e.key === 'ArrowRight') keys.right = false;
  if (e.code === 'Space') keys.brakeHard = false;
});

// Touch button bindings
function bindTouch(id, key) {
  const btn = document.getElementById(id);
  if (!btn) return;
  const down = (ev) => { ev.preventDefault(); sound.ensureInit(); keys[key] = true; };
  const up = (ev) => { ev.preventDefault(); keys[key] = false; };
  btn.addEventListener('touchstart', down, { passive: false });
  btn.addEventListener('touchend', up, { passive: false });
  btn.addEventListener('touchcancel', up, { passive: false });
  btn.addEventListener('mousedown', down);
  btn.addEventListener('mouseup', up);
  btn.addEventListener('mouseleave', up);
}
bindTouch('touch-gas', 'up');
bindTouch('touch-brake', 'down');
bindTouch('touch-left', 'left');
bindTouch('touch-right', 'right');

// --- Garage UI & Live Quick Switcher ---
function updateGarageCard() {
  const b = currentSpec;
  document.getElementById('spec-category').textContent = b.category.toUpperCase();
  document.getElementById('spec-name').textContent = b.name;
  document.getElementById('spec-engine').textContent = b.engine;
  document.getElementById('spec-tagline').textContent = b.tagline;
  document.getElementById('hud-bike-short').textContent = b.name;

  // Swatches
  const swWrap = document.getElementById('paint-swatches');
  swWrap.innerHTML = '';
  b.paints.forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.className = 'paint-swatch' + (idx === state.paintIndex ? ' active' : '');
    btn.style.background = p.hex;
    btn.title = p.name;
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.paintIndex = idx;
      bikeObj.setPaint(p);
      swWrap.querySelectorAll('.paint-swatch').forEach((el, j) => el.classList.toggle('active', j === idx));
    });
    swWrap.appendChild(btn);
  });

  // Stats
  const stats = [
    ['Top Speed', `${b.topSpeed} km/h`, (b.topSpeed / 200) * 100],
    ['Off-Road / Scree', `${Math.round(b.offroad * 100)}%`, b.offroad * 100],
    ['Water Crossing', `${Math.round(b.waterFord * 100)}%`, b.waterFord * 100],
    ['Snow / Ice Grip', `${Math.round(b.iceGrip * 100)}%`, b.iceGrip * 100],
    ['Power / Torque', `${b.powerBhp} bhp`, (b.powerBhp / 60) * 100],
    ['Fuel Tank', `${b.fuelLiters} L`, (b.fuelLiters / 18) * 100],
  ];
  document.getElementById('spec-stats').innerHTML = stats
    .map(
      ([label, val, pct]) => `
        <div class="stat-item">
          <div class="stat-label-row"><span>${label}</span><strong>${val}</strong></div>
          <div class="stat-track"><div class="stat-fill" style="width:${Math.min(100, pct)}%"></div></div>
        </div>`
    )
    .join('');

  document.querySelectorAll('.bike-tab').forEach((el, i) => el.classList.toggle('active', i === state.bikeIndex));
}

function populateSelectors() {
  const bikeTabs = document.getElementById('bike-tabs');
  bikeTabs.innerHTML = '';
  BIKE_CLASSES.forEach((b, idx) => {
    const tab = document.createElement('button');
    tab.className = 'bike-tab' + (idx === state.bikeIndex ? ' active' : '');
    tab.type = 'button';
    tab.innerHTML = `<span class="bt-cat">${b.category}</span><span class="bt-name">${b.name}</span>`;
    tab.addEventListener('click', () => {
      sound.ensureInit();
      spawnBike(idx, 0);
      sound.playStarter();
    });
    bikeTabs.appendChild(tab);
  });

  const zoneSel = document.getElementById('select-zone');
  zoneSel.innerHTML = ROUTE_ZONES.map(
    (z, i) => `<option value="${i}">${z.shortName} (${(z.labelElev || z.elevEnd).toLocaleString()}m • ${ROAD_CONDITIONS[z.surface].label})</option>`
  ).join('');

  const weatherSel = document.getElementById('select-weather');
  weatherSel.innerHTML = WEATHER_MODES.map(
    (w) => `<option value="${w.id}">${w.label}</option>`
  ).join('');

  // Quick Drawer chips
  const dw = document.getElementById('drawer-weather');
  WEATHER_MODES.forEach((w) => {
    const btn = document.createElement('button');
    btn.className = 'hud-btn';
    btn.type = 'button';
    btn.dataset.weather = w.id;
    btn.textContent = w.label;
    btn.addEventListener('click', () => {
      state.weatherMode = w.id;
      syncDrawerActive();
    });
    dw.appendChild(btn);
  });

  const dz = document.getElementById('drawer-zones');
  ROUTE_ZONES.forEach((z, idx) => {
    const btn = document.createElement('button');
    btn.className = 'hud-btn';
    btn.type = 'button';
    btn.dataset.zone = String(idx);
    btn.textContent = `${z.shortName}`;
    btn.addEventListener('click', () => jumpToZone(idx));
    dz.appendChild(btn);
  });

  const db = document.getElementById('drawer-bikes');
  BIKE_CLASSES.forEach((b, idx) => {
    const btn = document.createElement('button');
    btn.className = 'hud-btn';
    btn.type = 'button';
    btn.dataset.bike = String(idx);
    btn.textContent = b.category;
    btn.addEventListener('click', () => {
      sound.ensureInit();
      spawnBike(idx, 0);
      sound.playStarter();
    });
    db.appendChild(btn);
  });
}

function syncDrawerActive() {
  document.querySelectorAll('#drawer-weather .hud-btn').forEach((el) => {
    el.classList.toggle('active', el.dataset.weather === state.weatherMode);
  });
  document.querySelectorAll('#drawer-bikes .hud-btn').forEach((el) => {
    el.classList.toggle('active', Number(el.dataset.bike) === state.bikeIndex);
  });
}

function jumpToZone(zoneIdx) {
  const z = ROUTE_ZONES[zoneIdx] || ROUTE_ZONES[0];
  state.s = z.start + 12;
  state.lane = -1.0;
  state.speed = 0;
  state.gear = 1;
  state.lastZoneIdx = zoneIdx;
  state.snapCamera = true;
  if (world.resetRivalsAround) world.resetRivalsAround(state.s);
  showPassBanner('EXPEDITION SECTOR', z.passBanner, z.passSub);
  sound.playPassChime();
}

let countdownInterval = null;
function startCountdown() {
  if (countdownInterval) clearInterval(countdownInterval);
  const el = document.getElementById('countdown-overlay');
  let step = 3;
  state.countdown = 3;
  el.textContent = '3';
  el.classList.remove('hidden', 'go');
  sound.playCountdownBeep(false);
  countdownInterval = setInterval(() => {
    step--;
    if (step > 0) {
      state.countdown = step;
      el.textContent = String(step);
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      sound.playCountdownBeep(false);
    } else if (step === 0) {
      state.countdown = 0;
      el.textContent = 'GO!';
      el.classList.add('go');
      el.style.animation = 'none';
      void el.offsetWidth;
      el.style.animation = '';
      sound.playCountdownBeep(true);
    } else {
      clearInterval(countdownInterval);
      countdownInterval = null;
      el.classList.add('hidden');
    }
  }, 680);
}

function setPaused(paused) {
  state.paused = paused;
  const modal = document.getElementById('pause-modal');
  if (modal) modal.classList.toggle('hidden', !paused);
  const pm = document.getElementById('btn-pause-mute');
  if (pm) pm.textContent = sound.muted ? 'SOUND: OFF' : 'SOUND: ON';
}

function enterRide() {
  sound.ensureInit();
  const zIdx = Number(document.getElementById('select-zone').value || 0);
  state.weatherMode = document.getElementById('select-weather').value || 'auto';
  state.mode = 'riding';
  state.paused = false;
  state.fuel = 100;
  state.o2 = 100;
  state.speed = 0;
  state.raceMs = 0;
  state.prevRank = 8;
  document.getElementById('garage-overlay').classList.add('hidden');
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('ride-hud').classList.remove('hidden');
  syncDrawerActive();
  jumpToZone(zIdx);
  sound.playStarter();
  startCountdown();
}

function openGarage() {
  if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
  document.getElementById('countdown-overlay').classList.add('hidden');
  state.mode = 'garage';
  state.paused = false;
  state.speed = 0;
  document.getElementById('pause-modal').classList.add('hidden');
  document.getElementById('ride-hud').classList.add('hidden');
  document.getElementById('env-drawer').classList.add('hidden');
  document.getElementById('garage-overlay').classList.remove('hidden');
}

// Button bindings
document.getElementById('btn-start-ride').addEventListener('click', enterRide);
document.getElementById('btn-garage').addEventListener('click', openGarage);
const pauseBtn = document.getElementById('btn-pause');
if (pauseBtn) pauseBtn.addEventListener('click', () => setPaused(true));
document.getElementById('btn-resume').addEventListener('click', () => setPaused(false));
document.getElementById('btn-restart').addEventListener('click', () => {
  setPaused(false);
  jumpToZone(Math.max(0, state.lastZoneIdx));
  state.raceMs = 0;
  startCountdown();
});
document.getElementById('btn-pause-garage').addEventListener('click', openGarage);
const gfxBtn = document.getElementById('btn-pause-gfx');
if (gfxBtn) {
  gfxBtn.addEventListener('click', () => {
    ultraGfx = !ultraGfx;
    gfxBtn.textContent = ultraGfx ? 'GFX: ULTRA (BLOOM)' : 'GFX: HIGH (FAST)';
  });
}
document.getElementById('btn-pause-mute').addEventListener('click', () => {
  sound.ensureInit();
  toggleMute();
  document.getElementById('btn-pause-mute').textContent = sound.muted ? 'SOUND: OFF' : 'SOUND: ON';
});
window.addEventListener('keydown', (e) => {
  if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && state.mode === 'riding') {
    setPaused(!state.paused);
  }
});
document.getElementById('btn-audio-intro').addEventListener('click', () => { sound.ensureInit(); toggleMute(); });
document.getElementById('btn-mute').addEventListener('click', () => { sound.ensureInit(); toggleMute(); });
document.getElementById('btn-cam').addEventListener('click', cycleCamera);
document.getElementById('btn-light').addEventListener('click', toggleLights);
document.getElementById('btn-horn').addEventListener('click', () => sound.playHorn());
document.getElementById('btn-trans').addEventListener('click', (e) => {
  state.autoTrans = !state.autoTrans;
  e.target.textContent = state.autoTrans ? 'AUTO' : 'MAN';
});
document.getElementById('btn-open-panel').addEventListener('click', () => {
  document.getElementById('env-drawer').classList.toggle('hidden');
});
document.getElementById('btn-close-drawer').addEventListener('click', () => {
  document.getElementById('env-drawer').classList.add('hidden');
});

// Handle zone/weather preview changes right from Garage screen!
document.getElementById('select-zone').addEventListener('change', (e) => {
  const z = ROUTE_ZONES[Number(e.target.value)] || ROUTE_ZONES[0];
  state.s = z.start + 60;
});
document.getElementById('select-weather').addEventListener('change', (e) => {
  state.weatherMode = e.target.value;
});

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  resizeVisor();
});

// Init UI & Default Bike
populateSelectors();
spawnBike(state.bikeIndex, 0);
drawElevationProfile();

// --- Main Loop ---
let prevTime = performance.now();
const tmpPos = new THREE.Vector3();

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;
  const elapsed = now / 1000;

  const { zone, index: zoneIdx } = getZoneAt(state.s);
  const surfaceId = getSurfaceAt(state.s);
  const surface = ROAD_CONDITIONS[surfaceId] || ROAD_CONDITIONS.tarmac;
  const elevation = getElevationAt(state.s);
  const weatherTarget = state.weatherMode === 'auto' ? zone.weather : state.weatherMode;

  // Trigger dramatic pass arrival banner & Tibetan singing bowl chime
  if (state.mode === 'riding' && zoneIdx !== state.lastZoneIdx) {
    state.lastZoneIdx = zoneIdx;
    showPassBanner('ENTERING SECTOR', zone.passBanner, zone.passSub);
    sound.playPassChime();
  }
  if (performance.now() - state.lastPassTime > 4200) {
    document.getElementById('pass-banner').classList.add('hidden');
  }

  // Update weather, sky, lighting & particle systems
  const rp = sampleRoad(state.s);
  tmpPos.set(rp.x + Math.cos(rp.yaw) * state.lane, rp.y, rp.z);
  const wState = weatherSys.updateWeather(
    weatherTarget,
    tmpPos,
    elapsed,
    dt,
    state.speed,
    () => sound.playThunder()
  );
  world.setWetness(wState.wetness);
  const activeRun = state.mode === 'riding' && !state.paused && state.countdown <= 0;
  const raceInfo = world.updateWorld(elapsed, state.paused ? 0 : dt, wState.crosswind, state.s, activeRun);
  if (activeRun) {
    state.raceMs = (state.raceMs || 0) + dt * 1000;
    if (raceInfo.position < state.prevRank) {
      setAlert(`OVERTAKE! P${raceInfo.position}`, 1.2);
      sound.playWhoosh();
    }
    state.prevRank = raceInfo.position;
  }

  // Determine headlight state
  state.headlightOn = state.manualLight || wState.headlightAuto;
  bikeObj.headlightSpot.intensity = state.headlightOn ? (weatherTarget === 'night' ? 165 : weatherTarget === 'fog' ? 95 : 42) : 0;
  bikeObj.headGlow.material.opacity = state.headlightOn ? 0.85 : 0.25;
  bikeObj.headMat.emissiveIntensity = state.headlightOn ? 3.2 : 0.6;

  // --- Bike Physics ---
  let throttle = 0;
  let braking = 0;

  if (activeRun) {
    throttle = keys.up && state.fuel > 0.2 ? 1 : 0;
    braking = keys.down || keys.brakeHard ? 1 : 0;

    // Bike-class × road condition × weather grip matrix
    const bikeSurfAffinity =
      surfaceId === 'water' ? currentSpec.waterFord :
      surfaceId === 'ice' ? currentSpec.iceGrip :
      (surfaceId === 'gravel' || surfaceId === 'slush' || surfaceId === 'sand' || surfaceId === 'rockfall') ? currentSpec.offroad :
      1.0;

    const effGrip = Math.max(0.28, Math.min(1.0, surface.grip * (0.68 + bikeSurfAffinity * 0.42) * wState.gripMult));

    // Real Himalayan altitude power drop! (thinner oxygen above 3,600m)
    const altLoss = Math.max(0, (elevation - 3600) / 1759) * (currentSpec.id === 'adventure' ? 0.14 : 0.26);
    const maxSpeedMs = (currentSpec.topSpeed / 3.6) * (1 - altLoss * 0.45) * (1 - surface.drag * (1.2 - currentSpec.offroad * 0.45));

    // Slope gravity effect
    const slopeDrag = zone.grade * 4.5;

    // Automatic transmission shifting based on speed bands
    const gearRatioSpan = maxSpeedMs / currentSpec.gears;
    if (state.autoTrans) {
      const targetGear = Math.max(1, Math.min(currentSpec.gears, Math.floor((state.speed / Math.max(1, maxSpeedMs)) * currentSpec.gears) + 1));
      if (targetGear !== state.gear && state.speed > 1.5) {
        state.gear = targetGear;
        sound.playGearShift();
      }
    }

    // Acceleration / Drag / Braking
    const gearCap = (state.gear / currentSpec.gears) * maxSpeedMs * 1.12;
    const gearTorque = 1.35 - (state.gear / currentSpec.gears) * 0.55;
    const thrust = throttle * currentSpec.accel * 10.2 * gearTorque * (1 - altLoss);
    const decel = braking * currentSpec.braking * 18.0 * effGrip * (keys.brakeHard ? 1.25 : 1.0);
    const rollingDrag = 0.045 * state.speed + surface.drag * state.speed * 0.32 + slopeDrag * (state.speed > 1 ? 0.35 : 0);

    state.speed += (thrust - decel - rollingDrag) * dt;
    if (state.speed > gearCap) state.speed += (gearCap - state.speed) * Math.min(1, dt * 3.5);
    if (state.speed < 0) state.speed = 0;

    // RPM simulation
    const gearMinSpeed = ((state.gear - 1) / currentSpec.gears) * maxSpeedMs;
    const ratioPos = (state.speed - gearMinSpeed) / Math.max(1.5, gearRatioSpan);
    const targetRpm = currentSpec.idleRpm + Math.max(0, Math.min(1.08, ratioPos * 0.85 + throttle * 0.22)) * (currentSpec.redline - currentSpec.idleRpm);
    state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 10);

    // Steering, Crosswind & Slip physics
    const steerInput = (keys.left ? -1 : 0) + (keys.right ? 1 : 0);
    state.steer += (steerInput - state.steer) * Math.min(1, dt * 9);

    const speedNorm = Math.min(1, state.speed / 22);
    const latSpeed = state.steer * (5.2 + currentSpec.handling * 3.4) * (0.35 + speedNorm * 0.65) * (0.72 + effGrip * 0.36);
    const windPush = (weatherTarget === 'dust' || weatherTarget === 'snow' || weatherTarget === 'hail')
      ? wState.crosswind * 0.14 * speedNorm
      : wState.crosswind * 0.03 * speedNorm;

    // Rear tire slip / fishtail warning on black ice, water, mud & hard braking!
    const slipTrigger = (1 - effGrip) * (Math.abs(state.steer) * 0.85 + braking * 1.1 + throttle * 0.4) * speedNorm;
    state.slipAmount += (Math.min(1, slipTrigger) - state.slipAmount) * Math.min(1, dt * 5);
    const fishtail = state.slipAmount > 0.25 ? Math.sin(elapsed * 16) * state.slipAmount * 0.45 : 0;

    state.lane += (latSpeed + windPush + fishtail) * dt;
    const maxLane = rp.width * 0.5 - 0.85;
    if (state.lane < -maxLane) { state.lane = -maxLane; state.shake = Math.max(state.shake, 0.2); }
    if (state.lane > maxLane) {
      state.lane = maxLane;
      state.shake = Math.max(state.shake, 0.25);
      if (state.speed > 10) setAlert('CLIFF EDGE — KEEP LEFT!', 1.2);
    }

    // Advance along spline
    state.s += state.speed * dt;
    if (state.s >= EXPEDITION_TOTAL_LEN) {
      state.s -= EXPEDITION_TOTAL_LEN;
      showPassBanner('EXPEDITION COMPLETE', 'LADAKH LOOP CONQUERED', 'Starting fresh lap from Sissu Valley');
      sound.playPassChime();
    }

    // Suspension bounce from road roughness
    const bumpTarget = (Math.sin(elapsed * (12 + state.speed * 0.9)) + Math.cos(elapsed * 19.3)) * surface.roughness * Math.min(1, state.speed / 12) * 0.16;
    state.bounceVel += (bumpTarget - state.bounceY) * 180 * dt;
    state.bounceVel *= Math.pow(0.06, dt);
    state.bounceY += state.bounceVel * dt;

    // Dynamic lean angle into turns & crosswinds
    const targetLean = -state.steer * (0.28 + speedNorm * 0.22) - fishtail * 0.22 + windPush * 0.04;
    state.lean += (targetLean - state.lean) * Math.min(1, dt * 8);

    // Fuel consumption & high-altitude Oxygen / AMS meter
    if (state.speed > 0.5) {
      const burn = (0.045 + throttle * 0.08) * (1 + altLoss * 0.5) * (14 / currentSpec.fuelLiters);
      state.fuel = Math.max(0, state.fuel - burn * dt);
      if (state.fuel < 15 && state.alertTimer <= 0) setAlert('LOW FUEL — STOP AT MAGGI DHABA [R]', 2.0);
    }
    const o2Target = elevation > 4600 ? 40 : elevation > 4100 ? 68 : 100;
    state.o2 += (o2Target - state.o2) * Math.min(1, dt * 0.06);

    // Check proximity to roadside Maggi/Chai/Fuel Dhaba
    state.nearDhaba = world.dhabaPositions.some((d) => Math.abs(d.s - state.s) < 28);
    document.getElementById('dhaba-prompt').classList.toggle('hidden', !state.nearDhaba);

    // Traffic & Yak collision detection
    state.crashCooldown = Math.max(0, state.crashCooldown - dt);
    if (state.crashCooldown <= 0) {
      for (const actor of world.trafficActors) {
        const ds = Math.abs(actor.s - state.s);
        if (ds < 3.4) {
          const dLat = Math.abs(actor.mesh.position.x - (rp.x + Math.cos(rp.yaw) * state.lane));
          if (dLat < actor.halfWidth + 0.55 && state.speed > 4) {
            state.speed *= 0.35;
            state.shake = 0.7;
            state.crashCooldown = 1.6;
            sound.playExhaustPop();
            setAlert(actor.kind === 'yak' ? 'YAK ON ROAD! HONK [H]' : 'CLOSE CALL WITH CONVOY!', 1.8);
          }
        }
      }
    }

    if (state.slipAmount > 0.42 && state.alertTimer <= 0) {
      setAlert(surfaceId === 'ice' ? 'BLACK ICE SLIP!' : 'TIRE SLIP — EASE THROTTLE', 1.2);
    }

    // Emit rear wheel dust / mud / water spray arcs!
    if (state.speed > 3 && (surface.dustColor || wState.wetness > 0.45)) {
      state.sprayTimer += dt;
      if (state.sprayTimer > 0.024) {
        state.sprayTimer = 0;
        const sprayColor = surface.dustColor || '#b7d4e5';
        weatherSys.setSprayColor(sprayColor);
        const rx = rp.x + Math.cos(rp.yaw) * state.lane - Math.sin(rp.yaw) * 0.9;
        const rz = rp.z + Math.cos(rp.yaw) * 0.95;
        const isWater = surfaceId === 'water';
        for (let k = 0; k < (isWater ? 3 : 1); k++) {
          weatherSys.emitSpray(
            rx + (Math.random() - 0.5) * (isWater ? 0.85 : 0.35),
            rp.y + 0.16,
            rz,
            (Math.random() - 0.5) * (isWater ? 5.2 : 1.6) + wState.crosswind * 0.3,
            (isWater ? 2.6 : 0.9) + Math.random() * (isWater ? 2.4 : 0.9),
            2.2 + state.speed * 0.2
          );
        }
      }
    }

    // Subtle cold high-altitude exhaust condensation puff
    if (elevation > 3800 || weatherTarget === 'snow') {
      state.exhaustTimer += dt;
      if (state.exhaustTimer > 0.11) {
        state.exhaustTimer = 0;
        const tip = bikeObj.exhaustTips[0];
        weatherSys.setSprayColor('#d8e6f2');
        weatherSys.emitSpray(
          rp.x + Math.cos(rp.yaw) * state.lane + tip.x,
          rp.y + tip.y,
          rp.z + tip.z,
          (Math.random() - 0.5) * 0.3,
          0.4,
          1.2
        );
      }
    }

    state.alertTimer = Math.max(0, state.alertTimer - dt);
    if (state.alertTimer <= 0) document.getElementById('alert-pill').classList.add('hidden');
  } else {
    // Showcase idle rev & gentle breathing animation
    state.rpm = currentSpec.idleRpm + Math.sin(elapsed * 4.2) * 45;
    state.lean = -0.11; // parked on side stand look
    state.steer = 0.22;
    state.bounceY = 0;
  }

  // Apply transforms to articulated 3D motorcycle & rider
  const p = sampleRoad(state.s);
  const bx = p.x + Math.cos(p.yaw) * state.lane;
  const bz = p.z;
  bikeObj.root.position.set(bx, p.y, bz);
  bikeObj.root.rotation.y = p.yaw;

  bikeObj.body.position.y = state.bounceY;
  bikeObj.body.rotation.z = state.lean;
  bikeObj.body.rotation.x = braking > 0.1 ? 0.045 : throttle > 0.1 ? -0.025 : 0;
  bikeObj.steerPivot.rotation.y = -state.steer * 0.36;

  // Spin wheels accurately from ground speed
  state.wheelRot -= (state.speed / Math.max(0.25, bikeObj.wheelRadius)) * dt;
  bikeObj.frontWheel.rotation.x = state.wheelRot;
  bikeObj.rearWheel.rotation.x = state.wheelRot;

  // Brake light flare
  bikeObj.tailMat.emissiveIntensity = braking > 0 ? 4.8 : 1.3;
  bikeObj.tailGlow.material.opacity = braking > 0 ? 0.95 : 0.42;

  // Flutter rider's yellow Ladakh scarf in wind!
  bikeObj.scarf.rotation.x = Math.PI * 0.44 + Math.min(0.4, state.speed * 0.015) + Math.sin(elapsed * (8 + state.speed * 0.4)) * 0.18;
  bikeObj.scarf.rotation.z = Math.cos(elapsed * 6.5) * 0.16;

  // --- Camera Rig ---
  state.shake = Math.max(0, state.shake - dt * 1.8);
  const sX = (Math.random() - 0.5) * state.shake * 0.35;
  const sY = (Math.random() - 0.5) * state.shake * 0.25;

  if (state.mode === 'garage') {
    state.showcaseAngle += dt * 0.22;
    const dist = 3.85;
    const cx = bx + Math.sin(state.showcaseAngle) * dist;
    const cz = bz + Math.cos(state.showcaseAngle) * dist;
    camera.position.lerp(new THREE.Vector3(cx, p.y + 1.48, cz), Math.min(1, dt * 4));
    camera.lookAt(bx, p.y + 0.92, bz - 0.1);
    camera.fov = 50;
    camera.updateProjectionMatrix();
  } else if (state.camMode === 1) {
    // Rider Helmet / Cockpit POV looking right over handlebars & speedo!
    const off = bikeObj.cockpitOffset;
    const cx = bx + Math.sin(p.yaw) * -0.1 + sX * 0.4;
    const cy = p.y + off.y + state.bounceY + sY * 0.4;
    const cz = bz + Math.cos(p.yaw) * 0.08;
    camera.position.set(cx, cy, cz);
    camera.lookAt(
      bx - Math.sin(p.yaw) * 34 + state.steer * 5,
      p.y + 1.15 - zone.grade * 4,
      bz - Math.cos(p.yaw) * 34
    );
    camera.fov = 66 + Math.min(10, state.speed * 0.18);
    camera.updateProjectionMatrix();
  } else if (state.camMode === 2) {
    // Dramatic low-angle cinematic tracking shot showcasing mountain cliffs & snow peaks
    const cx = bx + Math.sin(p.yaw) * 5.2 + 2.4 + sX;
    const cz = bz + Math.cos(p.yaw) * 5.2;
    camera.position.lerp(new THREE.Vector3(cx, p.y + 1.65 + sY, cz), Math.min(1, dt * 5));
    camera.lookAt(bx - Math.sin(p.yaw) * 8, p.y + 1.1, bz - Math.cos(p.yaw) * 14);
    camera.fov = 58;
    camera.updateProjectionMatrix();
  } else {
    // Heroic low, close over-the-rear-wheel Chase Cam (like pro MotoGP/mobile bike racers!)
    const pullBack = 3.05 + Math.min(1.05, state.speed * 0.022);
    const desired = new THREE.Vector3(
      bx + Math.sin(p.yaw) * pullBack - state.steer * 0.42 + sX,
      p.y + 1.48 + sY,
      bz + Math.cos(p.yaw) * pullBack
    );
    camera.position.lerp(desired, state.snapCamera ? 1 : Math.min(1, dt * 8.0));
    state.snapCamera = false;
    camera.lookAt(bx - Math.sin(p.yaw) * 26, p.y + 1.08, bz - Math.cos(p.yaw) * 26);
    camera.rotation.z += state.lean * 0.24;
    camera.fov = 66 + Math.min(15, state.speed * 0.28);
    camera.updateProjectionMatrix();
  }

  // --- Update Sound Engine ---
  const speedKmh = Math.round(state.speed * 3.6);
  sound.update({
    dt,
    rpm: state.rpm,
    redline: currentSpec.redline,
    throttle,
    speedKmh,
    surface: surfaceId,
    weather: weatherTarget,
    crosswind: wState.crosswind,
    riding: state.mode === 'riding',
  });

  // --- Update Visor Screen FX & HUD ---
  updateVisorFX(dt, weatherTarget, surfaceId, speedKmh, state.o2, wState.lightningFlash);

  if (state.mode === 'riding') {
    document.getElementById('hud-zone').textContent = zone.name;
    const posEl = document.getElementById('hud-pos');
    if (posEl && raceInfo) posEl.textContent = String(raceInfo.position);
    const zNumEl = document.getElementById('hud-zone-num');
    if (zNumEl) zNumEl.textContent = `${zoneIdx + 1}/${ROUTE_ZONES.length}`;

    const timerEl = document.getElementById('hud-timer');
    if (timerEl) {
      const ms = Math.floor(state.raceMs || 0);
      const mins = String(Math.floor(ms / 60000)).padStart(2, '0');
      const secs = String(Math.floor((ms % 60000) / 1000)).padStart(2, '0');
      const rem = String(ms % 1000).padStart(3, '0');
      timerEl.textContent = `\u23F1 ${mins}:${secs}.${rem}`;
    }

    const surfChip = document.getElementById('hud-surface');
    surfChip.textContent = surface.label;
    surfChip.style.borderColor = surface.badgeColor;

    const wLabel = WEATHER_MODES.find((w) => w.id === weatherTarget)?.label || weatherTarget;
    document.getElementById('hud-weather').textContent = wLabel;
    document.getElementById('hud-alt').textContent = `${elevation.toLocaleString()}m`;
    document.getElementById('hud-wind').textContent = `${Math.round(Math.abs(wState.crosswind) * 3.2)} km/h`;
    document.getElementById('hud-dist').textContent = `${(state.s / 1000).toFixed(1)} / ${(EXPEDITION_TOTAL_LEN / 1000).toFixed(1)} km`;
    document.getElementById('bar-route').style.width = `${(state.s / EXPEDITION_TOTAL_LEN) * 100}%`;

    const o2Bar = document.getElementById('bar-o2');
    o2Bar.style.width = `${Math.round(state.o2)}%`;
    o2Bar.style.background = state.o2 < 45 ? '#ef4444' : state.o2 < 70 ? '#f59e0b' : '#22d3ee';

    document.getElementById('hud-speed').textContent = String(speedKmh);
    document.getElementById('hud-gear').textContent = state.speed < 0.5 && throttle === 0 ? 'N' : String(state.gear);

    const rpmFrac = Math.max(0, Math.min(1, state.rpm / currentSpec.redline));
    const rpmArc = document.getElementById('rpm-arc');
    if (rpmArc) {
      rpmArc.setAttribute('stroke-dasharray', `${(rpmFrac * 220).toFixed(1)} 314`);
      rpmArc.style.stroke = rpmFrac > 0.85 ? '#ef4444' : '#ffffff';
    }
    const barRpm = document.getElementById('bar-rpm');
    if (barRpm) barRpm.style.width = `${Math.min(100, rpmFrac * 100)}%`;

    const fuelBar = document.getElementById('bar-fuel');
    if (fuelBar) {
      fuelBar.style.width = `${Math.round(state.fuel)}%`;
      fuelBar.style.background = state.fuel < 20 ? '#ef4444' : '#f59e0b';
    }
    document.getElementById('hud-fuel').textContent = `${Math.round(state.fuel)}%`;

    const gripPct = Math.round(Math.max(0.28, surface.grip * wState.gripMult) * 100);
    const gripEl = document.getElementById('hud-grip');
    gripEl.textContent = `GRIP ${gripPct}%`;
    gripEl.style.color = gripPct < 50 ? '#ef4444' : gripPct < 75 ? '#f59e0b' : '#a3e635';

    drawElevationProfile();
  }

  if (ultraGfx) composer.render();
  else renderer.render(scene, camera);
}

requestAnimationFrame(tick);
