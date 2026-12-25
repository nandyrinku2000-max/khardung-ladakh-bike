import * as THREE from 'three';

function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function configureTex(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createRoadTextures() {
  const maps = {};

  // 1. Fresh BRO Tarmac (with realistic aggregate grain, subtle tire wear lanes, dashed yellow center, white edges)
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#33363b';
    ctx.fillRect(0, 0, 512, 512);

    // Asphalt mineral noise
    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 35 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle darkened tire tracks
    const trackGrad = (cx) => {
      const g = ctx.createLinearGradient(cx - 48, 0, cx + 48, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, 'rgba(12,13,16,0.34)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 48, 0, 96, 512);
    };
    trackGrad(155);
    trackGrad(357);

    // Dusty gravel shoulders fading in from edges
    const edgeDust = (dir) => {
      const g = ctx.createLinearGradient(dir ? 512 : 0, 0, dir ? 430 : 82, 0);
      g.addColorStop(0, 'rgba(148,131,105,0.85)');
      g.addColorStop(0.45, 'rgba(122,110,92,0.35)');
      g.addColorStop(1, 'rgba(122,110,92,0)');
      ctx.fillStyle = g;
      ctx.fillRect(dir ? 420 : 0, 0, 92, 512);
    };
    edgeDust(false);
    edgeDust(true);

    // Crisp white BRO shoulder stripes
    ctx.fillStyle = 'rgba(235,236,232,0.78)';
    ctx.fillRect(34, 0, 10, 512);
    ctx.fillRect(468, 0, 10, 512);

    // Dashed yellow Himalayan center line
    ctx.fillStyle = 'rgba(240,180,45,0.86)';
    for (let y = 20; y < 512; y += 128) {
      ctx.fillRect(250, y, 12, 74);
    }

    maps.tarmac = configureTex(c, 1, 1, true);
  }

  // 2. Cracked / Broken Tarmac with potholes & patches
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3f3d3b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 42 + Math.floor(Math.random() * 52);
      ctx.fillStyle = `rgb(${v + 4},${v + 2},${v - 2})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Tar repair patches
    ctx.fillStyle = 'rgba(26,27,30,0.65)';
    for (let i = 0; i < 7; i++) {
      ctx.fillRect(40 + hash2(i, 1) * 380, hash2(i, 2) * 440, 48 + hash2(i, 3) * 58, 30 + hash2(i, 4) * 56);
    }
    // Spiderweb cracks
    ctx.strokeStyle = 'rgba(14,14,16,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      let cx = Math.random() * 512;
      let cy = Math.random() * 512;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 6; s++) {
        cx += (Math.random() - 0.5) * 70;
        cy += (Math.random() - 0.5) * 70;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
    // Potholes filled with brown dust
    for (let i = 0; i < 8; i++) {
      const px = 80 + Math.random() * 350;
      const py = Math.random() * 512;
      const r = 14 + Math.random() * 20;
      const g = ctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, '#5a4a3a');
      g.addColorStop(0.65, '#3b332b');
      g.addColorStop(1, 'rgba(30,28,26,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Faded markings
    ctx.fillStyle = 'rgba(220,175,65,0.40)';
    for (let y = 20; y < 512; y += 128) ctx.fillRect(250, y, 11, 56);
    maps.cracked = configureTex(c, 1, 1, true);
  }

  // 3. Hairpin Switchback Tarmac (heavily dusted yellow double chevron & worn aggregate)
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.drawImage(maps.tarmac.image, 0, 0);
    // Extra mountain dust across surface
    ctx.fillStyle = 'rgba(155,126,95,0.22)';
    ctx.fillRect(0, 0, 512, 512);
    // Solid warning yellow side line
    ctx.fillStyle = 'rgba(245,176,30,0.85)';
    ctx.fillRect(24, 0, 14, 512);
    ctx.fillRect(474, 0, 14, 512);
    maps.hairpin = configureTex(c, 1, 1, true);
  }

  // 4. Loose Gravel & Scree
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b7b66';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 20000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 1 + Math.random() * 3.8;
      const shade = Math.floor(85 + Math.random() * 95);
      const warm = Math.floor((Math.random() - 0.3) * 20);
      ctx.fillStyle = `rgb(${shade + warm},${shade + warm * 0.4},${shade - 12})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tire ruts
    for (const cx of [165, 345]) {
      const g = ctx.createLinearGradient(cx - 42, 0, cx + 42, 0);
      g.addColorStop(0, 'rgba(55,46,36,0)');
      g.addColorStop(0.5, 'rgba(62,52,40,0.45)');
      g.addColorStop(1, 'rgba(55,46,36,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 42, 0, 84, 512);
    }
    maps.gravel = configureTex(c, 1, 1, true);
  }

  // 5. Mud & Slush (Pagal Nala)
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#574636';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const rx = 2 + Math.random() * 10;
      const ry = 4 + Math.random() * 18;
      const s = 48 + Math.floor(Math.random() * 52);
      ctx.fillStyle = `rgba(${s + 18},${s + 8},${s - 4},0.55)`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wet glossy tire ruts
    for (const cx of [145, 235, 330, 385]) {
      const g = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      g.addColorStop(0, 'rgba(30,24,18,0)');
      g.addColorStop(0.5, 'rgba(34,27,20,0.72)');
      g.addColorStop(1, 'rgba(30,24,18,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 28, 0, 56, 512);
    }
    // Scattered murky puddles
    for (let i = 0; i < 12; i++) {
      const px = Math.random() * 512;
      const py = Math.random() * 512;
      const g = ctx.createRadialGradient(px, py, 2, px, py, 32 + Math.random() * 34);
      g.addColorStop(0, 'rgba(110,126,132,0.58)');
      g.addColorStop(1, 'rgba(65,54,42,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, 66, 0, Math.PI * 2);
      ctx.fill();
    }
    maps.slush = configureTex(c, 1, 1, true);
  }

  // 6. Nullah Glacial Water Crossing (riverbed stones under animated translucent blue water)
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3c5a66';
    ctx.fillRect(0, 0, 512, 512);
    // Submerged river cobbles
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const rx = 5 + Math.random() * 14;
      const ry = 4 + Math.random() * 10;
      const v = 50 + Math.floor(Math.random() * 68);
      ctx.fillStyle = `rgba(${v},${v + 16},${v + 24},0.72)`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
    // White rushing foam streaks running laterally across the road
    for (let i = 0; i < 55; i++) {
      const y = Math.random() * 512;
      const g = ctx.createLinearGradient(0, y, 512, y + 18);
      g.addColorStop(0, 'rgba(220,245,255,0)');
      g.addColorStop(0.35, 'rgba(225,248,255,0.45)');
      g.addColorStop(0.7, 'rgba(180,235,250,0.28)');
      g.addColorStop(1, 'rgba(220,245,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 2 + Math.random() * 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 32, 340, y + (Math.random() - 0.5) * 32, 512, y);
      ctx.stroke();
    }
    maps.water = configureTex(c, 1, 1, true);
  }

  // 7. Snow-Packed & Black Ice Road
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c8d6e3';
    ctx.fillRect(0, 0, 512, 512);
    // Shimmering snow noise
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 190 + Math.floor(Math.random() * 65);
      ctx.fillStyle = `rgb(${v - 8},${v},${v + 8})`;
      ctx.fillRect(x, y, 2, 2);
    }
    // Exposed dark glistening black-ice tire tracks
    for (const cx of [165, 345]) {
      const g = ctx.createLinearGradient(cx - 54, 0, cx + 54, 0);
      g.addColorStop(0, 'rgba(65,78,94,0)');
      g.addColorStop(0.35, 'rgba(42,52,66,0.72)');
      g.addColorStop(0.5, 'rgba(68,94,116,0.82)');
      g.addColorStop(0.65, 'rgba(42,52,66,0.72)');
      g.addColorStop(1, 'rgba(65,78,94,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 54, 0, 108, 512);
    }
    // Crystalline frost streaks
    ctx.strokeStyle = 'rgba(240,248,255,0.65)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (Math.random() - 0.5) * 40, y + 35 + Math.random() * 45);
      ctx.stroke();
    }
    maps.ice = configureTex(c, 1, 1, true);
  }

  // 8. High-Altitude Desert Sand (More Plains / Nubra)
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#c4a476';
    ctx.fillRect(0, 0, 512, 512);
    // Wind-carved ripples
    for (let y = 0; y < 512; y += 6) {
      const w = Math.sin(y * 0.14) * 14;
      ctx.fillStyle = `rgba(${170 + w},${138 + w},${98 + w * 0.6},0.48)`;
      ctx.fillRect(0, y, 512, 4);
    }
    for (let i = 0; i < 12000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = Math.floor(Math.random() * 50) - 25;
      ctx.fillStyle = `rgb(${194 + v},${162 + v},${118 + v})`;
      ctx.fillRect(x, y, 2, 2);
    }
    for (const cx of [175, 335]) {
      const g = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
      g.addColorStop(0, 'rgba(130,104,72,0)');
      g.addColorStop(0.5, 'rgba(124,98,66,0.42)');
      g.addColorStop(1, 'rgba(130,104,72,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 46, 0, 92, 512);
    }
    maps.sand = configureTex(c, 1, 1, true);
  }

  // 9. Landslide / Rockfall zone
  {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.drawImage(maps.gravel.image, 0, 0);
    // Angular broken slate boulders & cracks
    for (let i = 0; i < 240; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const s = 4 + Math.random() * 14;
      const cval = 68 + Math.floor(Math.random() * 75);
      ctx.fillStyle = `rgb(${cval + 10},${cval + 2},${cval - 8})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y + Math.random() * s * 0.7);
      ctx.lineTo(x + s * 0.6, y + s);
      ctx.lineTo(x - s * 0.4, y + s * 0.6);
      ctx.closePath();
      ctx.fill();
    }
    maps.rockfall = configureTex(c, 1, 1, true);
  }

  // Shared road bump map for tactile surface realism
  {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 12000; i++) {
      const v = Math.floor(Math.random() * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    maps.bump = configureTex(c, 2, 2, false);
  }

  return maps;
}

export function createRockTexture() {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6d665c';
  ctx.fillRect(0, 0, 512, 512);

  // Soft organic stone patches (multi-scale, tile-friendly)
  for (let i = 0; i < 420; i++) {
    const x = hash2(i, 3) * 512;
    const y = hash2(i, 7) * 512;
    const rx = 16 + hash2(i, 11) * 52;
    const ry = 10 + hash2(i, 17) * 28;
    const shade = 72 + Math.floor(hash2(i, 23) * 70);
    const warm = Math.floor((hash2(i, 29) - 0.35) * 22);
    ctx.fillStyle = `rgba(${shade + warm},${shade + warm * 0.6},${shade - 6},0.48)`;
    for (const ox of [-512, 0, 512]) {
      ctx.beginPath();
      ctx.ellipse(x + ox, y, rx, ry, (hash2(i, 31) - 0.5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp fractured rock creases
  ctx.strokeStyle = 'rgba(28,25,22,0.34)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 110; i++) {
    let x = hash2(i, 41) * 512;
    let y = hash2(i, 43) * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let k = 0; k < 5; k++) {
      x += (hash2(i * 5 + k, 47) - 0.5) * 44;
      y += (hash2(i * 5 + k, 53) - 0.3) * 34;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Fine mineral grain
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 55 + Math.floor(Math.random() * 145);
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 10},0.16)`;
    ctx.fillRect(x, y, 2, 2);
  }
  return configureTex(c, 1, 1, true);
}

export function createBroSignTexture(title, sub, joke) {
  const c = makeCanvas(512, 280);
  const ctx = c.getContext('2d');
  // Iconic BRO yellow background
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 512, 280);

  // Subtle weathered metal speckles
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)';
    ctx.fillRect(Math.random() * 512, Math.random() * 280, 3, 3);
  }

  // Thick black outer border & rounded corner frame
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 260);

  // Black top header bar
  ctx.fillStyle = '#18181b';
  ctx.fillRect(22, 22, 468, 42);
  ctx.fillStyle = '#eab308';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('BORDER ROADS ORGANISATION • HIMANK', 256, 50);

  // Main title
  ctx.fillStyle = '#18181b';
  ctx.font = '900 34px system-ui, -apple-system, sans-serif';
  ctx.fillText(title, 256, 122);

  // Subtitle
  ctx.fillStyle = '#27272a';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(sub, 256, 166);

  // Iconic BRO safety slogan footer
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(36, 198, 440, 48);
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(joke, 256, 229);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createMilestoneTexture(km, alt) {
  const c = makeCanvas(160, 220);
  const ctx = c.getContext('2d');
  // White lower stone
  ctx.fillStyle = '#e7e5e4';
  ctx.fillRect(0, 0, 160, 220);
  // Iconic yellow crown
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 160, 74);
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 152, 212);
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LEH', 80, 48);
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillText(`${km}`, 80, 134);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('KM', 80, 160);
  ctx.fillStyle = '#57534e';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(`${alt}M`, 80, 196);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSoftGlowTexture(color = '255,255,255') {
  const c = makeCanvas(128, 128);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, `rgba(${color},1)`);
  g.addColorStop(0.35, `rgba(${color},0.55)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createTireTexture(knobby = false) {
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#181a1d';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = knobby ? '#272a2e' : '#24272b';
  if (knobby) {
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 48) {
        ctx.fillRect(x + ((y / 32) % 2) * 14, y + 4, 26, 18);
      }
    }
  } else {
    ctx.strokeStyle = '#101214';
    ctx.lineWidth = 6;
    for (let y = -32; y < 288; y += 32) {
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.lineTo(24, y + 44);
      ctx.moveTo(128, y);
      ctx.lineTo(232, y + 44);
      ctx.stroke();
    }
  }
  return configureTex(c, 2, 6, true);
}

export function createCloudSkyTexture() {
  const c = makeCanvas(1024, 512);
  const ctx = c.getContext('2d');
  // Rich deep daylight cobalt to bright sky horizon
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#144fa3');
  g.addColorStop(0.28, '#2b73c7');
  g.addColorStop(0.50, '#72ace3');
  g.addColorStop(0.62, '#c8dff2');
  g.addColorStop(1.0, '#dbe8f3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Soft sunlit fluffy cumulus cloud banks along mid-sky
  for (let i = 0; i < 42; i++) {
    const cx = hash2(i, 11) * 1024;
    const cy = 110 + hash2(i, 23) * 165;
    const rx = 55 + hash2(i, 31) * 115;
    const ry = 22 + hash2(i, 47) * 44;

    // Cool cloud underside shadow
    const sg = ctx.createRadialGradient(cx, cy + ry * 0.25, rx * 0.1, cx, cy + ry * 0.2, rx);
    sg.addColorStop(0, 'rgba(130,156,188,0.45)');
    sg.addColorStop(1, 'rgba(130,156,188,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 0.22, rx, ry * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bright crisp white puffy cloud crown (wrap seamlessly at edges)
    for (let k = 0; k < 5; k++) {
      const px = cx + (hash2(i * 7 + k, 3) - 0.5) * rx * 1.1;
      const py = cy + (hash2(i * 7 + k, 9) - 0.55) * ry * 0.9;
      const pr = ry * (0.65 + hash2(i + k, 5) * 0.72);
      for (const shift of [-1024, 0, 1024]) {
        const bg = ctx.createRadialGradient(px + shift - pr * 0.15, py - pr * 0.2, pr * 0.08, px + shift, py, pr);
        bg.addColorStop(0, 'rgba(255,255,255,0.94)');
        bg.addColorStop(0.55, 'rgba(242,248,255,0.68)');
        bg.addColorStop(1, 'rgba(220,236,252,0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(px + shift, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

export function createRiderSuitTexture(primary = '#1d4ed8', secondary = '#d9f900', accent = '#ffffff', num = '08') {
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  // Base suit panel
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  // Diagonal dynamic racing stripes (inspired by high-graphics MotoGP / expedition leather suits)
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(0, 40);
  ctx.lineTo(145, 0);
  ctx.lineTo(190, 0);
  ctx.lineTo(0, 195);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(512, 40);
  ctx.lineTo(367, 0);
  ctx.lineTo(322, 0);
  ctx.lineTo(512, 195);
  ctx.closePath();
  ctx.fill();

  // Waist side flashes
  ctx.fillStyle = secondary;
  ctx.fillRect(0, 320, 95, 192);
  ctx.fillRect(417, 320, 95, 192);

  // Dark carbon spine protector patch
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(175, 108, 162, 270);

  // Crisp accent border frame
  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(175, 108, 162, 270);

  // Bold expedition branding across upper back
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KHARDUNG', 256, 164);
  ctx.fillStyle = secondary;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('LADAKH • 5359M', 256, 198);

  // Rider race number
  ctx.fillStyle = accent;
  ctx.font = '900 94px system-ui, sans-serif';
  ctx.fillText(num, 256, 304);

  // Subtle leather grain speckles
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHelmetLiveryTexture(primary = '#1d4ed8', secondary = '#d9f900') {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 256);

  // High-contrast swept center & side helmet graphics
  ctx.fillStyle = secondary;
  ctx.fillRect(236, 0, 40, 256);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(228, 0, 6, 256);
  ctx.fillRect(278, 0, 6, 256);

  ctx.beginPath();
  ctx.moveTo(40, 180);
  ctx.lineTo(180, 60);
  ctx.lineTo(195, 110);
  ctx.lineTo(40, 220);
  ctx.closePath();
  ctx.fillStyle = secondary;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(472, 180);
  ctx.lineTo(332, 60);
  ctx.lineTo(317, 110);
  ctx.lineTo(472, 220);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGantryBannerTexture(title, sub, leftColor = '#047857', rightColor = '#b91c1c') {
  const c = makeCanvas(1024, 220);
  const ctx = c.getContext('2d');
  // Bold tri-band racing gantry inspired by iconic overhead highway arches
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 220);
  ctx.fillStyle = leftColor;
  ctx.fillRect(0, 0, 210, 220);
  ctx.fillStyle = rightColor;
  ctx.fillRect(814, 0, 210, 220);

  // Crisp top/bottom accent stripes
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 18);
  ctx.fillRect(0, 202, 1024, 18);

  // Bold main pass title (sized cleanly to fit long Himalayan pass names)
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 58px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 118);

  ctx.fillStyle = '#475569';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText(sub, 512, 170);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBarrierTexture() {
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  // Vivid cobalt-blue Himalayan highway safety barrier wall (like modern mountain expressway / studio barriers)
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#2b6cb0');
  g.addColorStop(0.7, '#1d56a3');
  g.addColorStop(1, '#123d7a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 128);

  // Top crisp white rail cap
  ctx.fillStyle = '#edf2f7';
  ctx.fillRect(0, 0, 512, 16);

  // Subtle bold watermark lettering
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('LADAKH • BRO', 256, 86);

  // Vertical concrete panel seam
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 0, 5, 128);
  ctx.fillRect(254, 0, 3, 128);

  return configureTex(c, 1, 1, true);
}

export function createContactShadowTexture() {
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 128, 8, 64, 128, 64);
  g.addColorStop(0, 'rgba(6,10,18,0.78)');
  g.addColorStop(0.65, 'rgba(6,10,18,0.34)');
  g.addColorStop(1, 'rgba(6,10,18,0)');
  ctx.fillStyle = g;
  ctx.save();
  ctx.scale(1, 2);
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return new THREE.CanvasTexture(c);
}

export function createMonasteryTexture(accentColor = '#991b1b') {
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  // Crisp whitewashed Ladakhi stucco
  ctx.fillStyle = '#ece9e1';
  ctx.fillRect(0, 0, 512, 256);

  // Subtle wall shading gradient
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(0,0,0,0.04)');
  g.addColorStop(0.8, 'rgba(0,0,0,0.02)');
  g.addColorStop(1, 'rgba(30,24,18,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  // Iconic deep crimson/ochre Tibetan roof parapet frieze
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 34);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 34, 512, 8);

  // Mid floor trim band
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 134, 512, 14);

  // Rows of crisp recessed glass/wood windows
  for (const rowY of [62, 166]) {
    for (let x = 26; x < 486; x += 68) {
      // Dark trapezoidal Tibetan wood frame
      ctx.fillStyle = '#1f2429';
      ctx.fillRect(x, rowY, 44, 50);
      // Warm sunlit/reflective glass panes
      const wg = ctx.createLinearGradient(x, rowY, x + 44, rowY + 50);
      wg.addColorStop(0, '#3b5268');
      wg.addColorStop(0.5, '#1e2c3a');
      wg.addColorStop(1, '#536f8a');
      ctx.fillStyle = wg;
      ctx.fillRect(x + 5, rowY + 5, 34, 40);
      // Mullion cross
      ctx.fillStyle = '#18181b';
      ctx.fillRect(x + 21, rowY + 5, 3, 40);
      ctx.fillRect(x + 5, rowY + 23, 34, 3);
      // Top crimson lintel
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(x - 4, rowY - 6, 52, 7);
    }
  }

  return configureTex(c, 1, 1, true);
}
