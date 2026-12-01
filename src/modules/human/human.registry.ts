import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { HumanBehaviorId } from '../../types/lab';

export interface HumanAssetEntry {
  assetId: string;
  name: string;
  modelPath: string;
  previewPath?: string;
  defaultHeightMm: number;
  triangles: number;
  skeletonType: 'rocketbox_bip01' | 'lab_19_bone';
  license: string;
  sourceUrl: string;
}

export const HUMAN_ASSET_LIBRARY: HumanAssetEntry[] = [
  {
    assetId: 'rocketbox_business_male_02',
    name: 'Businessman 02 (Rocketbox)',
    modelPath: '/assets/humans/models/business-male-02/business-male-02.glb',
    previewPath: '/assets/humans/models/business-male-02/preview.webp',
    defaultHeightMm: 1820,
    triangles: 7448,
    skeletonType: 'rocketbox_bip01',
    license: 'MIT (Microsoft Rocketbox)',
    sourceUrl: 'https://models.codelove.in/models/business-male-02/',
  },
  {
    assetId: 'rocketbox_business_male_01',
    name: 'Businessman 01 (Rocketbox)',
    modelPath: '/assets/humans/models/business-male-01/business-male-01.glb',
    previewPath: '/assets/humans/models/business-male-01/preview.webp',
    defaultHeightMm: 1800,
    triangles: 7435,
    skeletonType: 'rocketbox_bip01',
    license: 'MIT (Microsoft Rocketbox)',
    sourceUrl: 'https://models.codelove.in/models/business-male-01/',
  },
  {
    assetId: 'lab_member_base',
    name: 'Office Male (Custom 19-Bone)',
    modelPath: '/assets/characters/lab_member_base.glb',
    defaultHeightMm: 1765,
    triangles: 14000,
    skeletonType: 'lab_19_bone',
    license: 'Project Internal',
    sourceUrl: 'local',
  },
];

export const ROCKETBOX_ANIMATION_URLS: Record<HumanBehaviorId, string> = {
  standing: '/assets/humans/animations/m_idle_neutral_01.glb',
  walking: '/assets/humans/animations/m_walk_neutral_01.glb',
  sitting: '/assets/humans/animations/m_idle_neutral_01.glb',
  computer_working: '/assets/humans/animations/m_idle_neutral_01.glb',
  machine_operating: '/assets/humans/animations/m_gestic_thoughtful_01.glb',
  presenting: '/assets/humans/animations/m_gestic_talk_neutral_01.glb',
  observing: '/assets/humans/animations/m_idle_look_around_01.glb',
  discussing: '/assets/humans/animations/m_gestic_talk_neutral_01.glb',
  inspecting: '/assets/humans/animations/m_gestic_thoughtful_01.glb',
};

const clipCache = new Map<string, Promise<THREE.AnimationClip | null>>();

/**
 * Retarget a Rocketbox animation clip's track names (e.g. `Bip01_Pelvis.quaternion`)
 * to match the actual bone names in the target skeleton (`Bip01 Pelvis`),
 * and strip horizontal root motion from `Bip01.position` so room movement stays
 * decoupled from skeletal animation.
 */
export function bindClipToSkeleton(
  rawClip: THREE.AnimationClip,
  root: THREE.Object3D
): THREE.AnimationClip {
  const boneNames = new Set<string>();
  root.traverse((obj) => {
    if (obj.name) boneNames.add(obj.name);
  });

  const tracks: THREE.KeyframeTrack[] = [];
  for (const track of rawClip.tracks) {
    const dotIdx = track.name.indexOf('.');
    if (dotIdx <= 0) continue;
    const rawNode = track.name.slice(0, dotIdx);
    const prop = track.name.slice(dotIdx + 1);

    let targetNode = rawNode;
    if (!boneNames.has(targetNode)) {
      const spaced = rawNode.replace(/_/g, ' ');
      if (boneNames.has(spaced)) {
        targetNode = spaced;
      }
    }
    if (!boneNames.has(targetNode)) continue;

    // Decouple horizontal root motion from skeletal animation
    if (targetNode === 'Bip01' && prop === 'position') {
      const cloned = track.clone();
      cloned.name = `${targetNode}.${prop}`;
      const vals = cloned.values as Float32Array;
      const baseX = vals[0] ?? 0;
      const baseZ = vals[2] ?? 0;
      for (let i = 0; i < vals.length; i += 3) {
        vals[i] = baseX;
        vals[i + 2] = baseZ;
      }
      tracks.push(cloned);
      continue;
    }

    const cloned = track.clone();
    cloned.name = `${targetNode}.${prop}`;
    tracks.push(cloned);
  }

  return new THREE.AnimationClip(rawClip.name, rawClip.duration, tracks);
}

export function loadRocketboxClip(url: string): Promise<THREE.AnimationClip | null> {
  let pending = clipCache.get(url);
  if (!pending) {
    pending = (async () => {
      try {
        await MeshoptDecoder.ready;
        const loader = new GLTFLoader();
        loader.setMeshoptDecoder(MeshoptDecoder);
        const gltf = await loader.loadAsync(url);
        return gltf.animations[0] ?? null;
      } catch (err) {
        console.warn(`Failed to load Rocketbox animation clip ${url}:`, err);
        return null;
      }
    })();
    clipCache.set(url, pending);
  }
  return pending;
}

export function isRocketboxModel(root: THREE.Object3D): boolean {
  let found = false;
  root.traverse((obj) => {
    if (obj.name === 'Bip01 Pelvis' || obj.name === 'Bip01_Pelvis') {
      found = true;
    }
  });
  return found;
}
