import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, TransformControls, useGLTF } from '@react-three/drei';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type {
  HumanInstance,
  LabObject,
  MemberProfile,
  TransformMode,
} from '../../types/lab';
import { degToRad, mToMm, mmToM, radToDeg, snapMm } from '../../utils/units';
import { useLabStore } from '../../store/useLabStore';
import {
  getBehaviorDefinition,
  getSharedHumanAnimationClips,
  resolveBehaviorForTarget,
} from '../../human/behaviorRegistry';
import {
  bindClipToSkeleton,
  isRocketboxModel,
  loadRocketboxClip,
  ROCKETBOX_ANIMATION_URLS,
} from '../../modules/human/human.registry';

const cachedClothingMaterials = new Map<string, THREE.MeshStandardMaterial>();

function getCachedClothingMaterial(
  role: 'shirt' | 'trousers' | 'shoes',
  hex: string
): THREE.MeshStandardMaterial {
  const norm = /^#[0-9A-Fa-f]{6}$/.test(hex) ? hex.toUpperCase() : '#FFFFFF';
  const key = `${role}|${norm}`;
  let mat = cachedClothingMaterials.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(norm),
      roughness: role === 'shoes' ? 0.52 : 0.74,
      metalness: role === 'shoes' ? 0.12 : 0.03,
    });
    cachedClothingMaterials.set(key, mat);
  }
  return mat;
}

function SkinnedHumanBody({
  instance,
  member,
  targetObj,
  liveMode,
}: {
  instance: HumanInstance;
  member: MemberProfile;
  targetObj: LabObject | null;
  liveMode: boolean;
}) {
  const embeddedAssets = useLabStore((s) => s.embeddedAssets);
  const assetPath =
    member.characterAsset || '/assets/humans/models/business-male-02/business-male-02.glb';
  const resolvedPath = embeddedAssets[assetPath] || assetPath;
  const gltf = useGLTF(resolvedPath, false, true);

  const actorRootRef = useRef<THREE.Group>(null);
  const activeActionRef = useRef<THREE.AnimationAction | null>(null);
  const walkProgressRef = useRef(0);

  const { clonedScene, rocketbox, rawHeightM, minYM } = useMemo(() => {
    const clone = cloneSkeleton(gltf.scene) as THREE.Group;
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    clone.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const isRb = isRocketboxModel(clone);
    return {
      clonedScene: clone,
      rocketbox: isRb,
      rawHeightM: size.y > 0.2 ? size.y : 1.75,
      minYM: Number.isFinite(box.min.y) ? box.min.y : 0,
    };
  }, [gltf.scene]);

  // Apply per-member custom face texture on Rocketbox *_head material (and clothing colors on 19-bone)
  useEffect(() => {
    if (rocketbox) {
      const faceUrl = member.faceTexture ?? '';
      const isCustomFace =
        faceUrl.startsWith('data:image/') ||
        faceUrl.startsWith('/') ||
        faceUrl.startsWith('http');

      if (!isCustomFace) return;

      let disposed = false;
      const texLoader = new THREE.TextureLoader();
      texLoader.load(faceUrl, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.flipY = false;
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;

        clonedScene.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;
          const mesh = child as THREE.Mesh;
          if (Array.isArray(mesh.material)) {
            mesh.material = mesh.material.map((m) => {
              if (m.name && m.name.endsWith('_head')) {
                const clonedMat = m.clone() as THREE.MeshStandardMaterial;
                clonedMat.map = tex;
                clonedMat.needsUpdate = true;
                return clonedMat;
              }
              return m;
            });
          } else if (mesh.material && mesh.material.name?.endsWith('_head')) {
            const clonedMat = mesh.material.clone() as THREE.MeshStandardMaterial;
            clonedMat.map = tex;
            clonedMat.needsUpdate = true;
            mesh.material = clonedMat;
          }
        });
      });

      return () => {
        disposed = true;
      };
    }

    const shirtMat = getCachedClothingMaterial('shirt', member.shirtColor);
    const trousersMat = getCachedClothingMaterial('trousers', member.trousersColor);
    const shoeMat = getCachedClothingMaterial('shoes', member.shoeColor);

    clonedScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const origName = (mesh.material as THREE.Material | undefined)?.name || '';
        if (origName === 'HumanShirt') mesh.material = shirtMat;
        else if (origName === 'HumanTrousers') mesh.material = trousersMat;
        else if (origName === 'HumanShoes') mesh.material = shoeMat;
      }
    });
  }, [clonedScene, rocketbox, member.faceTexture, member.shirtColor, member.trousersColor, member.shoeColor]);

  // AnimationMixer & Clips
  const mixer = useMemo(() => new THREE.AnimationMixer(clonedScene), [clonedScene]);
  const legacyClips = useMemo(() => getSharedHumanAnimationClips(), []);

  const behaviorDef = useMemo(
    () => resolveBehaviorForTarget(instance.behaviorId, targetObj),
    [instance.behaviorId, targetObj]
  );

  // Cross-fade when behavior changes
  useEffect(() => {
    let cancelled = false;

    const playClip = (clip: THREE.AnimationClip) => {
      if (cancelled) return;
      const nextAction = mixer.clipAction(clip);
      const prevAction = activeActionRef.current;

      if (prevAction && prevAction !== nextAction) {
        nextAction.reset();
        nextAction.setLoop(behaviorDef.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
        nextAction.play();
        nextAction.crossFadeFrom(prevAction, behaviorDef.transitionDuration, true);
      } else {
        nextAction.reset();
        nextAction.setLoop(behaviorDef.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
        nextAction.play();
      }
      activeActionRef.current = nextAction;
      mixer.setTime(0.25);
      mixer.update(0);
    };

    if (rocketbox) {
      const animUrl =
        ROCKETBOX_ANIMATION_URLS[behaviorDef.behaviorId] || ROCKETBOX_ANIMATION_URLS.standing;
      loadRocketboxClip(animUrl).then((rawClip) => {
        if (!rawClip || cancelled) return;
        const boundClip = bindClipToSkeleton(rawClip, clonedScene);
        playClip(boundClip);
      });
    } else {
      const clip = legacyClips[behaviorDef.behaviorId] || legacyClips.standing;
      playClip(clip);
    }

    return () => {
      cancelled = true;
    };
  }, [mixer, clonedScene, rocketbox, legacyClips, behaviorDef]);

  useEffect(() => {
    return () => {
      mixer.stopAllAction();
    };
  }, [mixer]);

  const shouldAnimate = liveMode && instance.animationEnabled;

  useFrame((_, delta) => {
    if (shouldAnimate) {
      const speed = (instance.animationSpeed || 1) * (behaviorDef.playbackSpeed || 1);
      mixer.update(delta * speed);
    }

    // Waypoint walking patrol when behavior === 'walking' and Live Demo is ON
    if (actorRootRef.current) {
      if (shouldAnimate && behaviorDef.behaviorId === 'walking') {
        const pts =
          instance.waypointsMm && instance.waypointsMm.length >= 2
            ? instance.waypointsMm.map((p) => ({
                x: mmToM(p.x - instance.position.x),
                z: mmToM(p.z - instance.position.z),
              }))
            : [
                { x: 0, z: 0 },
                { x: 0, z: 1.1 },
                { x: 0.7, z: 1.1 },
                { x: 0.7, z: 0 },
              ];
        walkProgressRef.current = (walkProgressRef.current + delta * 0.35 * (instance.animationSpeed || 1)) % pts.length;
        const idx = Math.floor(walkProgressRef.current);
        const frac = walkProgressRef.current - idx;
        const a = pts[idx];
        const b = pts[(idx + 1) % pts.length];
        actorRootRef.current.position.set(
          THREE.MathUtils.lerp(a.x, b.x, frac),
          0,
          THREE.MathUtils.lerp(a.z, b.z, frac)
        );
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        if (Math.hypot(dx, dz) > 0.01) {
          actorRootRef.current.rotation.y = Math.atan2(dx, dz);
        }
      } else {
        actorRootRef.current.position.set(0, 0, 0);
        actorRootRef.current.rotation.y = 0;
      }
    }
  });

  const targetHeightM = mmToM(member.height || (rocketbox ? 1820 : 1700));
  const uniformScale = targetHeightM / rawHeightM;
  const scaleX = rocketbox ? uniformScale : mmToM(member.bodyWidth || 460) / 0.46;
  const scaleY = rocketbox ? uniformScale : targetHeightM / 1.7178;
  const scaleZ = rocketbox ? uniformScale : mmToM(member.bodyDepth || 280) / 0.28;
  const groundOffsetY = rocketbox ? -minYM * scaleY : 0;

  return (
    <group ref={actorRootRef}>
      <primitive object={clonedScene} position={[0, groundOffsetY, 0]} scale={[scaleX, scaleY, scaleZ]} />
    </group>
  );
}

interface HumanInstanceMeshProps {
  instance: HumanInstance;
  member: MemberProfile;
  targetObj: LabObject | null;
  selected: boolean;
  viewerMode: boolean;
  liveMode: boolean;
  transformMode: TransformMode;
  snapEnabled: boolean;
  snapStepMm: number;
  showLabels: boolean;
  onSelect: (id: string) => void;
  onContextMenu: (id: string, clientX: number, clientY: number) => void;
  onTransformStart: () => void;
  onUpdateHuman: (id: string, patch: Partial<HumanInstance>, pushHistory?: boolean) => void;
  onDraggingChange: (dragging: boolean) => void;
}

export function HumanInstanceMesh({
  instance,
  member,
  targetObj,
  selected,
  viewerMode,
  liveMode,
  transformMode,
  snapEnabled,
  snapStepMm,
  showLabels,
  onSelect,
  onContextMenu,
  onTransformStart,
  onUpdateHuman,
  onDraggingChange,
}: HumanInstanceMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(
      mmToM(instance.position.x),
      mmToM(instance.position.y),
      mmToM(instance.position.z)
    );
    groupRef.current.rotation.set(
      degToRad(instance.rotation.x),
      degToRad(instance.rotation.y),
      degToRad(instance.rotation.z)
    );
  }, [
    instance.position.x,
    instance.position.y,
    instance.position.z,
    instance.rotation.x,
    instance.rotation.y,
    instance.rotation.z,
  ]);

  if (!instance.visible) return null;

  const h = mmToM(member.height || 1700);
  const w = mmToM(member.bodyWidth || 460);
  const d = mmToM(member.bodyDepth || 280);
  const showGizmo =
    !viewerMode &&
    selected &&
    !instance.positionLocked &&
    (transformMode === 'translate' || transformMode === 'rotate');

  const behaviorDef = getBehaviorDefinition(instance.behaviorId);

  return (
    <>
      <group
        ref={groupRef}
        position={[
          mmToM(instance.position.x),
          mmToM(instance.position.y),
          mmToM(instance.position.z),
        ]}
        rotation={[
          degToRad(instance.rotation.x),
          degToRad(instance.rotation.y),
          degToRad(instance.rotation.z),
        ]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(instance.instanceId);
        }}
        onContextMenu={(e) => {
          if (viewerMode) return;
          e.stopPropagation();
          e.nativeEvent.preventDefault();
          onSelect(instance.instanceId);
          onContextMenu(instance.instanceId, e.nativeEvent.clientX, e.nativeEvent.clientY);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <Suspense
          fallback={
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[0.18, 0.18, h, 12]} />
              <meshStandardMaterial color={member.shirtColor} wireframe />
            </mesh>
          }
        >
          <SkinnedHumanBody
            instance={instance}
            member={member}
            targetObj={targetObj}
            liveMode={instance.animationEnabled}
          />
        </Suspense>

        {(selected || hovered) && (
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w + 0.06, h + 0.04, d + 0.06]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color={selected ? '#0284c7' : '#38bdf8'} threshold={15} />
          </mesh>
        )}

        {(selected || hovered || showLabels) && (
          <Html position={[0, h + 0.16, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: selected ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.86)',
                border: selected ? '1px solid #0284c7' : '1px solid #38bdf8',
                color: selected ? '#0f172a' : '#f8fafc',
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10,
                fontWeight: 600,
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 6px rgba(15, 23, 42, 0.14)',
              }}
            >
              {instance.instanceId} • {member.fullName} ({behaviorDef.behaviorId})
            </div>
          </Html>
        )}
      </group>

      {showGizmo && groupRef.current && (
        <TransformControls
          object={groupRef.current}
          mode={transformMode}
          size={0.7}
          showX={transformMode === 'translate'}
          showY={transformMode === 'rotate'}
          showZ={transformMode === 'translate'}
          translationSnap={snapEnabled ? mmToM(snapStepMm) : null}
          rotationSnap={snapEnabled ? degToRad(15) : null}
          onMouseDown={() => {
            onDraggingChange(true);
            onTransformStart();
          }}
          onMouseUp={() => {
            onDraggingChange(false);
            if (!groupRef.current) return;
            const pos = groupRef.current.position;
            const rot = groupRef.current.rotation;
            onUpdateHuman(
              instance.instanceId,
              {
                position: {
                  x: snapMm(mToMm(pos.x), snapStepMm, snapEnabled),
                  y: Math.max(0, snapMm(mToMm(pos.y), snapStepMm, snapEnabled)),
                  z: snapMm(mToMm(pos.z), snapStepMm, snapEnabled),
                },
                rotation: {
                  x: 0,
                  y: ((Math.round(radToDeg(rot.y)) % 360) + 360) % 360,
                  z: 0,
                },
              },
              false
            );
          }}
        />
      )}
    </>
  );
}
