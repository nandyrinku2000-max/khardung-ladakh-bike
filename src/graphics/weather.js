import * as THREE from 'three';
import { createSoftGlowTexture, createCloudSkyTexture } from './textures.js';

export const WEATHER_PRESETS = {
  clear: {
    zenith: '#144fa3',
    horizon: '#a4cce8',
    sunColor: '#fff9eb',
    sunIntensity: 2.55,
    sunElev: 0.56,
    sunAzim: 0.62,
    hemiSky: '#a8d1f7',
    hemiGround: '#544e46',
    hemiIntensity: 0.95,
    fogColor: '#b7d4ec',
    fogDensity: 0.00085,
    exposure: 0.92,
    windBase: 2.0,
    wetness: 0.0,
    gripMult: 1.0,
    starOpacity: 0.0,
    precip: 'none',
    headlightAuto: false,
    cloudMix: 1.0,
  },
  golden: {
    zenith: '#213159',
    horizon: '#e89b60',
    sunColor: '#ffb56b',
    sunIntensity: 2.15,
    sunElev: 0.16,
    sunAzim: -0.58,
    hemiSky: '#f0b27a',
    hemiGround: '#4a3528',
    hemiIntensity: 0.72,
    fogColor: '#d9986c',
    fogDensity: 0.0016,
    exposure: 0.88,
    windBase: 3.0,
    wetness: 0.0,
    gripMult: 1.0,
    starOpacity: 0.15,
    precip: 'none',
    headlightAuto: true,
  },
  fog: {
    zenith: '#5f6c78',
    horizon: '#a4afb8',
    sunColor: '#dbe2e8',
    sunIntensity: 0.95,
    sunElev: 0.42,
    sunAzim: 0.2,
    hemiSky: '#9da9b3',
    hemiGround: '#494e52',
    hemiIntensity: 0.95,
    fogColor: '#9ea8b0',
    fogDensity: 0.0115,
    exposure: 1.0,
    windBase: 2.8,
    wetness: 0.35,
    gripMult: 0.92,
    starOpacity: 0.0,
    precip: 'mist',
    headlightAuto: true,
  },
  rain: {
    zenith: '#263342',
    horizon: '#556575',
    sunColor: '#b7c7d9',
    sunIntensity: 1.1,
    sunElev: 0.48,
    sunAzim: 0.1,
    hemiSky: '#68798a',
    hemiGround: '#2f3438',
    hemiIntensity: 0.85,
    fogColor: '#4e5d6b',
    fogDensity: 0.0052,
    exposure: 0.98,
    windBase: 5.5,
    wetness: 1.0,
    gripMult: 0.76,
    starOpacity: 0.0,
    precip: 'rain',
    headlightAuto: true,
  },
  snow: {
    zenith: '#55687d',
    horizon: '#b8c6d4',
    sunColor: '#e4eef8',
    sunIntensity: 1.35,
    sunElev: 0.36,
    sunAzim: 0.3,
    hemiSky: '#c6d6e6',
    hemiGround: '#6f7c8a',
    hemiIntensity: 1.15,
    fogColor: '#bcc9d6',
    fogDensity: 0.0068,
    exposure: 1.04,
    windBase: 8.5,
    wetness: 0.45,
    gripMult: 0.62,
    starOpacity: 0.0,
    precip: 'snow',
    headlightAuto: true,
  },
  hail: {
    zenith: '#2c3a48',
    horizon: '#687886',
    sunColor: '#cfe0ee',
    sunIntensity: 1.05,
    sunElev: 0.45,
    sunAzim: -0.25,
    hemiSky: '#7c8d9e',
    hemiGround: '#3d454d',
    hemiIntensity: 0.88,
    fogColor: '#61707e',
    fogDensity: 0.0062,
    exposure: 0.96,
    windBase: 9.2,
    wetness: 0.75,
    gripMult: 0.66,
    starOpacity: 0.0,
    precip: 'hail',
    headlightAuto: true,
  },
  dust: {
    zenith: '#6a5943',
    horizon: '#c9a679',
    sunColor: '#ffd99c',
    sunIntensity: 2.0,
    sunElev: 0.42,
    sunAzim: 0.5,
    hemiSky: '#c9a97c',
    hemiGround: '#6e563a',
    hemiIntensity: 1.0,
    fogColor: '#bfa074',
    fogDensity: 0.0072,
    exposure: 1.05,
    windBase: 12.5,
    wetness: 0.0,
    gripMult: 0.86,
    starOpacity: 0.0,
    precip: 'dust',
    headlightAuto: true,
  },
  night: {
    zenith: '#050914',
    horizon: '#142038',
    sunColor: '#9db8e8',
    sunIntensity: 0.48,
    sunElev: 0.52,
    sunAzim: -0.35,
    hemiSky: '#1c2b48',
    hemiGround: '#0d111a',
    hemiIntensity: 0.42,
    fogColor: '#0c1424',
    fogDensity: 0.0028,
    exposure: 0.94,
    windBase: 3.5,
    wetness: 0.08,
    gripMult: 0.95,
    starOpacity: 1.0,
    precip: 'none',
    headlightAuto: true,
  },
};

export function createWeatherSystem(scene, renderer) {
  // Volumetric Painted Cumulus Sky Dome Shader
  const cloudTex = createCloudSkyTexture();
  cloudTex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromEquirectangular(cloudTex).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.72;
  pmrem.dispose();

  const skyUniforms = {
    topColor: { value: new THREE.Color(WEATHER_PRESETS.clear.zenith) },
    bottomColor: { value: new THREE.Color(WEATHER_PRESETS.clear.horizon) },
    sunDir: { value: new THREE.Vector3(0.55, 0.56, -0.62).normalize() },
    sunColor: { value: new THREE.Color('#fff9eb') },
    cloudTex: { value: cloudTex },
    cloudMix: { value: 0.85 },
    starOpacity: { value: 0.0 },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      varying vec2 vUv;
      void main() {
        vDir = normalize(position);
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform sampler2D cloudTex;
      uniform float cloudMix;
      varying vec3 vDir;
      varying vec2 vUv;
      void main() {
        vec3 d = normalize(vDir);
        float h = pow(clamp(d.y, 0.0, 1.0), 0.55);
        vec3 baseCol = mix(bottomColor, topColor, h);
        vec3 texCol = texture2D(cloudTex, vUv).rgb;
        vec3 col = mix(baseCol, texCol, cloudMix * smoothstep(-0.04, 0.14, d.y));
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 14.0) * 0.24;
        col += sunColor * smoothstep(0.9968, 0.9994, sunAmt) * 1.3;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(850, 32, 20), skyMat);
  scene.add(skyDome);

  // Starfield / Milky Way for Night Mode
  const starCount = 900;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.12 + Math.random() * 0.88);
    const r = 740;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xe6eeff,
    size: 2.2,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Lights
  const sunLight = new THREE.DirectionalLight(0xfff5df, 3.0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  const d = 48;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0x98c1e8, 0x594b3d, 1.15);
  scene.add(hemiLight);

  scene.fog = new THREE.FogExp2(WEATHER_PRESETS.clear.fogColor, WEATHER_PRESETS.clear.fogDensity);

  // Subtle ambient high-altitude cloud puffs
  const cloudGlow = createSoftGlowTexture('255,255,255');
  const clouds = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: cloudGlow, transparent: true, opacity: 0.28, depthWrite: false })
    );
    sp.scale.set(95 + Math.random() * 80, 26 + Math.random() * 20, 1);
    sp.userData.offset = new THREE.Vector3(
      (Math.random() - 0.5) * 320,
      75 + Math.random() * 55,
      -80 - Math.random() * 340
    );
    scene.add(sp);
    clouds.push(sp);
  }

  // Unified Precipitation Particle System (rain / snow / hail / dust)
  const P_COUNT = 1200;
  const pPos = new Float32Array(P_COUNT * 3);
  for (let i = 0; i < P_COUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 48;
    pPos[i * 3 + 1] = Math.random() * 22;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 48;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    map: cloudGlow,
    color: 0xffffff,
    size: 0.48,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const precipPoints = new THREE.Points(pGeo, pMat);
  precipPoints.frustumCulled = false;
  scene.add(precipPoints);

  // Real velocity-stretched 3D rain streaks (dramatically more realistic than dots!)
  const RAIN_COUNT = 520;
  const rPos = new Float32Array(RAIN_COUNT * 2 * 3);
  for (let i = 0; i < RAIN_COUNT; i++) {
    const x = (Math.random() - 0.5) * 44;
    const y = Math.random() * 20;
    const z = (Math.random() - 0.5) * 44;
    rPos[i * 6] = x;
    rPos[i * 6 + 1] = y;
    rPos[i * 6 + 2] = z;
    rPos[i * 6 + 3] = x + 0.14;
    rPos[i * 6 + 4] = y - 1.35;
    rPos[i * 6 + 5] = z + 0.35;
  }
  const rGeo = new THREE.BufferGeometry();
  rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  const rMat = new THREE.LineBasicMaterial({
    color: 0xd0e8ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainStreaks = new THREE.LineSegments(rGeo, rMat);
  rainStreaks.frustumCulled = false;
  scene.add(rainStreaks);

  let realHdris = null;
  let realEnvMaps = null;
  let activeHdriKey = '';

  // Wheel Spray / Dust / Exhaust Trail Pool
  const S_COUNT = 160;
  const sPos = new Float32Array(S_COUNT * 3);
  const sVel = new Float32Array(S_COUNT * 3);
  const sLife = new Float32Array(S_COUNT);
  for (let i = 0; i < S_COUNT; i++) {
    sLife[i] = 0;
    sPos[i * 3 + 1] = -999;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sprayMat = new THREE.PointsMaterial({
    map: cloudGlow,
    color: 0xc2b093,
    size: 1.45,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const sprayPoints = new THREE.Points(sGeo, sprayMat);
  sprayPoints.frustumCulled = false;
  scene.add(sprayPoints);
  let sprayCursor = 0;

  // Current interpolated state
  const cur = {
    zenith: new THREE.Color(WEATHER_PRESETS.clear.zenith),
    horizon: new THREE.Color(WEATHER_PRESETS.clear.horizon),
    sunColor: new THREE.Color(WEATHER_PRESETS.clear.sunColor),
    fogColor: new THREE.Color(WEATHER_PRESETS.clear.fogColor),
    hemiSky: new THREE.Color(WEATHER_PRESETS.clear.hemiSky),
    hemiGround: new THREE.Color(WEATHER_PRESETS.clear.hemiGround),
    fogDensity: WEATHER_PRESETS.clear.fogDensity,
    sunIntensity: WEATHER_PRESETS.clear.sunIntensity,
    hemiIntensity: WEATHER_PRESETS.clear.hemiIntensity,
    sunElev: WEATHER_PRESETS.clear.sunElev,
    sunAzim: WEATHER_PRESETS.clear.sunAzim,
    exposure: WEATHER_PRESETS.clear.exposure,
    wetness: 0,
    starOpacity: 0,
    crosswind: 2.0,
    lightningFlash: 0,
  };

  let activeWeatherId = 'clear';
  let thunderTimer = 7 + Math.random() * 10;

  function emitSpray(x, y, z, vx, vy, vz) {
    const idx = sprayCursor;
    sprayCursor = (sprayCursor + 1) % S_COUNT;
    sPos[idx * 3] = x;
    sPos[idx * 3 + 1] = y;
    sPos[idx * 3 + 2] = z;
    sVel[idx * 3] = vx;
    sVel[idx * 3 + 1] = vy;
    sVel[idx * 3 + 2] = vz;
    sLife[idx] = 0.7 + Math.random() * 0.45;
  }

  function updateWeather(weatherId, playerPos, time, dt, bikeSpeed, onThunder) {
    activeWeatherId = weatherId;
    const target = WEATHER_PRESETS[weatherId] || WEATHER_PRESETS.clear;
    const lerp = Math.min(1, dt * 1.45);

    cur.zenith.lerp(new THREE.Color(target.zenith), lerp);
    cur.horizon.lerp(new THREE.Color(target.horizon), lerp);
    cur.sunColor.lerp(new THREE.Color(target.sunColor), lerp);
    cur.fogColor.lerp(new THREE.Color(target.fogColor), lerp);
    cur.hemiSky.lerp(new THREE.Color(target.hemiSky), lerp);
    cur.hemiGround.lerp(new THREE.Color(target.hemiGround), lerp);
    cur.fogDensity += (target.fogDensity - cur.fogDensity) * lerp;
    cur.sunIntensity += (target.sunIntensity - cur.sunIntensity) * lerp;
    cur.hemiIntensity += (target.hemiIntensity - cur.hemiIntensity) * lerp;
    cur.sunElev += (target.sunElev - cur.sunElev) * lerp;
    cur.sunAzim += (target.sunAzim - cur.sunAzim) * lerp;
    cur.exposure += (target.exposure - cur.exposure) * lerp;
    cur.wetness += (target.wetness - cur.wetness) * lerp;
    cur.starOpacity += (target.starOpacity - cur.starOpacity) * lerp;

    // Gusty crosswind physics
    const gust = Math.sin(time * 0.9) * 0.55 + Math.sin(time * 2.3) * 0.25;
    cur.crosswind = target.windBase * (0.75 + gust * 0.5);

    // Rain thunderstorm lightning flash & thunderclap trigger
    if (weatherId === 'rain') {
      thunderTimer -= dt;
      if (thunderTimer <= 0) {
        cur.lightningFlash = 1.0;
        thunderTimer = 9 + Math.random() * 14;
        if (onThunder) onThunder();
      }
    }
    cur.lightningFlash = Math.max(0, cur.lightningFlash - dt * 3.4);

    // Apply sky dome & lights centered around player
    skyDome.position.copy(playerPos);
    stars.position.copy(playerPos);
    starMat.opacity = cur.starOpacity;

    const sunDir = new THREE.Vector3(
      Math.sin(cur.sunAzim),
      Math.max(0.08, cur.sunElev),
      -Math.cos(cur.sunAzim)
    ).normalize();
    skyUniforms.topColor.value.copy(cur.zenith);
    skyUniforms.bottomColor.value.copy(cur.horizon);
    skyUniforms.sunDir.value.copy(sunDir);
    skyUniforms.sunColor.value.copy(cur.sunColor);

    sunLight.color.copy(cur.sunColor);
    sunLight.intensity = cur.sunIntensity + cur.lightningFlash * 4.5;
    sunLight.position.copy(playerPos).addScaledVector(sunDir, 90);
    sunLight.target.position.copy(playerPos);
    sunLight.target.updateMatrixWorld();

    hemiLight.color.copy(cur.hemiSky);
    hemiLight.groundColor.copy(cur.hemiGround);
    hemiLight.intensity = cur.hemiIntensity + cur.lightningFlash * 1.4;

    scene.fog.color.copy(cur.fogColor);
    scene.fog.density = cur.fogDensity;
    renderer.toneMappingExposure = cur.exposure;

    // Follow clouds relative to player
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.position.set(
        playerPos.x + c.userData.offset.x + Math.sin(time * 0.04 + i) * 18,
        playerPos.y + c.userData.offset.y,
        playerPos.z + c.userData.offset.z
      );
      c.material.opacity = weatherId === 'night' ? 0.06 : weatherId === 'clear' ? 0.24 : 0.42;
    }

    // Swap real 2K photographic HDRI skybox & PMREM reflections when available!
    if (realHdris && realEnvMaps) {
      const wantKey =
        weatherId === 'night' ? 'night' :
        weatherId === 'golden' ? 'golden' :
        'day';
      if (wantKey !== activeHdriKey && realHdris[wantKey]) {
        activeHdriKey = wantKey;
        const useBg = weatherId === 'clear' || weatherId === 'golden' || weatherId === 'night';
        scene.background = useBg ? realHdris[wantKey] : null;
        if (realEnvMaps[wantKey]) scene.environment = realEnvMaps[wantKey];
      }
      const wantBg = weatherId === 'clear' || weatherId === 'golden' || weatherId === 'night';
      if (wantBg && realHdris[wantKey]) {
        scene.background = realHdris[wantKey];
        scene.backgroundIntensity = weatherId === 'night' ? 0.85 : 1.0;
        skyDome.visible = false;
      } else {
        scene.background = null;
        skyDome.visible = true;
      }
    }

    // Update precipitation particles relative to player
    precipPoints.position.copy(playerPos);
    rainStreaks.position.copy(playerPos);

    if (target.precip === 'rain') {
      rMat.opacity = 0.62;
      pMat.opacity = Math.max(0, pMat.opacity - dt * 2.5);
      const rArr = rGeo.attributes.position.array;
      const windX = cur.crosswind * 0.14;
      const relZ = 0.45 + bikeSpeed * 0.12;
      for (let i = 0; i < RAIN_COUNT; i++) {
        let bx = rArr[i * 6] + windX * 8 * dt;
        let by = rArr[i * 6 + 1] - 32 * dt;
        let bz = rArr[i * 6 + 2] + bikeSpeed * 0.55 * dt;
        if (by < -2) {
          by = 19;
          bx = (Math.random() - 0.5) * 44;
          bz = (Math.random() - 0.5) * 44;
        }
        if (bx > 22) bx -= 44;
        if (bx < -22) bx += 44;
        if (bz > 22) bz -= 44;
        if (bz < -22) bz += 44;
        rArr[i * 6] = bx;
        rArr[i * 6 + 1] = by;
        rArr[i * 6 + 2] = bz;
        rArr[i * 6 + 3] = bx + windX;
        rArr[i * 6 + 4] = by - 1.55;
        rArr[i * 6 + 5] = bz + relZ;
      }
      rGeo.attributes.position.needsUpdate = true;
    } else {
      rMat.opacity = Math.max(0, rMat.opacity - dt * 2.5);
    }

    if (target.precip === 'none' || target.precip === 'rain') {
      pMat.opacity = Math.max(0, pMat.opacity - dt * 1.8);
    } else {
      const arr = pGeo.attributes.position.array;
      let fallSpeed = 14;
      let driftX = cur.crosswind * 0.6;
      if (target.precip === 'rain') {
        pMat.color.setHex(0xcbe2f5);
        pMat.size = 0.34;
        pMat.opacity = 0.72;
        fallSpeed = 28;
      } else if (target.precip === 'snow') {
        pMat.color.setHex(0xf4f8fc);
        pMat.size = 0.56;
        pMat.opacity = 0.9;
        fallSpeed = 6.2;
        driftX = cur.crosswind * 0.85;
      } else if (target.precip === 'hail') {
        pMat.color.setHex(0xe2f1ff);
        pMat.size = 0.38;
        pMat.opacity = 0.92;
        fallSpeed = 34;
      } else if (target.precip === 'dust') {
        pMat.color.setHex(0xd4b27f);
        pMat.size = 1.15;
        pMat.opacity = 0.42;
        fallSpeed = 2.0;
        driftX = cur.crosswind * 1.8;
      } else {
        pMat.color.setHex(0xc8d2dc);
        pMat.size = 1.6;
        pMat.opacity = 0.16;
        fallSpeed = 0.8;
      }

      const relZ = bikeSpeed * 0.45;
      for (let i = 0; i < P_COUNT; i++) {
        let px = arr[i * 3] + driftX * dt;
        let py = arr[i * 3 + 1] - fallSpeed * dt;
        let pz = arr[i * 3 + 2] + relZ * dt;
        if (py < -2) {
          py = 20;
          px = (Math.random() - 0.5) * 48;
          pz = (Math.random() - 0.5) * 48;
        }
        if (px > 24) px -= 48;
        if (px < -24) px += 48;
        if (pz > 24) pz -= 48;
        if (pz < -24) pz += 48;
        arr[i * 3] = px;
        arr[i * 3 + 1] = py;
        arr[i * 3 + 2] = pz;
      }
      pGeo.attributes.position.needsUpdate = true;
    }

    // Update wheel spray / dust / exhaust pool
    for (let i = 0; i < S_COUNT; i++) {
      if (sLife[i] > 0) {
        sLife[i] -= dt;
        sPos[i * 3] += sVel[i * 3] * dt;
        sPos[i * 3 + 1] += sVel[i * 3 + 1] * dt;
        sPos[i * 3 + 2] += sVel[i * 3 + 2] * dt;
        sVel[i * 3 + 1] -= 4.2 * dt; // gravity on splashes
        if (sLife[i] <= 0) sPos[i * 3 + 1] = -999;
      }
    }
    sGeo.attributes.position.needsUpdate = true;

    return {
      wetness: cur.wetness,
      crosswind: cur.crosswind,
      gripMult: target.gripMult,
      headlightAuto: target.headlightAuto,
      lightningFlash: cur.lightningFlash,
      activeWeatherId,
    };
  }

  return {
    updateWeather,
    emitSpray,
    setRealAssets(assets) {
      if (assets && assets.hdris) {
        realHdris = assets.hdris;
        realEnvMaps = assets.envMaps;
        activeHdriKey = '';
      }
    },
    setSprayColor(hex) {
      sprayMat.color.set(hex);
    },
    getPreset(id) {
      return WEATHER_PRESETS[id] || WEATHER_PRESETS.clear;
    },
  };
}
