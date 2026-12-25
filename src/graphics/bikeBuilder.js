import * as THREE from 'three';
import {
  createTireTexture,
  createSoftGlowTexture,
  createRiderSuitTexture,
  createHelmetLiveryTexture,
  createContactShadowTexture,
} from './textures.js';

const tireStreetTex = createTireTexture(false);
const tireKnobbyTex = createTireTexture(true);
const headlightGlowTex = createSoftGlowTexture('255,244,210');
const tailGlowTex = createSoftGlowTexture('255,40,30');
const contactShadowTex = createContactShadowTexture();

function createWheel(radius, width, isKnobby, isSpoked, isFront = false) {
  const group = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({
    map: isKnobby ? tireKnobbyTex : tireStreetTex,
    roughness: isKnobby ? 0.92 : 0.84,
    metalness: 0.05,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: isSpoked ? 0xcad0d6 : 0x22262b,
    metalness: 0.86,
    roughness: isSpoked ? 0.22 : 0.34,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe0e5,
    metalness: 0.92,
    roughness: 0.16,
  });

  // Outer rubber torus
  const tubeR = width * 0.56;
  const torusR = radius - tubeR * 0.72;
  const tireGeo = new THREE.TorusGeometry(torusR, tubeR, 14, 34);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.rotation.y = Math.PI / 2;
  tire.castShadow = true;
  tire.receiveShadow = true;
  group.add(tire);

  // Inner metallic rim band
  const rimGeo = new THREE.TorusGeometry(torusR - tubeR * 0.65, width * 0.24, 10, 28);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.y = Math.PI / 2;
  group.add(rim);

  // Hub
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, width * 1.12, 14);
  hubGeo.rotateZ(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, rimMat);
  group.add(hub);

  // Spokes or alloy blades
  if (isSpoked) {
    const spokeGeo = new THREE.CylinderGeometry(0.0045, 0.0045, torusR * 1.75, 5);
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Mesh(spokeGeo, chromeMat);
      s.rotation.x = (i / 10) * Math.PI;
      group.add(s);
    }
  } else {
    const bladeGeo = new THREE.BoxGeometry(0.025, torusR * 1.75, 0.036);
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(bladeGeo, rimMat);
      b.rotation.x = (i / 5) * Math.PI;
      group.add(b);
    }
  }

  // Brake disc rotor
  const discR = isFront ? radius * 0.48 : radius * 0.38;
  const discGeo = new THREE.RingGeometry(discR * 0.45, discR, 24);
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xaab2ba,
    metalness: 0.9,
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.y = Math.PI / 2;
  disc.position.x = width * 0.56;
  group.add(disc);

  // Dual front disc on sport/cruiser look when front & alloy
  if (isFront && !isSpoked) {
    const disc2 = disc.clone();
    disc2.position.x = -width * 0.56;
    group.add(disc2);
  }

  return group;
}

export function buildMotorcycle(spec, paintIndex = 0, liveryOverride = null) {
  const f = spec.frame;
  const paint = spec.paints[paintIndex % spec.paints.length];

  const root = new THREE.Group();
  const body = new THREE.Group(); // leans & bounces on suspension
  root.add(body);

  // Crisp grounded contact shadow decal beneath tires for photorealistic road grounding
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.18, f.wheelbase + 1.05),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paint.hex),
    roughness: paint.finish === 'matte' ? 0.48 : 0.16,
    metalness: paint.finish === 'matte' ? 0.28 : 0.42,
    clearcoat: paint.finish === 'matte' ? 0.12 : 0.92,
    clearcoatRoughness: paint.finish === 'matte' ? 0.5 : 0.08,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(paint.accent),
    roughness: 0.3,
    metalness: 0.6,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e7ed,
    metalness: 0.94,
    roughness: 0.12,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1d2024,
    metalness: 0.65,
    roughness: 0.45,
  });

  const engineMat = new THREE.MeshStandardMaterial({
    color: spec.id === 'bobber' || spec.id === 'scrambler' ? 0x1b1e21 : 0x5c6268,
    metalness: 0.82,
    roughness: 0.32,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: spec.id === 'bobber' ? 0x4b2f1d : spec.id === 'roadster' ? 0x3b2619 : 0x1c1b1a,
    roughness: 0.82,
    metalness: 0.05,
  });

  const halfWB = f.wheelbase * 0.5;
  const frontY = f.frontRadius;
  const rearY = f.rearRadius;

  // Rear wheel & swingarm
  const rearWheel = createWheel(f.rearRadius, f.rearWidth, f.knobby, f.spokes, false);
  rearWheel.position.set(0, rearY, halfWB);
  body.add(rearWheel);

  const swingarmGeo = new THREE.BoxGeometry(0.036, 0.055, halfWB * 0.95);
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(swingarmGeo, darkMetalMat);
    arm.position.set(side * (f.rearWidth * 0.65 + 0.045), rearY + 0.04, halfWB * 0.52);
    arm.rotation.x = -0.10;
    arm.castShadow = true;
    body.add(arm);
  }

  // Twin rear shocks for classic/cruiser/scrambler/roadster
  if (f.twinShock) {
    const shockGeo = new THREE.CylinderGeometry(0.028, 0.024, 0.36, 10);
    for (const side of [-1, 1]) {
      const sh = new THREE.Mesh(shockGeo, chromeMat);
      sh.position.set(side * (f.rearWidth * 0.65 + 0.065), rearY + 0.24, halfWB * 0.78);
      sh.rotation.x = 0.24;
      body.add(sh);
    }
  }

  // Front fork pivot group (steers cleanly!)
  const steerPivot = new THREE.Group();
  steerPivot.position.set(0, frontY + 0.48, -halfWB + 0.20);
  body.add(steerPivot);

  const rakeAngle = spec.id === 'cruiser' ? 0.48 : spec.id === 'bobber' ? 0.44 : spec.id === 'adventure' ? 0.40 : 0.36;
  const forkAssembly = new THREE.Group();
  forkAssembly.rotation.x = rakeAngle;
  steerPivot.add(forkAssembly);

  const forkLen = 0.58 + (spec.id === 'adventure' ? 0.14 : 0);
  const forkTubeGeo = new THREE.CylinderGeometry(0.022, 0.020, forkLen, 10);
  const forkLowerGeo = new THREE.CylinderGeometry(0.030, 0.028, forkLen * 0.46, 10);
  const forkSpread = f.frontWidth * 0.6 + 0.075;

  for (const side of [-1, 1]) {
    const tube = new THREE.Mesh(forkTubeGeo, chromeMat);
    tube.position.set(side * forkSpread, -forkLen * 0.36, 0);
    tube.castShadow = true;
    forkAssembly.add(tube);

    const lower = new THREE.Mesh(forkLowerGeo, darkMetalMat);
    lower.position.set(side * forkSpread, -forkLen * 0.62, 0);
    lower.castShadow = true;
    forkAssembly.add(lower);

    if (f.forkGaiters) {
      const gaiterGeo = new THREE.CylinderGeometry(0.033, 0.033, 0.18, 10);
      const gaiter = new THREE.Mesh(gaiterGeo, darkMetalMat);
      gaiter.position.set(side * forkSpread, -forkLen * 0.32, 0);
      forkAssembly.add(gaiter);
    }
  }

  // Front Wheel mounted at bottom of fork
  const frontWheel = createWheel(f.frontRadius, f.frontWidth, f.knobby, f.spokes, true);
  frontWheel.position.set(0, -forkLen * 0.78, 0.02);
  frontWheel.rotation.x = -rakeAngle;
  forkAssembly.add(frontWheel);

  // Triple clamp
  const clampGeo = new THREE.BoxGeometry(forkSpread * 2.4, 0.036, 0.09);
  const topClamp = new THREE.Mesh(clampGeo, darkMetalMat);
  topClamp.position.set(0, 0.0, 0);
  forkAssembly.add(topClamp);

  // Front fender
  if (f.fenderStyle === 'high_beak' || f.fenderStyle === 'high_minimal') {
    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.42), paintMat);
    beak.position.set(0, -0.18, -0.16);
    beak.rotation.x = -rakeAngle + 0.18;
    beak.castShadow = true;
    forkAssembly.add(beak);
  } else {
    const fArc = f.fenderStyle === 'chopped' ? Math.PI * 0.42 : Math.PI * 0.65;
    const fGeo = new THREE.CylinderGeometry(f.frontRadius + 0.03, f.frontRadius + 0.03, f.frontWidth + 0.05, 16, 1, true, -fArc * 0.5, fArc);
    fGeo.rotateZ(Math.PI / 2);
    const fender = new THREE.Mesh(fGeo, paintMat);
    fender.position.set(0, -forkLen * 0.78, 0.02);
    fender.rotation.x = -rakeAngle;
    fender.material.side = THREE.DoubleSide;
    forkAssembly.add(fender);
  }

  // Handlebars tailored to bike class
  const barGroup = new THREE.Group();
  barGroup.position.set(0, 0.06, 0.02);
  barGroup.rotation.x = -rakeAngle;
  forkAssembly.add(barGroup);

  const barWidth = f.barStyle === 'swept' ? 0.86 : f.barStyle === 'wide_adv' ? 0.84 : f.barStyle === 'clipon' ? 0.58 : f.barStyle === 'drag' ? 0.72 : 0.74;
  const barRise = f.barStyle === 'swept' ? 0.14 : f.barStyle === 'wide_adv' ? 0.11 : f.barStyle === 'clipon' ? -0.04 : 0.06;

  const barTube = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, barWidth, 10), f.barStyle === 'swept' ? chromeMat : darkMetalMat);
  barTube.rotation.z = Math.PI / 2;
  barTube.position.set(0, barRise, 0.04);
  barGroup.add(barTube);

  // Riser posts
  for (const side of [-1, 1]) {
    const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, Math.abs(barRise) + 0.05, 8), darkMetalMat);
    riser.position.set(side * 0.08, barRise * 0.5, 0.02);
    barGroup.add(riser);

    // Grips
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.13, 10), leatherMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(side * (barWidth * 0.5 - 0.04), barRise, 0.055);
    barGroup.add(grip);

    // Mirrors
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), darkMetalMat);
    stalk.position.set(side * (barWidth * 0.42), barRise + 0.08, 0.03);
    stalk.rotation.z = side * -0.25;
    barGroup.add(stalk);

    const mirrorHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.042, 0.016, 12), chromeMat);
    mirrorHousing.rotation.x = Math.PI / 2;
    mirrorHousing.position.set(side * (barWidth * 0.46), barRise + 0.14, 0.025);
    barGroup.add(mirrorHousing);
  }

  // Instrument dial on handlebar (visible in Cockpit / Helmet camera!)
  const gaugeGeo = new THREE.CylinderGeometry(0.058, 0.052, 0.036, 18);
  const gaugeMat = new THREE.MeshStandardMaterial({ color: 0x111518, metalness: 0.7, roughness: 0.3 });
  const gauge = new THREE.Mesh(gaugeGeo, gaugeMat);
  gauge.position.set(0, barRise + 0.02, -0.06);
  gauge.rotation.x = 0.55;
  barGroup.add(gauge);

  const gaugeFaceMat = new THREE.MeshStandardMaterial({
    color: 0x0b171b,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const gaugeFace = new THREE.Mesh(new THREE.CircleGeometry(0.046, 18), gaugeFaceMat);
  gaugeFace.position.set(0, barRise + 0.036, -0.05);
  gaugeFace.rotation.x = -Math.PI / 2 + 0.55;
  barGroup.add(gaugeFace);

  // Headlight assembly
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e1,
    emissive: 0xffe4a8,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const headZ = -0.14;
  const headY = -0.04;
  if (f.headlight === 'led_rally' || f.headlight === 'led_projector') {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.15, 0.12), darkMetalMat);
    housing.position.set(0, headY, headZ);
    barGroup.add(housing);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.02), headMat);
    lens.position.set(0, headY, headZ - 0.06);
    barGroup.add(lens);
  } else {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.08, 0.11, 16),
      f.headlight === 'round_chrome' ? chromeMat : darkMetalMat
    );
    housing.rotation.x = Math.PI / 2;
    housing.position.set(0, headY, headZ);
    barGroup.add(housing);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), headMat);
    lens.rotation.y = Math.PI;
    lens.position.set(0, headY, headZ - 0.058);
    barGroup.add(lens);
  }

  // Headlight volumetric sprite glow
  const headGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: headlightGlowTex,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  headGlow.position.set(0, headY, headZ - 0.10);
  headGlow.scale.set(0.85, 0.85, 1);
  barGroup.add(headGlow);

  // Windshield (Cruiser / Adventure / Sport)
  if (f.windshield) {
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: spec.id === 'adventure' ? 0.34 : 0.28,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      side: THREE.DoubleSide,
    });
    const wHeight = spec.id === 'adventure' ? 0.42 : spec.id === 'cruiser' ? 0.46 : 0.28;
    const wWidth = spec.id === 'cruiser' ? 0.42 : spec.id === 'adventure' ? 0.30 : 0.28;
    const shield = new THREE.Mesh(new THREE.BoxGeometry(wWidth, wHeight, 0.015), glassMat);
    shield.position.set(0, headY + 0.16 + wHeight * 0.4, headZ + 0.02);
    shield.rotation.x = spec.id === 'sport_tourer' ? -0.62 : -0.30;
    barGroup.add(shield);
  }

  // Sport fairing cowl
  if (f.fairing) {
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.26, 14, 1, false, 0, Math.PI), paintMat);
    cowl.rotation.z = Math.PI / 2;
    cowl.rotation.y = Math.PI / 2;
    cowl.position.set(0, headY + 0.02, headZ + 0.06);
    barGroup.add(cowl);
  }

  // Main Engine Block & Cylinder Cooling Fins
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.46), engineMat);
  engineBlock.position.set(0, 0.44, 0.04);
  engineBlock.castShadow = true;
  body.add(engineBlock);

  const finCount = spec.audio.cylinders === 2 ? 2 : 1;
  for (let c = 0; c < finCount; c++) {
    const offsetX = finCount === 2 ? (c === 0 ? -0.09 : 0.09) : 0;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.24, 12), engineMat);
    cyl.position.set(offsetX, 0.64, -0.02);
    cyl.rotation.x = -0.20;
    cyl.castShadow = true;
    body.add(cyl);

    // Chrome fins accent
    for (let k = 0; k < 4; k++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.19), chromeMat);
      fin.position.set(offsetX, 0.56 + k * 0.042, -0.02);
      body.add(fin);
    }
  }

  // Chassis backbone & downtube
  const frameTubeMat = darkMetalMat;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, halfWB * 1.45), frameTubeMat);
  spine.position.set(0, 0.72, 0.06);
  spine.rotation.x = 0.08;
  body.add(spine);

  // Sculpted Fuel Tank per bike class
  const tankW = f.tankStyle === 'cruiser' ? 0.36 : f.tankStyle === 'rally' ? 0.34 : f.tankStyle === 'peanut' ? 0.24 : 0.30;
  const tankH = f.tankStyle === 'rally' ? 0.26 : f.tankStyle === 'peanut' ? 0.18 : 0.22;
  const tankL = f.tankStyle === 'cafe' ? 0.58 : f.tankStyle === 'peanut' ? 0.44 : 0.52;
  const tankGeo = new THREE.SphereGeometry(0.5, 18, 14);
  tankGeo.scale(tankW, tankH, tankL);
  const tank = new THREE.Mesh(tankGeo, paintMat);
  tank.position.set(0, f.seatHeight + 0.10, -0.14);
  tank.rotation.x = f.tankStyle === 'peanut' ? 0.16 : 0.04;
  tank.castShadow = true;
  tank.receiveShadow = true;
  body.add(tank);

  // Accent pinstripe / badge on tank
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(tankW + 0.012, 0.045, tankL * 0.58), accentMat);
  stripe.position.set(0, f.seatHeight + 0.12, -0.14);
  body.add(stripe);

  // Seat
  const seatL = spec.id === 'bobber' ? 0.36 : 0.56;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, seatL), leatherMat);
  seat.position.set(0, f.seatHeight - 0.02, 0.28 + (spec.id === 'bobber' ? -0.04 : 0.06));
  seat.castShadow = true;
  body.add(seat);

  // Sculpted Rear Tire Hugger & Beveled Aero Tail Cowl
  const rfGeo = new THREE.CylinderGeometry(
    f.rearRadius + 0.036,
    f.rearRadius + 0.036,
    f.rearWidth + 0.04,
    18,
    1,
    true,
    0.22,
    f.fenderStyle === 'chopped' ? 0.85 : 1.35
  );
  rfGeo.rotateZ(Math.PI / 2);
  const rearFender = new THREE.Mesh(rfGeo, darkMetalMat);
  rearFender.position.set(0, rearY, halfWB);
  rearFender.material.side = THREE.DoubleSide;
  body.add(rearFender);

  // Beveled aerodynamic tail cowl (replaces flat blocky rear slab!)
  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-0.145, 0);
  cowlShape.lineTo(0.145, 0);
  cowlShape.lineTo(0.085, 0.34);
  cowlShape.quadraticCurveTo(0, 0.42, -0.085, 0.34);
  cowlShape.closePath();
  const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.032,
    bevelSize: 0.025,
    bevelSegments: 3,
  });
  cowlGeo.rotateX(Math.PI / 2 + 0.24);
  const tailCowl = new THREE.Mesh(cowlGeo, paintMat);
  tailCowl.position.set(0, f.seatHeight + 0.14, halfWB - 0.16);
  tailCowl.castShadow = true;
  body.add(tailCowl);

  // Sleek Recessed LED Tail / Brake Strip
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2211,
    emissive: 0xcc1100,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.026, 0.025), tailMat);
  tailLight.position.set(0, f.seatHeight + 0.04, halfWB + 0.20);
  body.add(tailLight);

  const tailGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tailGlowTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  tailGlow.position.set(0, f.seatHeight + 0.04, halfWB + 0.24);
  tailGlow.scale.set(0.48, 0.36, 1);
  body.add(tailGlow);

  // Exhaust Pipe(s) with sleek titanium end caps & hollow dark bores
  const exhaustMat = f.exhaustStyle === 'slash_dual' || f.exhaustStyle === 'high_rally' ? darkMetalMat : chromeMat;
  const dual = f.exhaustStyle.includes('dual');
  const pipeSides = dual ? [-1, 1] : [1];
  const isHigh = f.exhaustStyle.startsWith('high_');
  const boreMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
  const tipRingMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.25 });

  const exhaustTips = [];
  for (const side of pipeSides) {
    const px = side * (f.rearWidth * 0.72 + 0.085);
    const py = isHigh ? 0.58 : 0.34;
    const pipeL = f.exhaustStyle === 'slash_dual' ? 0.72 : 0.92;
    const pitch = Math.PI / 2 - (isHigh ? 0.26 : f.exhaustStyle === 'upswept_dual' ? 0.24 : 0.05);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, pipeL, 14), exhaustMat);
    pipe.rotation.x = pitch;
    pipe.position.set(px, py, 0.42);
    pipe.castShadow = true;
    body.add(pipe);

    // Metallic titanium end cap & hollow bore
    const cap = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 8, 16), tipRingMat);
    cap.position.set(px, py + Math.cos(pitch) * (pipeL * 0.5), 0.42 + Math.sin(pitch) * (pipeL * 0.5));
    body.add(cap);
    const bore = new THREE.Mesh(new THREE.CircleGeometry(0.032, 14), boreMat);
    bore.position.set(px, cap.position.y, cap.position.z + 0.006);
    body.add(bore);

    // Header bend from cylinder to muffler
    const header = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.52, 8), chromeMat);
    header.rotation.x = 0.72;
    header.position.set(px * 0.82, 0.45, -0.14);
    body.add(header);

    exhaustTips.push(new THREE.Vector3(px, cap.position.y, cap.position.z + 0.05));
  }

  // Crash Bars
  if (f.crashBars) {
    const barGeo = new THREE.TorusGeometry(0.18, 0.016, 8, 16, Math.PI * 1.1);
    for (const side of [-1, 1]) {
      const cb = new THREE.Mesh(barGeo, spec.id === 'adventure' ? darkMetalMat : chromeMat);
      cb.position.set(side * 0.19, 0.46, -0.24);
      cb.rotation.y = side * 0.55;
      body.add(cb);
    }
  }

  // Expedition Panniers / Saddlebags (Aluminum boxes on ADV, leather on Cruiser/Roadster)
  if (f.panniers) {
    const isAlu = spec.id === 'adventure';
    const panMat = isAlu
      ? new THREE.MeshStandardMaterial({ color: 0xbac2c9, metalness: 0.78, roughness: 0.34 })
      : leatherMat;
    const panGeo = isAlu ? new THREE.BoxGeometry(0.19, 0.28, 0.40) : new THREE.BoxGeometry(0.15, 0.24, 0.34);
    for (const side of [-1, 1]) {
      const pan = new THREE.Mesh(panGeo, panMat);
      pan.position.set(side * (f.rearWidth * 0.75 + 0.19), rearY + 0.36, halfWB - 0.08);
      pan.castShadow = true;
      body.add(pan);
      if (isAlu) {
        const ref = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.03, 0.08), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
        ref.position.set(side * (f.rearWidth * 0.75 + 0.19), rearY + 0.36, halfWB + 0.10);
        body.add(ref);
      }
    }
  }

  // Compact angled license plate tucked under tail cowl
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.01), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }));
  plate.position.set(0, f.seatHeight - 0.06, halfWB + 0.16);
  plate.rotation.x = -0.52;
  body.add(plate);

  // Articulated High-Detail Expedition Rider with Livery Suit & Helmet
  const rider = new THREE.Group();
  rider.position.set(0, f.seatHeight + 0.05, 0.22);
  body.add(rider);

  const defaultLivery = spec.id === 'adventure'
    ? { primary: '#1d4ed8', secondary: '#d9f900', accent: '#ffffff', num: '01' }
    : spec.id === 'sport_tourer'
      ? { primary: '#0f172a', secondary: '#ef4444', accent: '#ffffff', num: '65' }
      : spec.id === 'cruiser'
        ? { primary: '#1e3a5f', secondary: '#f59e0b', accent: '#ffffff', num: '27' }
        : spec.id === 'bobber'
          ? { primary: '#27272a', secondary: '#f97316', accent: '#ffffff', num: '42' }
          : { primary: '#0f4c5c', secondary: '#eab308', accent: '#ffffff', num: '19' };

  const liv = liveryOverride || defaultLivery;
  const suitTex = createRiderSuitTexture(liv.primary, liv.secondary, liv.accent, liv.num);
  const helmTex = createHelmetLiveryTexture(liv.primary, liv.secondary);

  const jacketMat = new THREE.MeshStandardMaterial({
    map: suitTex,
    roughness: 0.42,
    metalness: 0.14,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(liv.secondary),
    roughness: 0.48,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x15181c,
    roughness: 0.62,
    metalness: 0.15,
  });
  const kneePadMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(liv.secondary),
    roughness: 0.35,
    metalness: 0.25,
  });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    map: helmTex,
    roughness: 0.12,
    metalness: 0.28,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1120,
    metalness: 0.92,
    roughness: 0.04,
    clearcoat: 1.0,
  });

  // Torso group leans forward realistically per bike class
  const torsoPivot = new THREE.Group();
  torsoPivot.rotation.x = -f.riderLean - 0.18;
  rider.add(torsoPivot);

  // Sculpted armored torso with seamless suit texture aligned straight back toward camera
  const torsoGeo = new THREE.CylinderGeometry(0.185, 0.155, 0.48, 20, 4);
  torsoGeo.scale(1.12, 1.0, 0.68);
  const torso = new THREE.Mesh(torsoGeo, jacketMat);
  torso.position.set(0, 0.29, 0);
  torso.castShadow = true;
  torsoPivot.add(torso);

  // Smooth rounded shoulder cap bridging neck to arms
  const neckCap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), jacketMat);
  neckCap.scale.set(1.06, 0.44, 0.64);
  neckCap.position.set(0, 0.51, 0);
  torsoPivot.add(neckCap);

  // Aerodynamic racing speed hump (sleek profile above lower back)
  if (spec.id === 'sport_tourer' || spec.id === 'scrambler' || spec.id === 'bobber' || liveryOverride) {
    const humpGeo = new THREE.SphereGeometry(0.088, 14, 10);
    humpGeo.scale(0.88, 1.15, 0.62);
    const hump = new THREE.Mesh(humpGeo, sleeveMat);
    hump.position.set(0, 0.48, 0.12);
    torsoPivot.add(hump);
  } else {
    const packMat = new THREE.MeshStandardMaterial({ color: 0x22272e, roughness: 0.8 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.09), packMat);
    pack.position.set(0, 0.28, 0.145);
    pack.castShadow = true;
    torsoPivot.add(pack);

    const tentRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72 }));
    tentRoll.rotation.z = Math.PI / 2;
    tentRoll.position.set(0, 0.44, 0.145);
    torsoPivot.add(tentRoll);
  }

  // Fluttering Ladakh prayer scarf!
  const scarfMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(liv.secondary), roughness: 0.85, side: THREE.DoubleSide });
  const scarf = new THREE.Mesh(new THREE.PlaneGeometry(0.065, 0.34, 1, 5), scarfMat);
  scarf.position.set(0.06, 0.52, 0.13);
  scarf.rotation.x = Math.PI * 0.42;
  torsoPivot.add(scarf);

  // Sculpted full-face aero helmet with rear wing spoiler & dark iridium visor
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.132, 20, 16), helmetMat);
  head.scale.set(0.95, 1.02, 1.16);
  head.position.set(0, 0.65, -0.02);
  head.castShadow = true;
  torsoPivot.add(head);

  const helmSpoiler = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.08), sleeveMat);
  helmSpoiler.position.set(0, 0.69, 0.125);
  helmSpoiler.rotation.x = 0.28;
  torsoPivot.add(helmSpoiler);

  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.129, 14, 10, -0.8, 1.6, 1.0, 0.72), visorMat);
  visor.position.set(0, 0.64, -0.045);
  visor.rotation.y = Math.PI;
  torsoPivot.add(visor);

  // Arms with bright high-vis racing cuffs reaching toward handlebars
  for (const side of [-1, 1]) {
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.046, 0.42, 10), sleeveMat);
    upperArm.position.set(side * 0.22, 0.40, -0.18);
    upperArm.rotation.x = Math.PI * 0.36;
    upperArm.rotation.z = side * -0.24;
    upperArm.castShadow = true;
    torsoPivot.add(upperArm);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), jacketMat);
    shoulder.position.set(side * 0.21, 0.47, -0.04);
    torsoPivot.add(shoulder);
  }

  // Legs with knee armor sliders & bright racing boots
  for (const side of [-1, 1]) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.062, 0.36, 10), pantsMat);
    thigh.position.set(side * 0.17, 0.05, -0.12);
    thigh.rotation.x = Math.PI * 0.42;
    rider.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), kneePadMat);
    knee.position.set(side * 0.21, -0.02, -0.28);
    rider.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.34, 10), pantsMat);
    shin.position.set(side * 0.19, -0.16, spec.id === 'cruiser' ? -0.34 : -0.18);
    shin.rotation.x = spec.id === 'cruiser' ? -0.5 : 0.28;
    rider.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.19), kneePadMat);
    boot.position.set(side * 0.19, -0.32, spec.id === 'cruiser' ? -0.44 : -0.16);
    rider.add(boot);
  }

  // Headlight real 3D SpotLight beam projecting onto mountain road ahead
  const headlightSpot = new THREE.SpotLight(0xfff0cc, 0, 95, Math.PI * 0.23, 0.55, 1.3);
  headlightSpot.position.set(0, f.seatHeight + 0.16, -halfWB + 0.04);
  const targetObj = new THREE.Object3D();
  targetObj.position.set(0, -0.6, -26);
  body.add(targetObj);
  headlightSpot.target = targetObj;
  body.add(headlightSpot);

  return {
    root,
    body,
    steerPivot,
    frontWheel,
    rearWheel,
    rider,
    torsoPivot,
    scarf,
    tailMat,
    tailGlow,
    headMat,
    headGlow,
    headlightSpot,
    gaugeFaceMat,
    exhaustTips,
    paintMat,
    accentMat,
    wheelRadius: f.frontRadius,
    cockpitOffset: new THREE.Vector3(0, f.seatHeight + 0.82, 0.08),
    setPaint(p) {
      paintMat.color.set(p.hex);
      paintMat.roughness = p.finish === 'matte' ? 0.48 : 0.16;
      paintMat.metalness = p.finish === 'matte' ? 0.28 : 0.42;
      paintMat.clearcoat = p.finish === 'matte' ? 0.12 : 0.92;
      accentMat.color.set(p.accent);
    },
  };
}
