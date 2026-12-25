// Authentic Leh-Ladakh Expedition Route (scaled compactly for thrilling continuous play)
// Total loop ~7,200m of handcrafted 3D road where every kilometer delivers distinct terrain,
// road conditions, weather transitions, iconic BRO signage, and landmarks.

export const EXPEDITION_TOTAL_LEN = 7200; // meters in 3D world

export const ROUTE_ZONES = [
  {
    id: 'atal_approach',
    name: 'Atal Tunnel & Sissu',
    shortName: 'Sissu',
    start: 0,
    end: 750,
    elevStart: 2850,
    elevEnd: 3120,
    surface: 'tarmac',
    subSurfaces: [{ offset: 480, len: 120, surface: 'cracked' }],
    weather: 'clear',
    roadWidth: 10.5,
    curveAmp: 0.45,
    curveFreq: 0.0085,
    grade: 0.025,
    cliffColor: '#5c5850',
    rockColor: '#4a4f4a',
    grassMix: 0.55,
    snowLine: 0.55,
    riverBelow: true,
    hasLake: false,
    hasDunes: false,
    signTitle: 'ATAL TUNNEL • SISSU',
    signSub: 'ALT 3,120 M • WELCOME TO LAHAUL',
    signJoke: 'DRIVE SLOW — MOUNTAINS ARE CALLING',
    dhabaAt: 360,
    prayerFlags: [140, 520],
    passBanner: 'SISSU VALLEY — 3,120m',
    passSub: 'Smooth BRO tarmac along the Chandra River',
  },
  {
    id: 'rohtang_slush',
    name: 'Pagal Nala & Rani Nallah',
    shortName: 'Pagal Nala',
    start: 750,
    end: 1500,
    elevStart: 3120,
    elevEnd: 3980,
    surface: 'slush',
    subSurfaces: [
      { offset: 140, len: 140, surface: 'water' },
      { offset: 430, len: 160, surface: 'water' },
      { offset: 600, len: 110, surface: 'rockfall' },
    ],
    weather: 'rain',
    roadWidth: 9.8,
    curveAmp: 0.65,
    curveFreq: 0.011,
    grade: 0.06,
    cliffColor: '#4f483e',
    rockColor: '#3f3d39',
    grassMix: 0.25,
    snowLine: 0.40,
    riverBelow: true,
    hasLake: false,
    hasDunes: false,
    signTitle: 'PAGAL NALA • CAUTION',
    signSub: 'GLACIAL WATER CROSSING AHEAD',
    signJoke: 'BE GENTLE ON MY CURVES — BRO',
    dhabaAt: 310,
    prayerFlags: [100, 390, 660],
    passBanner: 'PAGAL NALA — 3,840m',
    passSub: 'Glacial slush & rushing nullah crossings',
  },
  {
    id: 'baralacha',
    name: 'Baralacha La Pass',
    shortName: 'Baralacha La',
    start: 1500,
    end: 2350,
    elevStart: 3980,
    elevEnd: 4890,
    surface: 'ice',
    subSurfaces: [
      { offset: 220, len: 140, surface: 'gravel' },
      { offset: 520, len: 170, surface: 'water' },
    ],
    weather: 'snow',
    roadWidth: 9.4,
    curveAmp: 0.55,
    curveFreq: 0.010,
    grade: 0.055,
    cliffColor: '#696c72',
    rockColor: '#8d96a0',
    grassMix: 0.0,
    snowLine: 0.16,
    riverBelow: false,
    hasLake: false,
    hasDunes: false,
    signTitle: 'BARALACHA LA • 4,890 M',
    signSub: 'HIGH ALTITUDE PASS • BLACK ICE ZONE',
    signJoke: 'IF YOU ARE MARRIED, DIVORCE SPEED',
    dhabaAt: 710,
    prayerFlags: [120, 420, 770],
    passBanner: 'BARALACHA LA — 4,890m',
    passSub: 'Sub-zero crosswinds • Watch for black ice',
  },
  {
    id: 'gata_loops',
    name: 'Gata Loops (21 Hairpins)',
    shortName: 'Gata Loops',
    start: 2350,
    end: 3200,
    elevStart: 4890,
    elevEnd: 4650,
    surface: 'hairpin',
    subSurfaces: [
      { offset: 240, len: 130, surface: 'cracked' },
      { offset: 520, len: 120, surface: 'rockfall' },
    ],
    weather: 'fog',
    roadWidth: 9.0,
    curveAmp: 1.45,
    curveFreq: 0.022,
    grade: -0.025,
    cliffColor: '#8c7258',
    rockColor: '#6e5742',
    grassMix: 0.0,
    snowLine: 0.62,
    riverBelow: true,
    hasLake: false,
    hasDunes: false,
    signTitle: 'GATA LOOPS • 21 HAIRPINS',
    signSub: 'ALT 4,669 M • SHEER DROP AHEAD',
    signJoke: 'KEEP NERVES OF STEEL ON SWITCHBACKS',
    dhabaAt: 640,
    prayerFlags: [90, 320, 590, 780],
    passBanner: 'GATA LOOPS — 4,669m',
    passSub: '21 legendary switchbacks carved into cliff faces',
  },
  {
    id: 'more_plains',
    name: 'More Plains & Pang',
    shortName: 'More Plains',
    start: 3200,
    end: 4050,
    elevStart: 4650,
    elevEnd: 4800,
    surface: 'sand',
    subSurfaces: [
      { offset: 180, len: 180, surface: 'tarmac' },
      { offset: 530, len: 150, surface: 'gravel' },
    ],
    weather: 'dust',
    roadWidth: 12.2,
    curveAmp: 0.25,
    curveFreq: 0.005,
    grade: 0.012,
    cliffColor: '#b08b60',
    rockColor: '#916e49',
    grassMix: 0.05,
    snowLine: 0.72,
    riverBelow: false,
    hasLake: false,
    hasDunes: true,
    signTitle: 'MORE PLAINS • 4,800 M',
    signSub: 'HIGH ALTITUDE PLATEAU • CROSSWINDS',
    signJoke: 'DARLING I LIKE YOU, BUT NOT SO FAST',
    dhabaAt: 420,
    prayerFlags: [140, 680],
    passBanner: 'MORE PLAINS — 4,800m',
    passSub: 'Endless golden high desert • Heavy crosswinds',
  },
  {
    id: 'tanglang_la',
    name: 'Tanglang La Ascent',
    shortName: 'Tanglang La',
    start: 4050,
    end: 4850,
    elevStart: 4800,
    elevEnd: 5328,
    surface: 'gravel',
    subSurfaces: [
      { offset: 160, len: 140, surface: 'rockfall' },
      { offset: 480, len: 160, surface: 'ice' },
    ],
    weather: 'hail',
    roadWidth: 9.2,
    curveAmp: 0.92,
    curveFreq: 0.014,
    grade: 0.05,
    cliffColor: '#745646',
    rockColor: '#524039',
    grassMix: 0.0,
    snowLine: 0.28,
    riverBelow: true,
    hasLake: false,
    hasDunes: false,
    signTitle: 'TANGLANG LA • 5,328 M',
    signSub: 'WORLD\'S 2ND HIGHEST PASS • HAIL ZONE',
    signJoke: 'NO RACE, NO CHASE — ENJOY LADAKH',
    dhabaAt: 220,
    prayerFlags: [110, 390, 690],
    passBanner: 'TANGLANG LA — 5,328m',
    passSub: 'Thin oxygen • Loose scree & sudden hailstorms',
  },
  {
    id: 'leh_night',
    name: 'Indus Gorge to Leh',
    shortName: 'Leh Valley',
    start: 4850,
    end: 5550,
    elevStart: 5328,
    elevEnd: 3500,
    surface: 'tarmac',
    subSurfaces: [
      { offset: 260, len: 150, surface: 'cracked' },
    ],
    weather: 'night',
    roadWidth: 10.6,
    curveAmp: 0.50,
    curveFreq: 0.009,
    grade: -0.04,
    cliffColor: '#554952',
    rockColor: '#3f3842',
    grassMix: 0.15,
    snowLine: 0.65,
    riverBelow: true,
    hasLake: false,
    hasDunes: false,
    signTitle: 'LEH CITY • 3,500 M',
    signSub: 'INDUS VALLEY HIGHWAY • NIGHT SECTOR',
    signJoke: 'USE DIPPER AT NIGHT — STAY ALIVE',
    dhabaAt: 420,
    prayerFlags: [160, 500],
    passBanner: 'LEH VALLEY — 3,500m',
    passSub: 'Starry Himalayan night • High beam advised',
  },
  {
    id: 'khardung_la',
    name: 'Khardung La Top',
    shortName: 'Khardung La',
    start: 5550,
    end: 6350,
    elevStart: 4920,
    elevEnd: 5359,
    labelElev: 5359,
    surface: 'ice',
    subSurfaces: [
      { offset: 120, len: 150, surface: 'gravel' },
      { offset: 360, len: 140, surface: 'water' },
      { offset: 580, len: 120, surface: 'slush' },
    ],
    weather: 'snow',
    roadWidth: 9.0,
    curveAmp: 1.05,
    curveFreq: 0.015,
    grade: 0.06,
    cliffColor: '#6d7078',
    rockColor: '#98a0aa',
    grassMix: 0.0,
    snowLine: 0.10,
    riverBelow: false,
    hasLake: false,
    hasDunes: false,
    signTitle: 'KHARDUNG LA • 5,359 M',
    signSub: 'GATEWAY TO NUBRA & SHYOK VALLEY',
    signJoke: 'PROUDLY MAINTAINED BY HIMANK BRO',
    dhabaAt: 720,
    prayerFlags: [100, 310, 540, 740],
    passBanner: 'KHARDUNG LA — 5,359m',
    passSub: 'Highest expedition crest • Extreme altitude',
  },
  {
    id: 'pangong_tso',
    name: 'Chang La to Pangong Tso',
    shortName: 'Pangong Tso',
    start: 6350,
    end: 7200,
    elevStart: 4380,
    elevEnd: 4250,
    labelElev: 4250,
    surface: 'tarmac',
    subSurfaces: [
      { offset: 160, len: 130, surface: 'water' },
      { offset: 380, len: 120, surface: 'sand' },
    ],
    weather: 'golden',
    roadWidth: 10.8,
    curveAmp: 0.48,
    curveFreq: 0.0085,
    grade: -0.02,
    cliffColor: '#a87d56',
    rockColor: '#7b5c49',
    grassMix: 0.08,
    snowLine: 0.58,
    riverBelow: false,
    hasLake: true,
    hasDunes: true,
    signTitle: 'PANGONG TSO • 4,250 M',
    signSub: 'THE TURQUOISE LAKE OF LADAKH',
    signJoke: 'LEAVE ONLY TIRE TRACKS, TAKE MEMORIES',
    dhabaAt: 610,
    prayerFlags: [120, 480, 760],
    passBanner: 'PANGONG TSO — 4,250m',
    passSub: 'Golden hour over the shimmering turquoise lake',
  },
];

export function getZoneAt(s) {
  const clamped = ((s % EXPEDITION_TOTAL_LEN) + EXPEDITION_TOTAL_LEN) % EXPEDITION_TOTAL_LEN;
  for (let i = 0; i < ROUTE_ZONES.length; i++) {
    const z = ROUTE_ZONES[i];
    if (clamped >= z.start && clamped < z.end) return { zone: z, index: i, localS: clamped - z.start };
  }
  return { zone: ROUTE_ZONES[0], index: 0, localS: 0 };
}

export function getSurfaceAt(s) {
  const { zone, localS } = getZoneAt(s);
  if (zone.subSurfaces) {
    for (const sub of zone.subSurfaces) {
      if (localS >= sub.offset && localS < sub.offset + sub.len) {
        return sub.surface;
      }
    }
  }
  return zone.surface;
}

export function getElevationAt(s) {
  const { zone, localS } = getZoneAt(s);
  const t = Math.max(0, Math.min(1, localS / (zone.end - zone.start)));
  const smooth = t * t * (3 - 2 * t);
  return Math.round(zone.elevStart + (zone.elevEnd - zone.elevStart) * smooth);
}

// Smooth deterministic spline math for road center X and height Y along travel distance `s`
// Pre-integrated lookup table guarantees C1 continuity across every zone boundary.
const STEP = 4;
const SAMPLES = Math.ceil(EXPEDITION_TOTAL_LEN / STEP) + 2;
const roadX = new Float32Array(SAMPLES);
const roadY = new Float32Array(SAMPLES);
const roadYaw = new Float32Array(SAMPLES);
const roadWidthArr = new Float32Array(SAMPLES);

function buildSplineTables() {
  let x = 0;
  let y = 0;
  let yaw = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const s = Math.min(i * STEP, EXPEDITION_TOTAL_LEN);
    const { zone } = getZoneAt(s);

    // Smooth blend near zone boundaries
    const zLen = zone.end - zone.start;
    const localS = s - zone.start;
    let targetYaw = Math.sin(s * zone.curveFreq) * zone.curveAmp;
    targetYaw += Math.sin(s * zone.curveFreq * 2.13 + 1.3) * (zone.curveAmp * 0.28);

    // Add dramatic hairpin switchback pulse in Gata Loops
    if (zone.id === 'gata_loops') {
      const wave = Math.sin(localS * 0.035);
      targetYaw = Math.tanh(wave * 1.9) * 1.15;
    }

    // Gentle transition
    yaw += (targetYaw - yaw) * 0.085;
    roadYaw[i] = yaw;
    roadX[i] = x;
    roadY[i] = y;
    roadWidthArr[i] = zone.roadWidth;

    const grade = zone.grade * 0.65;
    x += Math.sin(yaw) * STEP;
    y += Math.max(-0.35, Math.min(0.45, grade)) * STEP + Math.sin(s * 0.015) * 0.08;
    // Softly prevent drifting too far vertically over a loop
    if (y > 95) y = 95 - (y - 95) * 0.2;
    if (y < -45) y = -45 + (-45 - y) * 0.2;

    // Gentle damping toward 0 at very end so looping feels seamless
    if (i > SAMPLES - 25) {
      x *= 0.85;
      y *= 0.85;
      yaw *= 0.85;
    }
    void zLen;
  }
}

buildSplineTables();

export function sampleRoad(s) {
  const wrapped = ((s % EXPEDITION_TOTAL_LEN) + EXPEDITION_TOTAL_LEN) % EXPEDITION_TOTAL_LEN;
  const f = wrapped / STEP;
  const i0 = Math.floor(f) % SAMPLES;
  const i1 = (i0 + 1) % SAMPLES;
  const t = f - Math.floor(f);

  const x = roadX[i0] + (roadX[i1] - roadX[i0]) * t;
  const y = roadY[i0] + (roadY[i1] - roadY[i0]) * t;
  const yaw = roadYaw[i0] + (roadYaw[i1] - roadYaw[i0]) * t;
  const width = roadWidthArr[i0] + (roadWidthArr[i1] - roadWidthArr[i0]) * t;
  // Z goes forward negatively in Three.js world space
  return { x, y, z: -wrapped, yaw, width, s: wrapped };
}
