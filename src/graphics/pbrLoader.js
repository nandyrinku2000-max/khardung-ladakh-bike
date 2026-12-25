import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const HDR_FILES = [
  ['day', 'assets/hdri/day_sky.hdr'],
  ['golden', 'assets/hdri/golden_sky.hdr'],
  ['night', 'assets/hdri/night_sky.hdr'],
];

const TEX_SETS = [
  'tarmac',
  'cracked',
  'gravel',
  'slush',
  'ice',
  'sand',
  'waterbed',
  'cliff',
  'grass_cliff',
];

const MODEL_FILES = [
  ['boulder1', 'assets/models/boulder_01/boulder_01.gltf'],
  ['boulder2', 'assets/models/namaqualand_boulder_02/namaqualand_boulder_02.gltf'],
];

export async function loadRealAssets(renderer, onProgress) {
  const result = {
    hdris: {},
    envMaps: {},
    textures: {},
    models: {},
    loadedCount: 0,
    totalCount: HDR_FILES.length + TEX_SETS.length * 3 + MODEL_FILES.length,
  };

  const bump = (label) => {
    result.loadedCount++;
    if (onProgress) onProgress(result.loadedCount / result.totalCount, label);
  };

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const rgbeLoader = new HDRLoader();
  const texLoader = new THREE.TextureLoader();
  const gltfLoader = new GLTFLoader();

  const loadTex = (url, isColor) =>
    new Promise((resolve) => {
      texLoader.load(
        url,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = maxAniso;
          if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });

  // Load HDRIs in parallel
  const hdriPromises = HDR_FILES.map(([key, url]) =>
    new Promise((resolve) => {
      rgbeLoader.load(
        url,
        (hdr) => {
          hdr.mapping = THREE.EquirectangularReflectionMapping;
          result.hdris[key] = hdr;
          try {
            result.envMaps[key] = pmrem.fromEquirectangular(hdr).texture;
          } catch {
            result.envMaps[key] = null;
          }
          bump(`2K HDRI sky: ${key}`);
          resolve();
        },
        undefined,
        () => {
          bump(`Skipped HDRI: ${key}`);
          resolve();
        }
      );
    })
  );

  // Load PBR texture maps (Diffuse + NormalGL + Roughness)
  const texPromises = TEX_SETS.map(async (name) => {
    const [diff, nor, rough] = await Promise.all([
      loadTex(`assets/tex/${name}_diff.jpg`, true).then((t) => { bump(`PBR ${name} albedo`); return t; }),
      loadTex(`assets/tex/${name}_nor.jpg`, false).then((t) => { bump(`PBR ${name} normal`); return t; }),
      loadTex(`assets/tex/${name}_rough.jpg`, false).then((t) => { bump(`PBR ${name} roughness`); return t; }),
    ]);
    result.textures[name] = { diff, nor, rough };
  });

  // Load photogrammetric CC0 3D boulder models
  const modelPromises = MODEL_FILES.map(([key, url]) =>
    new Promise((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          result.models[key] = gltf.scene;
          bump(`3D scan: ${key}`);
          resolve();
        },
        undefined,
        () => {
          bump(`Skipped model: ${key}`);
          resolve();
        }
      );
    })
  );

  await Promise.all([...hdriPromises, ...texPromises, ...modelPromises]);
  pmrem.dispose();
  return result;
}
