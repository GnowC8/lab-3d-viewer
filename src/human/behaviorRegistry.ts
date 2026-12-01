import * as THREE from 'three';
import type { BehaviorDefinition, HumanBehaviorId, LabObject } from '../types/lab';

export const BEHAVIOR_REGISTRY: Record<HumanBehaviorId, BehaviorDefinition> = {
  standing: {
    behaviorId: 'standing',
    displayName: 'Standing — Đứng tự nhiên',
    animationClip: 'standing',
    loop: true,
    playbackSpeed: 1.0,
    fallbackBehavior: 'standing',
    transitionDuration: 0.35,
  },
  walking: {
    behaviorId: 'walking',
    displayName: 'Walking — Đi bộ theo waypoint',
    animationClip: 'walking',
    loop: true,
    playbackSpeed: 1.15,
    fallbackBehavior: 'standing',
    transitionDuration: 0.3,
  },
  sitting: {
    behaviorId: 'sitting',
    displayName: 'Sitting — Ngồi trên ghế',
    animationClip: 'sitting',
    loop: true,
    playbackSpeed: 1.0,
    requiredAnchorType: 'seat',
    fallbackBehavior: 'sitting',
    transitionDuration: 0.4,
  },
  computer_working: {
    behaviorId: 'computer_working',
    displayName: 'Computer Working — Ngồi gõ bàn phím',
    animationClip: 'computer_working',
    loop: true,
    playbackSpeed: 1.0,
    requiredAnchorType: 'keyboard',
    fallbackBehavior: 'sitting',
    transitionDuration: 0.35,
  },
  machine_operating: {
    behaviorId: 'machine_operating',
    displayName: 'Machine Operating — Đứng thao tác máy',
    animationClip: 'machine_operating',
    loop: true,
    playbackSpeed: 1.0,
    requiredAnchorType: 'operator',
    fallbackBehavior: 'standing',
    transitionDuration: 0.35,
  },
  presenting: {
    behaviorId: 'presenting',
    displayName: 'Presenting — Đứng thuyết trình',
    animationClip: 'presenting',
    loop: true,
    playbackSpeed: 1.0,
    fallbackBehavior: 'standing',
    transitionDuration: 0.35,
  },
  observing: {
    behaviorId: 'observing',
    displayName: 'Observing — Đứng quan sát',
    animationClip: 'observing',
    loop: true,
    playbackSpeed: 0.9,
    fallbackBehavior: 'standing',
    transitionDuration: 0.35,
  },
  discussing: {
    behaviorId: 'discussing',
    displayName: 'Discussing — Trao đổi với người khác',
    animationClip: 'discussing',
    loop: true,
    playbackSpeed: 1.0,
    fallbackBehavior: 'standing',
    transitionDuration: 0.35,
  },
  inspecting: {
    behaviorId: 'inspecting',
    displayName: 'Inspecting — Kiểm tra thiết bị',
    animationClip: 'inspecting',
    loop: true,
    playbackSpeed: 0.95,
    fallbackBehavior: 'standing',
    transitionDuration: 0.35,
  },
};

export const BEHAVIOR_LIST: BehaviorDefinition[] = Object.values(BEHAVIOR_REGISTRY);

export function getBehaviorDefinition(behaviorId?: HumanBehaviorId): BehaviorDefinition {
  return BEHAVIOR_REGISTRY[behaviorId ?? 'standing'] ?? BEHAVIOR_REGISTRY.standing;
}

export function resolveBehaviorForTarget(
  behaviorId: HumanBehaviorId,
  targetObj: LabObject | null | undefined
): BehaviorDefinition {
  const def = getBehaviorDefinition(behaviorId);
  if (def.requiredTargetType && targetObj && !def.requiredTargetType.includes(targetObj.type)) {
    return getBehaviorDefinition(def.fallbackBehavior);
  }
  return def;
}

function quatTrack(
  boneName: string,
  times: number[],
  eulers: [number, number, number][]
): THREE.QuaternionKeyframeTrack {
  const values: number[] = [];
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const [rx, ry, rz] of eulers) {
    e.set(rx, ry, rz, 'XYZ');
    q.setFromEuler(e);
    values.push(q.x, q.y, q.z, q.w);
  }
  return new THREE.QuaternionKeyframeTrack(`${boneName}.quaternion`, times, values);
}

function posTrack(
  boneName: string,
  times: number[],
  positions: [number, number, number][]
): THREE.VectorKeyframeTrack {
  const values: number[] = [];
  for (const [x, y, z] of positions) values.push(x, y, z);
  return new THREE.VectorKeyframeTrack(`${boneName}.position`, times, values);
}

let cachedClips: Record<HumanBehaviorId, THREE.AnimationClip> | null = null;

/**
 * Generates shared THREE.AnimationClip instances targeting the 19-bone
 * lab_member_base.glb skeleton. Shared across all HumanInstances.
 */
export function getSharedHumanAnimationClips(): Record<HumanBehaviorId, THREE.AnimationClip> {
  if (cachedClips) return cachedClips;

  const t2 = [0, 1, 2];
  const t4 = [0, 0.5, 1, 1.5, 2];

  // Neutral hip height = 0.90 m
  const standHip: [number, number, number] = [0, 0.90, 0];
  // Seated hip height = 0.48 m (fits standard 450 mm chair seat without clipping)
  const sitHip: [number, number, number] = [0, 0.48, 0];

  cachedClips = {
    standing: new THREE.AnimationClip('standing', 2, [
      posTrack('Hips', t2, [standHip, [0, 0.906, 0], standHip]),
      quatTrack('Chest', t2, [
        [0, 0, 0],
        [0.025, 0, 0],
        [0, 0, 0],
      ]),
      quatTrack('Head', t2, [
        [0, -0.04, 0],
        [0.03, 0.05, 0],
        [0, -0.04, 0],
      ]),
      quatTrack('LeftUpperArm', t2, [
        [0.05, 0, -0.08],
        [0.08, 0, -0.09],
        [0.05, 0, -0.08],
      ]),
      quatTrack('RightUpperArm', t2, [
        [0.05, 0, 0.08],
        [0.08, 0, 0.09],
        [0.05, 0, 0.08],
      ]),
      quatTrack('LeftForearm', t2, [
        [-0.15, 0, 0],
        [-0.18, 0, 0],
        [-0.15, 0, 0],
      ]),
      quatTrack('RightForearm', t2, [
        [-0.15, 0, 0],
        [-0.18, 0, 0],
        [-0.15, 0, 0],
      ]),
      quatTrack('LeftThigh', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      quatTrack('RightThigh', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      quatTrack('LeftShin', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      quatTrack('RightShin', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
    ]),

    walking: new THREE.AnimationClip('walking', 2, [
      posTrack('Hips', t4, [
        [0, 0.89, 0],
        [0, 0.92, 0],
        [0, 0.89, 0],
        [0, 0.92, 0],
        [0, 0.89, 0],
      ]),
      quatTrack('LeftThigh', t4, [
        [-0.45, 0, 0],
        [0, 0, 0],
        [0.42, 0, 0],
        [0, 0, 0],
        [-0.45, 0, 0],
      ]),
      quatTrack('RightThigh', t4, [
        [0.42, 0, 0],
        [0, 0, 0],
        [-0.45, 0, 0],
        [0, 0, 0],
        [0.42, 0, 0],
      ]),
      quatTrack('LeftShin', t4, [
        [0.15, 0, 0],
        [0.55, 0, 0],
        [0.1, 0, 0],
        [0.08, 0, 0],
        [0.15, 0, 0],
      ]),
      quatTrack('RightShin', t4, [
        [0.1, 0, 0],
        [0.08, 0, 0],
        [0.15, 0, 0],
        [0.55, 0, 0],
        [0.1, 0, 0],
      ]),
      quatTrack('LeftUpperArm', t4, [
        [0.35, 0, -0.06],
        [0, 0, -0.06],
        [-0.35, 0, -0.06],
        [0, 0, -0.06],
        [0.35, 0, -0.06],
      ]),
      quatTrack('RightUpperArm', t4, [
        [-0.35, 0, 0.06],
        [0, 0, 0.06],
        [0.35, 0, 0.06],
        [0, 0, 0.06],
        [-0.35, 0, 0.06],
      ]),
      quatTrack('LeftForearm', t2, [[-0.25, 0, 0], [-0.35, 0, 0], [-0.25, 0, 0]]),
      quatTrack('RightForearm', t2, [[-0.25, 0, 0], [-0.35, 0, 0], [-0.25, 0, 0]]),
    ]),

    sitting: new THREE.AnimationClip('sitting', 2, [
      posTrack('Hips', t2, [sitHip, sitHip, sitHip]),
      quatTrack('LeftThigh', t2, [[-1.48, 0, 0.05], [-1.48, 0, 0.05], [-1.48, 0, 0.05]]),
      quatTrack('RightThigh', t2, [[-1.48, 0, -0.05], [-1.48, 0, -0.05], [-1.48, 0, -0.05]]),
      quatTrack('LeftShin', t2, [[1.48, 0, 0], [1.48, 0, 0], [1.48, 0, 0]]),
      quatTrack('RightShin', t2, [[1.48, 0, 0], [1.48, 0, 0], [1.48, 0, 0]]),
      quatTrack('Chest', t2, [[0.04, 0, 0], [0.06, 0, 0], [0.04, 0, 0]]),
      quatTrack('LeftUpperArm', t2, [[-0.35, 0, -0.1], [-0.35, 0, -0.1], [-0.35, 0, -0.1]]),
      quatTrack('RightUpperArm', t2, [[-0.35, 0, 0.1], [-0.35, 0, 0.1], [-0.35, 0, 0.1]]),
      quatTrack('LeftForearm', t2, [[-0.75, 0, 0], [-0.75, 0, 0], [-0.75, 0, 0]]),
      quatTrack('RightForearm', t2, [[-0.75, 0, 0], [-0.75, 0, 0], [-0.75, 0, 0]]),
    ]),

    computer_working: new THREE.AnimationClip('computer_working', 2, [
      posTrack('Hips', t2, [sitHip, sitHip, sitHip]),
      quatTrack('LeftThigh', t2, [[-1.48, 0, 0.05], [-1.48, 0, 0.05], [-1.48, 0, 0.05]]),
      quatTrack('RightThigh', t2, [[-1.48, 0, -0.05], [-1.48, 0, -0.05], [-1.48, 0, -0.05]]),
      quatTrack('LeftShin', t2, [[1.48, 0, 0], [1.48, 0, 0], [1.48, 0, 0]]),
      quatTrack('RightShin', t2, [[1.48, 0, 0], [1.48, 0, 0], [1.48, 0, 0]]),
      quatTrack('Chest', t2, [[0.14, 0, 0], [0.16, 0, 0], [0.14, 0, 0]]),
      quatTrack('Head', t2, [[0.18, -0.04, 0], [0.22, 0.04, 0], [0.18, -0.04, 0]]),
      quatTrack('LeftUpperArm', t4, [
        [-0.55, 0.1, -0.08],
        [-0.6, 0.1, -0.08],
        [-0.55, 0.1, -0.08],
        [-0.62, 0.1, -0.08],
        [-0.55, 0.1, -0.08],
      ]),
      quatTrack('RightUpperArm', t4, [
        [-0.58, -0.1, 0.08],
        [-0.52, -0.1, 0.08],
        [-0.6, -0.1, 0.08],
        [-0.54, -0.1, 0.08],
        [-0.58, -0.1, 0.08],
      ]),
      quatTrack('LeftForearm', t4, [
        [-0.95, 0, 0],
        [-1.08, 0, 0],
        [-0.92, 0, 0],
        [-1.05, 0, 0],
        [-0.95, 0, 0],
      ]),
      quatTrack('RightForearm', t4, [
        [-1.05, 0, 0],
        [-0.92, 0, 0],
        [-1.08, 0, 0],
        [-0.95, 0, 0],
        [-1.05, 0, 0],
      ]),
    ]),

    machine_operating: new THREE.AnimationClip('machine_operating', 2, [
      posTrack('Hips', t2, [standHip, standHip, standHip]),
      quatTrack('Chest', t2, [[0.08, -0.04, 0], [0.12, 0.04, 0], [0.08, -0.04, 0]]),
      quatTrack('Head', t2, [[0.12, -0.06, 0], [0.16, 0.06, 0], [0.12, -0.06, 0]]),
      quatTrack('RightUpperArm', t4, [
        [-0.65, -0.1, 0.08],
        [-0.85, -0.12, 0.08],
        [-0.7, -0.05, 0.08],
        [-0.82, -0.1, 0.08],
        [-0.65, -0.1, 0.08],
      ]),
      quatTrack('RightForearm', t4, [
        [-0.75, 0, 0],
        [-0.55, 0, 0],
        [-0.82, 0, 0],
        [-0.62, 0, 0],
        [-0.75, 0, 0],
      ]),
      quatTrack('LeftUpperArm', t2, [[-0.45, 0.12, -0.08], [-0.52, 0.12, -0.08], [-0.45, 0.12, -0.08]]),
      quatTrack('LeftForearm', t2, [[-0.8, 0, 0], [-0.72, 0, 0], [-0.8, 0, 0]]),
      quatTrack('LeftThigh', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      quatTrack('RightThigh', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      quatTrack('LeftShin', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
      quatTrack('RightShin', t2, [[0, 0, 0], [0, 0, 0], [0, 0, 0]]),
    ]),

    presenting: new THREE.AnimationClip('presenting', 2, [
      posTrack('Hips', t2, [standHip, standHip, standHip]),
      quatTrack('Chest', t2, [[0, -0.1, 0], [0, 0.1, 0], [0, -0.1, 0]]),
      quatTrack('Head', t2, [[-0.04, -0.14, 0], [-0.02, 0.14, 0], [-0.04, -0.14, 0]]),
      quatTrack('RightUpperArm', t4, [
        [-0.55, -0.25, 0.35],
        [-0.85, -0.35, 0.5],
        [-0.65, -0.2, 0.38],
        [-0.9, -0.3, 0.45],
        [-0.55, -0.25, 0.35],
      ]),
      quatTrack('RightForearm', t4, [
        [-0.6, 0, 0],
        [-0.35, 0, 0],
        [-0.55, 0, 0],
        [-0.4, 0, 0],
        [-0.6, 0, 0],
      ]),
      quatTrack('LeftUpperArm', t2, [[-0.2, 0.1, -0.12], [-0.35, 0.15, -0.18], [-0.2, 0.1, -0.12]]),
      quatTrack('LeftForearm', t2, [[-0.5, 0, 0], [-0.65, 0, 0], [-0.5, 0, 0]]),
    ]),

    observing: new THREE.AnimationClip('observing', 2, [
      posTrack('Hips', t2, [standHip, standHip, standHip]),
      quatTrack('Head', t2, [[0.05, -0.22, 0], [0.05, 0.22, 0], [0.05, -0.22, 0]]),
      quatTrack('LeftUpperArm', t2, [[0.15, 0, -0.08], [0.15, 0, -0.08], [0.15, 0, -0.08]]),
      quatTrack('RightUpperArm', t2, [[0.15, 0, 0.08], [0.15, 0, 0.08], [0.15, 0, 0.08]]),
      quatTrack('LeftForearm', t2, [[-0.45, 0, 0], [-0.45, 0, 0], [-0.45, 0, 0]]),
      quatTrack('RightForearm', t2, [[-0.45, 0, 0], [-0.45, 0, 0], [-0.45, 0, 0]]),
    ]),

    discussing: new THREE.AnimationClip('discussing', 2, [
      posTrack('Hips', t2, [standHip, standHip, standHip]),
      quatTrack('Head', t4, [[0, 0, 0], [0.08, -0.1, 0], [0, 0.1, 0], [0.06, 0, 0], [0, 0, 0]]),
      quatTrack('LeftUpperArm', t4, [
        [-0.4, 0.15, -0.18],
        [-0.6, 0.2, -0.22],
        [-0.42, 0.1, -0.15],
        [-0.55, 0.18, -0.2],
        [-0.4, 0.15, -0.18],
      ]),
      quatTrack('RightUpperArm', t4, [
        [-0.45, -0.15, 0.18],
        [-0.38, -0.1, 0.14],
        [-0.65, -0.2, 0.24],
        [-0.45, -0.15, 0.18],
        [-0.45, -0.15, 0.18],
      ]),
      quatTrack('LeftForearm', t2, [[-0.85, 0, 0], [-0.7, 0, 0], [-0.85, 0, 0]]),
      quatTrack('RightForearm', t2, [[-0.7, 0, 0], [-0.9, 0, 0], [-0.7, 0, 0]]),
    ]),

    inspecting: new THREE.AnimationClip('inspecting', 2, [
      posTrack('Hips', t2, [standHip, [0, 0.88, 0], standHip]),
      quatTrack('Chest', t2, [[0.22, 0, 0], [0.28, 0.06, 0], [0.22, 0, 0]]),
      quatTrack('Head', t2, [[0.2, -0.08, 0], [0.24, 0.08, 0], [0.2, -0.08, 0]]),
      quatTrack('RightUpperArm', t2, [[-0.6, -0.1, 0.1], [-0.75, -0.15, 0.12], [-0.6, -0.1, 0.1]]),
      quatTrack('RightForearm', t2, [[-0.6, 0, 0], [-0.45, 0, 0], [-0.6, 0, 0]]),
      quatTrack('LeftUpperArm', t2, [[-0.3, 0.08, -0.1], [-0.35, 0.08, -0.1], [-0.3, 0.08, -0.1]]),
    ]),
  };

  return cachedClips;
}
