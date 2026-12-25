import * as THREE from 'three';
import { EXPEDITION_TOTAL_LEN, ROUTE_ZONES, getZoneAt, getSurfaceAt, getElevationAt, sampleRoad } from '../data/route.js';
import { BIKE_CLASSES } from '../data/bikes.js';
import { buildMotorcycle } from './bikeBuilder.js';
import {
  createRoadTextures,
  createRockTexture,
  createBroSignTexture,
  createMilestoneTexture,
  createGantryBannerTexture,
  createBarrierTexture,
  createMonasteryTexture,
} from './textures.js';

function seededRand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function buildPrayerFlagArch(x, y, z, yaw, width, animatedFlags) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.9 });
  const span = width + 2.8;
  const h = 6.2;

  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, h, 8), poleMat);
    pole.position.set(side * (span * 0.5), h * 0.5, 0);
    pole.castShadow = true;
    g.add(pole);
  }

  // Catenary rope + vibrant Tibetan lung-ta flags (Blue, White, Red, Green, Yellow)
  const flagColors = [0x1d4ed8, 0xf8fafc, 0xdc2626, 0x16a34a, 0xeab308];
  const ropePts = [];
  const count = 16;
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const fx = (t - 0.5) * span;
    const sag = Math.sin(t * Math.PI) * 1.15;
    const fy = h - 0.35 - sag;
    ropePts.push(new THREE.Vector3(fx, fy, 0));

    if (i < count) {
      const fMat = new THREE.MeshStandardMaterial({
        color: flagColors[i % flagColors.length],
        roughness: 0.85,
        side: THREE.DoubleSide,
      });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.58), fMat);
      flag.position.set(fx + span / (count * 2), fy - 0.28, 0);
      flag.userData.phase = i * 0.7 + z * 0.05;
      g.add(flag);
      animatedFlags.push(flag);
    }
  }
  const ropeGeo = new THREE.BufferGeometry().setFromPoints(ropePts);
  const rope = new THREE.Line(ropeGeo, new THREE.LineBasicMaterial({ color: 0x3f3f46 }));
  g.add(rope);
  return g;
}

function buildGantryArch(x, y, z, yaw, width, title, sub, leftHex, rightHex) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const span = width + 4.4;
  const h = 7.4;
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.35 });

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.65, h, 0.72), steelMat);
    leg.position.set(side * (span * 0.5), h * 0.5, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  // Horizontal steel bridge beam
  const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 1.0, 1.35, 1.05), steelMat);
  beam.position.set(0, h - 0.55, 0);
  beam.castShadow = true;
  g.add(beam);

  // Vivid double-sided painted pass banner
  const bTex = createGantryBannerTexture(title, sub, leftHex, rightHex);
  const bannerMat = new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.45, metalness: 0.1 });
  const frontBanner = new THREE.Mesh(new THREE.PlaneGeometry(span * 0.76, 1.72), bannerMat);
  frontBanner.position.set(0, h - 0.55, 0.56);
  g.add(frontBanner);
  const backBanner = frontBanner.clone();
  backBanner.position.z = -0.56;
  backBanner.rotation.y = Math.PI;
  g.add(backBanner);

  return g;
}

const monasteryTexRed = createMonasteryTexture('#991b1b');
const monasteryTexBlue = createMonasteryTexture('#1e40af');

function buildLadakhBuilding(w = 14, h = 7.5, d = 9, blueAccent = false) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({
    map: blueAccent ? monasteryTexBlue : monasteryTexRed,
    roughness: 0.72,
    metalness: 0.08,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: blueAccent ? 0x1e3a8a : 0x7f1d1d,
    roughness: 0.65,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x3f434a, roughness: 0.85 });

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.9, d + 0.8), baseMat);
  foundation.position.y = 0.45;
  g.add(foundation);

  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  main.position.y = 0.9 + h * 0.5;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Upper recessed terrace penthouse (authentic Leh palace / modern paddock silhouette)
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, h * 0.48, d * 0.74), wallMat);
  upper.position.set(0, 0.9 + h + h * 0.24, 0);
  upper.castShadow = true;
  g.add(upper);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.55, d + 0.4), roofMat);
  trim.position.y = 0.9 + h + 0.22;
  g.add(trim);

  return g;
}

function buildDhabaTent(x, y, z, yaw) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yaw;

  const tarps = [0x1e3a8a, 0xd97706, 0x0f766e];
  const tarpMat = new THREE.MeshStandardMaterial({
    color: tarps[Math.floor(seededRand(z) * tarps.length)],
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  // Tent canopy
  const tent = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.7, 3.8), tarpMat);
  tent.position.set(0, 1.35, 0);
  tent.castShadow = true;
  tent.receiveShadow = true;
  g.add(tent);

  // Sloped roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.0, 1.5, 4), new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.9 }));
  roof.position.set(0, 3.2, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  // Warm lantern inside/front ("MAGGI & CHAI POINT")
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffedd5,
    emissive: 0xf59e0b,
    emissiveIntensity: 3.0,
  });
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), lanternMat);
  lantern.position.set(0, 2.2, 2.05);
  g.add(lantern);

  const glow = new THREE.PointLight(0xffb347, 16, 22, 1.6);
  glow.position.set(0, 2.3, 2.4);
  g.add(glow);

  // Red jerry-can fuel barrels outside
  const drumMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.4, roughness: 0.5 });
  for (let i = 0; i < 2; i++) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 12), drumMat);
    drum.position.set(2.9 + i * 0.72, 0.46, 0.6);
    drum.castShadow = true;
    g.add(drum);
  }

  // Painted roadside board ("MAGGI • CHAI • FUEL")
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAGGI & CHAI', 128, 42);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('FUEL • REST • O2', 128, 72);
  const signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 1.2),
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  board.position.set(0, 3.0, 2.02);
  g.add(board);

  return g;
}

function buildChorten() {
  const g = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xebe7de, roughness: 0.9 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.8, roughness: 0.25 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 2.4), whiteMat);
  base.position.y = 0.55;
  base.castShadow = true;
  g.add(base);

  const band = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.25, 2.48), redMat);
  band.position.y = 1.0;
  g.add(band);

  const mid = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 1.7), whiteMat);
  mid.position.y = 1.7;
  g.add(mid);

  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 10), whiteMat);
  dome.position.y = 2.65;
  g.add(dome);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.5, 10), goldMat);
  spire.position.y = 3.9;
  g.add(spire);
  return g;
}

function buildArmyTruck() {
  const g = new THREE.Group();
  const oliveMat = new THREE.MeshStandardMaterial({ color: 0x444f38, roughness: 0.78 });
  const canvasMat = new THREE.MeshStandardMaterial({ color: 0x5c634b, roughness: 0.9 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.7 });

  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 2.3), oliveMat);
  cab.position.set(0, 1.75, 2.1);
  cab.castShadow = true;
  g.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 0.08), glassMat);
  windshield.position.set(0, 2.25, 3.25);
  g.add(windshield);

  const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.35, 2.4, 4.9), canvasMat);
  cargo.position.set(0, 2.05, -1.6);
  cargo.castShadow = true;
  g.add(cargo);

  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.36, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wx of [-1.05, 1.05]) {
    for (const wz of [2.1, -1.2, -2.7]) {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, 0.52, wz);
      w.castShadow = true;
      g.add(w);
    }
  }

  // Headlights
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4 });
  for (const hx of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), hlMat);
    hl.position.set(hx, 1.35, 3.27);
    g.add(hl);
  }
  return g;
}

function buildExpeditionSUV() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xe7e5e4, roughness: 0.25, clearcoat: 0.8 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.9, 4.4), bodyMat);
  lower.position.y = 0.88;
  lower.castShadow = true;
  g.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.82, 2.8), bodyMat);
  upper.position.set(0, 1.65, -0.35);
  upper.castShadow = true;
  g.add(upper);

  const win = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.86), glassMat);
  win.position.set(0, 1.66, -0.35);
  g.add(win);

  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 1.9), darkMat);
  rack.position.set(0, 2.13, -0.35);
  g.add(rack);

  const wheelGeo = new THREE.CylinderGeometry(0.40, 0.40, 0.28, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wx of [-0.9, 0.9]) {
    for (const wz of [1.3, -1.35]) {
      const w = new THREE.Mesh(wheelGeo, darkMat);
      w.position.set(wx, 0.40, wz);
      g.add(w);
    }
  }
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
  for (const hx of [-0.65, 0.65]) {
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 10), hlMat);
    hl.position.set(hx, 0.95, 2.21);
    g.add(hl);
  }
  return g;
}

function buildYak() {
  const g = new THREE.Group();
  const furMat = new THREE.MeshStandardMaterial({ color: 0x1c1815, roughness: 0.98 });
  const hornMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 1.85), furMat);
  body.position.y = 0.95;
  body.castShadow = true;
  g.add(body);

  // Shaggy hump
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), furMat);
  hump.position.set(0, 1.32, 0.5);
  g.add(hump);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.62), furMat);
  head.position.set(0, 1.05, 1.15);
  g.add(head);

  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.48, 6), hornMat);
    horn.position.set(side * 0.34, 1.35, 1.2);
    horn.rotation.z = side * -0.9;
    g.add(horn);

    for (const lz of [0.6, -0.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.68, 6), furMat);
      leg.position.set(side * 0.30, 0.34, lz);
      g.add(leg);
    }
  }
  return g;
}

export function buildExpeditionWorld(scene) {
  const roadTextures = createRoadTextures();
  const rockTex = createRockTexture();

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Create PBR materials for every single road surface condition
  const roadMaterials = {};
  for (const key of Object.keys(roadTextures)) {
    if (key === 'bump') continue;
    const isWetLike = key === 'water' || key === 'ice' || key === 'slush';
    roadMaterials[key] = new THREE.MeshStandardMaterial({
      map: roadTextures[key],
      bumpMap: roadTextures.bump,
      bumpScale: key === 'cracked' || key === 'rockfall' ? 0.14 : key === 'gravel' ? 0.10 : 0.04,
      roughness: key === 'ice' ? 0.22 : key === 'water' ? 0.12 : key === 'slush' ? 0.35 : 0.82,
      metalness: key === 'ice' ? 0.35 : key === 'water' ? 0.45 : isWetLike ? 0.18 : 0.04,
    });
  }

  // Build segmented continuous road meshes grouped by material so draw calls stay super fast!
  const SEG_LEN = 10;
  const totalSegs = Math.floor(EXPEDITION_TOTAL_LEN / SEG_LEN);
  const buckets = {};
  for (const key of Object.keys(roadMaterials)) {
    buckets[key] = { positions: [], uvs: [], indices: [], vCount: 0 };
  }

  // Build valley terrain vertices on left (cliff side) & right (gorge/cliff alternating)
  const terPos = [];
  const terCol = [];
  const terUv = [];
  const terIdx = [];
  const TER_COLS = 9; // cross-section points from far left mountain to far right valley/peak
  const crossOffsets = [-115, -58, -28, -9.5, 0, 9.5, 32, 74, 155];

  const cCliff = new THREE.Color();
  const cRock = new THREE.Color();
  const cSnow = new THREE.Color('#dfe8f2');
  const cGrass = new THREE.Color('#4a5c3d');
  const cSand = new THREE.Color('#c2a375');
  const cTemp = new THREE.Color();

  const animatedFlags = [];
  const animatedWaterMeshes = [];
  const dhabaPositions = [];
  const trafficActors = [];

  for (let i = 0; i <= totalSegs; i++) {
    const s0 = i * SEG_LEN;
    const p = sampleRoad(s0);
    const { zone } = getZoneAt(s0);

    // Cross-section terrain vertices
    cCliff.set(zone.cliffColor);
    cRock.set(zone.rockColor);

    const cliffLeft = zone.id !== 'pangong_tso';
    for (let j = 0; j < TER_COLS; j++) {
      const off = crossOffsets[j];
      const wx = p.x + Math.cos(p.yaw) * off;
      let wy = p.y;

      const dist = Math.abs(off);
      const noise = Math.sin(s0 * 0.032 + j * 1.4) * 5.5 + Math.cos(s0 * 0.075 - j * 0.9) * 3.0;
      const noiseHigh = Math.sin(s0 * 0.017 + j * 2.1) * 14.0;

      if (off === 0) {
        wy -= 0.55;
      } else if (dist <= 10.5) {
        // Road shoulder cleanly below road edge so rock never pokes through asphalt
        wy -= 0.58;
      } else if ((cliffLeft && off < 0) || (!cliffLeft && off > 0)) {
        // Dramatic towering Himalayan rock wall rising straight from the road!
        const rise = Math.pow((dist - 9) / 28, 1.32) * 26 + noise + noiseHigh * (dist / 120);
        wy += Math.max(0.5, rise);
      } else {
        // Opposite side: Valley drop-off, More Plains desert plateau, or Pangong Tso shore!
        if (zone.hasLake) {
          if (dist < 48) wy -= 1.6 + Math.sin(s0 * 0.05) * 0.3;
          else if (dist < 110) wy -= 2.8;
          else wy += 42 + noiseHigh;
        } else if (zone.hasDunes) {
          wy += Math.sin(off * 0.06 + s0 * 0.02) * 3.5 + (dist > 68 ? (dist - 68) * 0.42 + noiseHigh * 0.6 : -0.6);
        } else {
          // Deep gorge plunging down to glacial river, then rising to towering opposite peaks
          if (dist < 62) {
            wy -= (dist - 9) * 0.55 + Math.abs(noise) * 0.35;
          } else {
            wy += (dist - 62) * 0.72 + Math.max(0, noiseHigh) + 18;
          }
        }
      }

      terPos.push(wx, wy, p.z);
      // True world-space arc-length UV tiling — ZERO barcode stretching on steep cliff walls!
      const arcU = (off < 0 ? -1 : 1) * (dist + Math.abs(wy - p.y) * 0.95) / 18;
      terUv.push(arcU, s0 / 22);

      // Realistic altitude-stratified vertex coloring
      const relH = wy - p.y;
      cTemp.copy(cRock).lerp(cCliff, Math.max(0, Math.min(1, (j % 2) * 0.5 + 0.25)));
      if (zone.grassMix > 0 && relH > -10 && relH < 12) {
        cTemp.lerp(cGrass, zone.grassMix * 0.65);
      }
      if (zone.hasDunes && relH < 10) {
        cTemp.lerp(cSand, 0.72);
      }
      const snowThreshold = 58 * zone.snowLine;
      if (relH > snowThreshold) {
        const sMix = Math.min(1, (relH - snowThreshold) / 26);
        cTemp.lerp(cSnow, sMix * 0.95);
      }
      // Subtle ambient occlusion near gorge bottom
      if (relH < -8) {
        cTemp.multiplyScalar(0.78);
      }
      terCol.push(cTemp.r, cTemp.g, cTemp.b);
    }

    if (i < totalSegs) {
      const base = i * TER_COLS;
      for (let j = 0; j < TER_COLS - 1; j++) {
        const a = base + j;
        const b = a + 1;
        const c = a + TER_COLS;
        const d = c + 1;
        terIdx.push(a, c, b, b, c, d);
      }

      // Build road quad segment into corresponding surface material bucket
      const s1 = s0 + SEG_LEN;
      const p1 = sampleRoad(s1);
      const surf = getSurfaceAt(s0 + SEG_LEN * 0.5);
      const bkt = buckets[surf] || buckets.tarmac;

      const hw0 = p.width * 0.5;
      const hw1 = p1.width * 0.5;
      const dx0 = Math.cos(p.yaw) * hw0;
      const dx1 = Math.cos(p1.yaw) * hw1;

      const vi = bkt.vCount;
      bkt.positions.push(
        p.x - dx0, p.y, p.z,
        p.x + dx0, p.y, p.z,
        p1.x - dx1, p1.y, p1.z,
        p1.x + dx1, p1.y, p1.z
      );
      const v0 = (s0 / 16);
      const v1 = (s1 / 16);
      bkt.uvs.push(0, v0, 1, v0, 0, v1, 1, v1);
      bkt.indices.push(vi, vi + 2, vi + 1, vi + 1, vi + 2, vi + 3);
      bkt.vCount += 4;
    }
  }

  // Create terrain mesh
  const terGeo = new THREE.BufferGeometry();
  terGeo.setAttribute('position', new THREE.Float32BufferAttribute(terPos, 3));
  terGeo.setAttribute('color', new THREE.Float32BufferAttribute(terCol, 3));
  terGeo.setAttribute('uv', new THREE.Float32BufferAttribute(terUv, 2));
  terGeo.setIndex(terIdx);
  terGeo.computeVertexNormals();
  const terMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: rockTex,
    roughness: 0.94,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const terMesh = new THREE.Mesh(terGeo, terMat);
  terMesh.receiveShadow = true;
  worldGroup.add(terMesh);

  // Create road surface meshes
  for (const key of Object.keys(buckets)) {
    const bkt = buckets[key];
    if (bkt.indices.length === 0) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bkt.positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(bkt.uvs, 2));
    geo.setIndex(bkt.indices);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, roadMaterials[key]);
    m.receiveShadow = true;
    worldGroup.add(m);
    if (key === 'water') animatedWaterMeshes.push(m);
  }

  // Dramatic Distant Snow-Capped Himalayan Range Ring (multi-ridged silhouettes)
  const peakGroup = new THREE.Group();
  const peakMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.04,
    flatShading: true,
  });
  for (let i = 0; i < 48; i++) {
    const s = (i / 48) * EXPEDITION_TOTAL_LEN;
    const p = sampleRoad(s);
    for (const side of [-1, 1]) {
      const dist = 250 + seededRand(i * 13 + side) * 190;
      const h = 155 + seededRand(i * 29 + side) * 165;
      const r = 145 + seededRand(i * 7 + side) * 110;
      const cone = new THREE.ConeGeometry(r, h, 14, 4);
      const posAttr = cone.attributes.position;
      const cols = [];
      for (let v = 0; v < posAttr.count; v++) {
        const vx = posAttr.getX(v);
        const vy = posAttr.getY(v);
        const vz = posAttr.getZ(v);
        const ang = Math.atan2(vz, vx);
        const ridge = Math.sin(ang * 4 + i) * 0.22 + Math.cos(ang * 7 - i * 0.5) * 0.14;
        const frac = (vy + h * 0.5) / h;
        const scaleR = 1 + ridge * (1 - frac * 0.65);
        const jitterY = Math.sin(ang * 5 + i) * 12 * (1 - Math.abs(frac - 0.55));
        posAttr.setXYZ(v, vx * scaleR, vy + jitterY, vz * scaleR);
        if (frac > 0.50) cols.push(0.90, 0.93, 0.98);
        else if (frac > 0.28) cols.push(0.45, 0.43, 0.42);
        else cols.push(0.32, 0.30, 0.28);
      }
      cone.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      cone.computeVertexNormals();
      const peak = new THREE.Mesh(cone, peakMat);
      peak.position.set(p.x + side * dist, p.y + h * 0.18 - 46, p.z + (seededRand(i) - 0.5) * 100);
      peakGroup.add(peak);
    }
  }
  worldGroup.add(peakGroup);

  // Iconic Shimmering Turquoise Pangong Tso Alpine Lake (Custom GLSL Rippling Water Shader!)
  let pangongWaterUniforms = null;
  {
    const pangongZone = ROUTE_ZONES.find((z) => z.id === 'pangong_tso');
    const midP = sampleRoad((pangongZone.start + pangongZone.end) * 0.5);
    pangongWaterUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.55, 0.45, -0.7).normalize() },
    };
    const lakeMat = new THREE.ShaderMaterial({
      uniforms: pangongWaterUniforms,
      vertexShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float wave = sin(pos.x * 0.18 + uTime * 1.6) * 0.18 + cos(pos.z * 0.14 - uTime * 1.2) * 0.16;
          pos.y += wave;
          vec4 wp = modelMatrix * vec4(pos, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        varying vec3 vWorldPos;
        varying vec2 vUv;
        void main() {
          vec2 p = vWorldPos.xz * 0.12;
          float r1 = sin(p.x * 2.4 + uTime * 2.1 + sin(p.y * 1.8));
          float r2 = cos(p.y * 2.8 - uTime * 1.7 + cos(p.x * 2.1));
          vec3 N = normalize(vec3(r1 * 0.12, 1.0, r2 * 0.12));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
          vec3 deepCol = vec3(0.01, 0.34, 0.56);
          vec3 shallowCol = vec3(0.04, 0.78, 0.88);
          vec3 skyCol = vec3(0.55, 0.78, 0.96);
          float shore = smoothstep(0.16, 0.0, abs(vUv.x - 0.92));
          vec3 col = mix(deepCol, shallowCol, 0.52 + 0.32 * sin(p.x * 0.6 + p.y * 0.4));
          col = mix(col, skyCol, fresnel * 0.38);
          vec3 H = normalize(uSunDir + V);
          float spec = pow(max(dot(N, H), 0.0), 110.0);
          col += vec3(1.0, 0.95, 0.82) * spec * 1.4;
          col = mix(col, vec3(0.92, 0.97, 1.0), shore * 0.58);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const lakeGeo = new THREE.PlaneGeometry(210, pangongZone.end - pangongZone.start + 360, 32, 48);
    lakeGeo.rotateX(-Math.PI / 2);
    const lake = new THREE.Mesh(lakeGeo, lakeMat);
    lake.position.set(midP.x - 108, midP.y - 1.55, midP.z);
    worldGroup.add(lake);
    animatedWaterMeshes.push(lake);
  }

  // Deep Gorge Glacial River ribbon beneath Sissu, Pagal Nala, Tanglang La, Leh Valley
  {
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x3b8ea5,
      roughness: 0.18,
      metalness: 0.5,
      emissive: 0x164e63,
      emissiveIntensity: 0.15,
    });
    for (const zone of ROUTE_ZONES) {
      if (!zone.riverBelow) continue;
      const midP = sampleRoad((zone.start + zone.end) * 0.5);
      const rGeo = new THREE.PlaneGeometry(24, zone.end - zone.start, 1, 8);
      rGeo.rotateX(-Math.PI / 2);
      const river = new THREE.Mesh(rGeo, riverMat);
      river.position.set(midP.x + 36, midP.y - 28, midP.z);
      worldGroup.add(river);
    }
  }

  // Populate Authentic Roadside Landmarks per Zone (Prayer Flags, BRO Signs, Milestones, Chortens, Dhabas, Guard Stones, Boulders)
  const guardGeo = new THREE.BoxGeometry(0.45, 0.72, 0.45);
  const guardWhite = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.85 });
  const guardYellow = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.75 });
  const boulderGeo = new THREE.DodecahedronGeometry(0.75, 1);
  const boulderMat = new THREE.MeshStandardMaterial({ color: 0x6b6052, roughness: 0.96, flatShading: true });

  const barrierMat = new THREE.MeshStandardMaterial({
    map: createBarrierTexture(),
    roughness: 0.62,
    metalness: 0.12,
  });
  const barrierGeo = new THREE.BoxGeometry(0.55, 1.02, 24.5);

  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.9 });
  const treeFoliageMat = new THREE.MeshStandardMaterial({ color: 0x2f6833, roughness: 0.85, flatShading: true });

  for (const zone of ROUTE_ZONES) {
    // Grand Overhead Gantry Arch welcoming rider to every pass!
    const gpArch = sampleRoad(zone.start + 58);
    const leftC = zone.id === 'pangong_tso' ? '#0e7490' : zone.id === 'khardung_la' ? '#1d4ed8' : '#047857';
    const rightC = zone.id === 'more_plains' ? '#d97706' : '#b91c1c';
    worldGroup.add(
      buildGantryArch(
        gpArch.x, gpArch.y, gpArch.z, gpArch.yaw, gpArch.width,
        zone.shortName.toUpperCase(),
        `${(zone.labelElev || zone.elevEnd).toLocaleString()}M • ${zone.surface.toUpperCase()}`,
        leftC, rightC
      )
    );

    // Zone Welcome BRO Signboard
    const sp = sampleRoad(zone.start + 30);
    const signTex = createBroSignTexture(zone.signTitle, zone.signSub, zone.signJoke);
    const signGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.6, roughness: 0.5 });
    for (const sx of [-2.0, 2.0]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.0, 8), postMat);
      post.position.set(sx, 2.0, -0.18);
      signGroup.add(post);
    }
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 2.8, 0.14),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
    );
    board.position.y = 3.55;
    board.castShadow = true;
    signGroup.add(board);
    const sideDir = zone.id === 'pangong_tso' ? 1 : 1;
    signGroup.position.set(sp.x + sideDir * (sp.width * 0.5 + 3.6), sp.y, sp.z);
    signGroup.rotation.y = sp.yaw - 0.18;
    worldGroup.add(signGroup);

    // Prayer flag arches across pass roads
    for (const off of zone.prayerFlags) {
      const fp = sampleRoad(zone.start + off);
      worldGroup.add(buildPrayerFlagArch(fp.x, fp.y, fp.z, fp.yaw, fp.width, animatedFlags));
    }

    // Maggi / Chai / Fuel Dhaba tent
    if (zone.dhabaAt) {
      const ds = zone.start + zone.dhabaAt;
      const dp = sampleRoad(ds);
      const side = zone.id === 'pangong_tso' ? 1 : -1;
      const tx = dp.x + side * (dp.width * 0.5 + 4.4);
      worldGroup.add(buildDhabaTent(tx, dp.y, dp.z, dp.yaw + (side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5)));
      dhabaPositions.push({ s: ds, x: tx, y: dp.y, z: dp.z, zone: zone.name });
    }

    // Buddhist Chorten / Stupa near pass start
    {
      const cp = sampleRoad(zone.start + 210);
      const ch = buildChorten();
      ch.position.set(cp.x + cp.width * 0.5 + 3.8, cp.y, cp.z);
      worldGroup.add(ch);
    }

    // Cobalt-blue striped highway safety barriers + guard stones + milestones + alpine trees
    for (let s = zone.start; s < zone.end; s += 26) {
      const gp = sampleRoad(s);
      if (zone.surface === 'tarmac' || zone.surface === 'hairpin') {
        for (const side of [-1, 1]) {
          const bw = new THREE.Mesh(barrierGeo, barrierMat);
          const off = side * (gp.width * 0.5 + 1.15);
          bw.position.set(gp.x + Math.cos(gp.yaw) * off, gp.y + 0.48, gp.z);
          bw.rotation.y = gp.yaw;
          bw.castShadow = true;
          bw.receiveShadow = true;
          worldGroup.add(bw);
        }
      } else if (!zone.hasDunes) {
        const gm = Math.floor(s / 26) % 2 === 0 ? guardWhite : guardYellow;
        const stone = new THREE.Mesh(guardGeo, gm);
        stone.position.set(gp.x + gp.width * 0.5 + 0.55, gp.y + 0.25, gp.z);
        stone.castShadow = true;
        worldGroup.add(stone);
      }

      // Lush Himalayan pine trees on lower green valley zones
      if (zone.grassMix >= 0.25 && s % 52 < 26) {
        for (const side of [-1, 1]) {
          const tr = new THREE.Group();
          const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.2, 6), treeTrunkMat);
          trunk.position.y = 1.1;
          tr.add(trunk);
          const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.8, 7), treeFoliageMat);
          c1.position.y = 3.6;
          c1.castShadow = true;
          tr.add(c1);
          const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.9, 7), treeFoliageMat);
          c2.position.y = 5.4;
          tr.add(c2);
          const dSide = gp.width * 0.5 + 5.5 + seededRand(s + side) * 14;
          tr.position.set(gp.x + side * dSide, gp.y + (side < 0 ? 1.8 : -0.6), gp.z);
          worldGroup.add(tr);
        }
      }

      if (Math.floor(s) % 260 < 26) {
        const kmLeft = Math.max(1, Math.round((EXPEDITION_TOTAL_LEN - s) / 100));
        const mTex = createMilestoneTexture(kmLeft, getElevationAt(s));
        const mStone = new THREE.Mesh(
          new THREE.BoxGeometry(0.65, 1.05, 0.24),
          new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.7 })
        );
        mStone.position.set(gp.x - gp.width * 0.5 - 1.15, gp.y + 0.45, gp.z);
        worldGroup.add(mStone);
      }

      // Landslide boulders on gravel / rockfall / slush shoulders
      const surf = getSurfaceAt(s);
      if (surf === 'rockfall' || surf === 'gravel' || surf === 'slush') {
        const b = new THREE.Mesh(boulderGeo, boulderMat);
        const side = seededRand(s) > 0.5 ? 1 : -1;
        const sc = 0.6 + seededRand(s * 3.1) * 1.15;
        b.scale.set(sc, sc * 0.8, sc);
        b.position.set(gp.x + side * (gp.width * 0.5 - 0.6 + seededRand(s * 2) * 1.8), gp.y + 0.25 * sc, gp.z);
        b.rotation.set(seededRand(s), seededRand(s * 2), 0);
        b.castShadow = true;
        worldGroup.add(b);
      }
    }
  }

  // Spawn Pack of 7 Living AI Expedition Riders riding dynamically ahead of the player!
  const rivalConfigs = [
    { bikeIdx: 5, paint: 2, offset: 22, lane: -3.2, baseSpeed: 18.5, liv: { primary: '#b91c1c', secondary: '#ffffff', accent: '#fde047', num: '07' } },
    { bikeIdx: 3, paint: 0, offset: 34, lane: 3.1, baseSpeed: 19.2, liv: { primary: '#ea580c', secondary: '#18181b', accent: '#fef08a', num: '12' } },
    { bikeIdx: 4, paint: 1, offset: 48, lane: -1.8, baseSpeed: 20.5, liv: { primary: '#047857', secondary: '#facc15', accent: '#ffffff', num: '24' } },
    { bikeIdx: 0, paint: 1, offset: 64, lane: 1.9, baseSpeed: 21.0, liv: { primary: '#1e3a8a', secondary: '#38bdf8', accent: '#ffffff', num: '33' } },
    { bikeIdx: 1, paint: 0, offset: 82, lane: -2.9, baseSpeed: 22.0, liv: { primary: '#18181b', secondary: '#ef4444', accent: '#f8fafc', num: '42' } },
    { bikeIdx: 2, paint: 0, offset: 96, lane: 2.6, baseSpeed: 22.8, liv: { primary: '#0f766e', secondary: '#fde68a', accent: '#ffffff', num: '65' } },
    { bikeIdx: 5, paint: 0, offset: 112, lane: 0.4, baseSpeed: 23.6, liv: { primary: '#7c2d12', secondary: '#f59e0b', accent: '#ffffff', num: '99' } },
  ];

  const rivals = rivalConfigs.map((cfg) => {
    const spec = BIKE_CLASSES[cfg.bikeIdx];
    const m = buildMotorcycle(spec, cfg.paint, cfg.liv);
    m.headlightSpot.intensity = 0; // keep GPU budget lean on AI bikes
    worldGroup.add(m.root);
    return {
      obj: m,
      s: cfg.offset,
      baseLane: cfg.lane,
      lane: cfg.lane,
      baseSpeed: cfg.baseSpeed,
      wheelRot: 0,
      phase: Math.random() * Math.PI * 2,
    };
  });

  // Spawn Authentic Living Himalayan Traffic & Wildlife (Army Convoy Trucks, White SUVs, Yaks)
  const vehicleSpawns = [
    { s: 320, lane: 2.3, speed: -10, kind: 'truck' },
    { s: 980, lane: 2.4, speed: -8, kind: 'suv' },
    { s: 1750, lane: -1.8, speed: 1.4, kind: 'yak' },
    { s: 2550, lane: 2.1, speed: -7, kind: 'truck' },
    { s: 3450, lane: 2.8, speed: -14, kind: 'suv' },
    { s: 4250, lane: -1.2, speed: 1.2, kind: 'yak' },
    { s: 5100, lane: 2.4, speed: -12, kind: 'truck' },
    { s: 5850, lane: 2.0, speed: -8, kind: 'suv' },
    { s: 6650, lane: 2.6, speed: -11, kind: 'suv' },
    { s: 6950, lane: -1.5, speed: 1.1, kind: 'yak' },
  ];

  for (const sp of vehicleSpawns) {
    const mesh = sp.kind === 'truck' ? buildArmyTruck() : sp.kind === 'suv' ? buildExpeditionSUV() : buildYak();
    worldGroup.add(mesh);
    trafficActors.push({
      mesh,
      s: sp.s,
      lane: sp.lane,
      speed: sp.speed,
      kind: sp.kind,
      halfWidth: sp.kind === 'truck' ? 1.2 : sp.kind === 'suv' ? 1.0 : 0.7,
    });
  }

  function updateWorld(time, dt, crosswind = 0, playerS = 0, isRiding = false) {
    // Flutter prayer flags dynamically in Himalayan wind!
    for (const flag of animatedFlags) {
      const gust = Math.sin(time * (4.5 + Math.abs(crosswind) * 0.4) + flag.userData.phase);
      flag.rotation.x = 0.25 + crosswind * 0.08 + gust * 0.28;
      flag.rotation.y = Math.cos(time * 2.7 + flag.userData.phase) * 0.14;
    }

    // Animate water crossing flow streaks & Pangong Tso GLSL ripples
    if (roadTextures.water) {
      roadTextures.water.offset.x = (time * 0.28) % 1;
    }
    if (pangongWaterUniforms) {
      pangongWaterUniforms.uTime.value = time;
    }

    // Advance convoy vehicles & crossing yaks along spline
    for (const actor of trafficActors) {
      actor.s = (actor.s + actor.speed * dt + EXPEDITION_TOTAL_LEN) % EXPEDITION_TOTAL_LEN;
      const p = sampleRoad(actor.s);
      const lat = actor.kind === 'yak'
        ? Math.sin(time * 0.28 + actor.s * 0.1) * (p.width * 0.34)
        : actor.lane;
      actor.mesh.position.set(p.x + Math.cos(p.yaw) * lat, p.y, p.z);
      actor.mesh.rotation.y = actor.speed < 0 ? p.yaw : p.yaw + Math.PI;
    }

    // Update live pack of 7 AI riders & compute player rank (POS. X/8)
    let ahead = 0;
    for (const r of rivals) {
      if (isRiding) {
        r.s = (r.s + r.baseSpeed * dt) % EXPEDITION_TOTAL_LEN;
        r.wheelRot -= (r.baseSpeed / 0.34) * dt;
        r.obj.frontWheel.rotation.x = r.wheelRot;
        r.obj.rearWheel.rotation.x = r.wheelRot;
      }
      const p = sampleRoad(r.s);
      const weave = Math.sin(time * 0.9 + r.phase) * 0.95;
      r.lane = Math.max(-p.width * 0.38, Math.min(p.width * 0.38, r.baseLane + weave));
      r.obj.root.position.set(p.x + Math.cos(p.yaw) * r.lane, p.y, p.z);
      r.obj.root.rotation.y = p.yaw;
      r.obj.body.rotation.z = -Math.cos(time * 0.9 + r.phase) * 0.22 - Math.sin(p.yaw) * 0.12;
      r.obj.scarf.rotation.x = Math.PI * 0.44 + Math.sin(time * 10 + r.phase) * 0.2;

      const rel = ((r.s - playerS) + EXPEDITION_TOTAL_LEN) % EXPEDITION_TOTAL_LEN;
      if (rel > 0 && rel < EXPEDITION_TOTAL_LEN * 0.5) ahead++;
    }
    return { position: ahead + 1, totalRiders: rivals.length + 1 };
  }

  function resetRivalsAround(startS) {
    const gridOffsets = [9, 13, 17, 22, 27, 33, 39];
    rivalConfigs.forEach((cfg, i) => {
      rivals[i].s = (startS + gridOffsets[i]) % EXPEDITION_TOTAL_LEN;
    });
  }

  function applyRealAssets(assets) {
    if (!assets) return;
    const t = assets.textures || {};
    const applySet = (mat, set, scale = 1.0, normalScale = 0.85, roughness = 1.0) => {
      if (!mat || !set || !set.diff) return;
      mat.map = set.diff;
      if (set.nor) {
        mat.normalMap = set.nor;
        mat.normalScale = new THREE.Vector2(normalScale, normalScale);
        mat.bumpMap = null;
      }
      if (set.rough) {
        mat.roughnessMap = set.rough;
        mat.roughness = roughness;
      }
      if (scale !== 1.0) {
        set.diff.repeat.set(scale, scale);
        if (set.nor) set.nor.repeat.set(scale, scale);
        if (set.rough) set.rough.repeat.set(scale, scale);
      }
      mat.needsUpdate = true;
    };

    // Apply real 1K PBR normal & roughness maps onto EVERY road condition
    // (keeps crisp painted BRO road lines, kerbs & tire tracks while adding real photographic depth!)
    const addPbrRelief = (mat, set, norScale = 0.7, rough = 0.85) => {
      if (!mat || !set) return;
      if (set.nor) {
        mat.normalMap = set.nor;
        mat.normalScale = new THREE.Vector2(norScale, norScale);
        mat.bumpMap = null;
      }
      if (set.rough) {
        mat.roughnessMap = set.rough;
        mat.roughness = rough;
      }
      mat.needsUpdate = true;
    };

    addPbrRelief(roadMaterials.tarmac, t.tarmac, 0.55, 0.72);
    addPbrRelief(roadMaterials.cracked, t.cracked, 0.95, 0.86);
    addPbrRelief(roadMaterials.hairpin, t.tarmac, 0.65, 0.78);
    applySet(roadMaterials.gravel, t.gravel, 1.0, 1.1, 0.96);
    applySet(roadMaterials.slush, t.slush, 1.0, 1.1, 0.58);
    applySet(roadMaterials.ice, t.ice, 1.0, 0.9, 0.34);
    applySet(roadMaterials.sand, t.sand, 1.0, 0.9, 0.95);
    applySet(roadMaterials.rockfall, t.gravel, 1.0, 1.25, 0.95);
    if (t.waterbed && t.waterbed.diff) {
      roadMaterials.water.normalMap = t.waterbed.nor || null;
      roadMaterials.water.roughness = 0.14;
      roadMaterials.water.metalness = 0.55;
      roadMaterials.water.needsUpdate = true;
    }
    if (t.cliff && t.cliff.diff) {
      terMat.map = t.cliff.diff;
      terMat.normalMap = t.cliff.nor || null;
      terMat.normalScale = new THREE.Vector2(1.2, 1.2);
      terMat.roughnessMap = t.cliff.rough || null;
      terMat.roughness = 0.96;
      terMat.needsUpdate = true;
    }

    // Scatter real photogrammetric CC0 boulders along landslide & high-pass shoulders!
    const scans = [assets.models?.boulder1, assets.models?.boulder2].filter(Boolean);
    if (scans.length > 0) {
      for (const zone of ROUTE_ZONES) {
        if (zone.surface === 'tarmac' && zone.id === 'atal_approach') continue;
        for (let s = zone.start + 45; s < zone.end - 30; s += 85) {
          const gp = sampleRoad(s);
          const side = seededRand(s * 1.7) > 0.5 ? 1 : -1;
          const proto = scans[Math.floor(seededRand(s * 3.1) * scans.length)];
          const clone = proto.clone();
          const sc = 0.9 + seededRand(s * 2.3) * 1.9;
          clone.scale.setScalar(sc);
          clone.position.set(
            gp.x + side * (gp.width * 0.5 + 2.2 + seededRand(s) * 4.5),
            gp.y - 0.15,
            gp.z
          );
          clone.rotation.y = seededRand(s * 5) * Math.PI * 2;
          worldGroup.add(clone);
        }
      }
    }
  }

  return {
    worldGroup,
    roadMaterials,
    roadTextures,
    dhabaPositions,
    trafficActors,
    rivals,
    updateWorld,
    resetRivalsAround,
    applyRealAssets,
    setWetness(wetness) {
      roadMaterials.tarmac.roughness = 0.72 - wetness * 0.46;
      roadMaterials.tarmac.metalness = 0.08 + wetness * 0.34;
      roadMaterials.hairpin.roughness = 0.78 - wetness * 0.50;
      roadMaterials.cracked.roughness = 0.85 - wetness * 0.50;
      roadMaterials.gravel.roughness = 0.90 - wetness * 0.36;
    },
  };
}
