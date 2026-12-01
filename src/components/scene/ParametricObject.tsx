import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, TransformControls, useGLTF } from '@react-three/drei';
import type {
  BowlFeederParams,
  DeskMaterialConfig,
  DoubleDoorCabinetParams,
  IntegratedBenchParams,
  LabObject,
  TransformMode,
  VerificationStatus,
} from '../../types/lab';
import { degToRad, mToMm, mmToM, radToDeg, snapMm } from '../../utils/units';
import { useLabStore } from '../../store/useLabStore';
import { computeSmartAlignmentAndSnap } from '../../utils/geometryMath';

interface ParametricObjectProps {
  obj: LabObject;
  selected: boolean;
  transformMode: TransformMode;
  snapEnabled: boolean;
  snapStepMm: number;
  showStatusColors: boolean;
  showLabels: boolean;
  onSelect: (id: string) => void;
  onTransformStart: () => void;
  onTransformCommit: (
    id: string,
    positionMm: { x: number; y: number; z: number },
    rotationDeg: { x: number; y: number; z: number }
  ) => void;
  onDraggingChange: (dragging: boolean) => void;
}

const STATUS_COLORS: Record<VerificationStatus, string> = {
  measured: '#22c55e',
  estimated: '#f59e0b',
  unknown: '#94a3b8',
};

function GlbModelBody({
  modelPath,
  w,
  h,
  d,
  bladeColor,
  bodyColor,
}: {
  modelPath: string;
  w: number;
  h: number;
  d: number;
  bladeColor?: string;
  bodyColor?: string;
}) {
  const embeddedAssets = useLabStore((s) => s.embeddedAssets);
  const resolvedModelPath = embeddedAssets[modelPath] || modelPath;
  const gltf = useGLTF(resolvedModelPath);

  const { clonedScene, scale } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (mesh.material && (bladeColor || bodyColor)) {
          const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          if (srcMat && (srcMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
            const matClone = srcMat.clone() as THREE.MeshStandardMaterial;
            if (matClone.name === 'FanBlades' && bladeColor) {
              matClone.color.set(bladeColor);
            } else if (matClone.name === 'FanBody' && bodyColor) {
              matClone.color.set(bodyColor);
            }
            mesh.material = matClone;
          }
        }
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const sx = size.x > 0.001 ? w / size.x : 1;
    const sy = size.y > 0.001 ? h / size.y : 1;
    const sz = size.z > 0.001 ? d / size.z : 1;
    return { clonedScene: clone, scale: [sx, sy, sz] as [number, number, number] };
  }, [gltf.scene, w, h, d, bladeColor, bodyColor]);

  return <primitive object={clonedScene} scale={scale} />;
}

let cachedRubberwoodTex: THREE.CanvasTexture | null = null;
let cachedRubberwoodMat: THREE.MeshStandardMaterial | null = null;
let cachedLightGreySteelMat: THREE.MeshStandardMaterial | null = null;

function getRubberwoodMaterial(tintHex: string): THREE.MeshStandardMaterial {
  if (!cachedRubberwoodTex && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#D7A563';
      ctx.fillRect(0, 0, 512, 512);

      // Finger-jointed rubberwood staves (16 strips across width)
      const stripCount = 16;
      const stripW = 512 / stripCount;
      const tones = ['#D6A25E', '#DFAF6E', '#CC9650', '#E3B97C', '#D19C58'];

      for (let i = 0; i < stripCount; i++) {
        let y = 0;
        let segIdx = 0;
        while (y < 512) {
          const segLen = 90 + ((i * 53 + segIdx * 71) % 110);
          ctx.fillStyle = tones[(i + segIdx * 2) % tones.length];
          ctx.fillRect(i * stripW, y, stripW, Math.min(segLen, 512 - y));

          // Subtle finger-joint seam
          ctx.fillStyle = 'rgba(110, 68, 25, 0.22)';
          ctx.fillRect(i * stripW, y, stripW, 1.5);

          // Fine longitudinal wood grain fibers
          for (let g = 0; g < 6; g++) {
            const gx = i * stripW + ((g * 7 + segIdx * 3) % Math.max(2, stripW - 2));
            ctx.fillStyle = g % 2 === 0 ? 'rgba(130, 82, 32, 0.14)' : 'rgba(248, 224, 182, 0.12)';
            ctx.fillRect(gx, y + 2, 1, Math.min(segLen - 2, 512 - y));
          }
          y += segLen;
          segIdx++;
        }
        // Vertical stave seam
        ctx.fillStyle = 'rgba(105, 65, 22, 0.18)';
        ctx.fillRect(i * stripW, 0, 1, 512);
      }
    }
    cachedRubberwoodTex = new THREE.CanvasTexture(canvas);
    cachedRubberwoodTex.wrapS = THREE.RepeatWrapping;
    cachedRubberwoodTex.wrapT = THREE.RepeatWrapping;
    cachedRubberwoodTex.colorSpace = THREE.SRGBColorSpace;
  }

  if (!cachedRubberwoodMat) {
    cachedRubberwoodMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(tintHex || '#FFFFFF'),
      map: cachedRubberwoodTex,
      roughness: 0.52,
      metalness: 0.04,
    });
  }
  return cachedRubberwoodMat;
}

function getLightGreySteelMaterial(): THREE.MeshStandardMaterial {
  if (!cachedLightGreySteelMat) {
    cachedLightGreySteelMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#CBD5E1'),
      roughness: 0.42,
      metalness: 0.55,
    });
  }
  return cachedLightGreySteelMat;
}

function LargeWoodenWorktableBody({
  w,
  h,
  d,
  tintColor,
}: {
  w: number;
  h: number;
  d: number;
  tintColor: string;
}) {
  const topThickness = Math.min(0.03, h * 0.15); // 3 cm
  const legSize = 0.05; // 5 x 5 cm square steel legs
  const legHeight = Math.max(0.05, h - topThickness); // 73 cm when h = 76 cm
  const frameSize = 0.04; // 4 x 4 cm supporting frame cross-section
  const inset = 0.08; // ~8 cm from tabletop edges

  const xOff = Math.max(legSize, w / 2 - inset - legSize / 2);
  const zOff = Math.max(legSize, d / 2 - inset - legSize / 2);
  const frameCenterY = legHeight - frameSize / 2;

  const tabletopGeo = useMemo(() => {
    const bevel = 0.004;
    const innerW = Math.max(0.1, w - bevel * 2);
    const innerD = Math.max(0.1, d - bevel * 2);
    const hw = innerW / 2;
    const hd = innerD / 2;
    const r = Math.min(0.025, hw * 0.2, hd * 0.2);

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.005, topThickness - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 10,
    });
    geo.rotateX(Math.PI / 2);
    // Normalize exact bounding box to [w, topThickness, d] with bottom at Y=0, top at Y=topThickness
    geo.computeBoundingBox();
    if (geo.boundingBox) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      geo.boundingBox.getSize(size);
      geo.boundingBox.getCenter(center);
      geo.translate(-center.x, -geo.boundingBox.min.y, -center.z);
      geo.scale(
        size.x > 0.001 ? w / size.x : 1,
        size.y > 0.001 ? topThickness / size.y : 1,
        size.z > 0.001 ? d / size.z : 1
      );
    }
    geo.computeVertexNormals();
    return geo;
  }, [w, d, topThickness]);

  const woodMat = useMemo(() => getRubberwoodMaterial(tintColor), [tintColor]);
  const steelMat = useMemo(() => getLightGreySteelMaterial(), []);

  const longRailLen = Math.max(0.05, zOff * 2 - legSize);
  const shortRailLen = Math.max(0.05, xOff * 2 - legSize);

  return (
    <group>
      {/* Rounded & Beveled Honey Rubberwood Tabletop: bottom at legHeight, top at exact Y = h (76 cm) */}
      <mesh
        geometry={tabletopGeo}
        material={woodMat}
        position={[0, legHeight, 0]}
        castShadow
        receiveShadow
      />

      {/* 4 Square Steel Legs (5 x 5 x 73 cm), resting at Y = 0 */}
      {[
        [-xOff, legHeight / 2, -zOff],
        [xOff, legHeight / 2, -zOff],
        [-xOff, legHeight / 2, zOff],
        [xOff, legHeight / 2, zOff],
      ].map((pos, idx) => (
        <mesh
          key={`leg-${idx}`}
          material={steelMat}
          position={pos as [number, number, number]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[legSize, legHeight, legSize]} />
          <Edges color="#94A3B8" threshold={15} />
        </mesh>
      ))}

      {/* Supporting Steel Apron Frame (4 x 4 cm cross-section) directly under tabletop */}
      {/* Two long side rails */}
      {[-xOff, xOff].map((rx, idx) => (
        <mesh
          key={`long-rail-${idx}`}
          material={steelMat}
          position={[rx, frameCenterY, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[frameSize, frameSize, longRailLen]} />
        </mesh>
      ))}
      {/* Two end rails + center cross-brace */}
      {[-zOff, 0, zOff].map((rz, idx) => (
        <mesh
          key={`short-rail-${idx}`}
          material={steelMat}
          position={[0, frameCenterY, rz]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[shortRailLen, frameSize, frameSize]} />
        </mesh>
      ))}
    </group>
  );
}

function SteelWorkbenchBody({
  w,
  h,
  d,
  frameColor,
}: {
  w: number;
  h: number;
  d: number;
  frameColor: string;
}) {
  const topThickness = Math.min(0.035, h * 0.06);
  const casterH = Math.min(0.085, h * 0.12);
  const wheelR = casterH * 0.38;
  const wheelW = 0.024;
  const tubeSize = Math.min(0.05, Math.min(w, d) * 0.06);
  const inset = Math.min(0.035, Math.min(w, d) * 0.05);

  const legHeight = Math.max(0.1, h - topThickness - casterH);
  const legCenterY = casterH + legHeight / 2;
  const xOff = Math.max(tubeSize, w / 2 - inset - tubeSize / 2);
  const zOff = Math.max(tubeSize, d / 2 - inset - tubeSize / 2);

  const upperRailY = h - topThickness - tubeSize / 2;
  const lowerRailY = casterH + Math.max(0.11, legHeight * 0.18);
  const longRailLen = Math.max(0.05, 2 * xOff - tubeSize);
  const shortRailLen = Math.max(0.05, 2 * zOff - tubeSize);

  const shelfThick = 0.02;
  const shelfW = Math.max(0.08, 2 * xOff - tubeSize * 0.6);
  const shelfD = Math.max(0.08, 2 * zOff - tubeSize * 0.6);
  const shelfY = lowerRailY + tubeSize / 2 - shelfThick / 2;

  const tabletopColor = '#B8BDC0';
  const wheelColor = '#45494C';
  const blueFrame = frameColor || '#0869C8';

  return (
    <group>
      {/* Metal Tabletop (top at Y = h = 870 mm) */}
      <mesh position={[0, h - topThickness / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, topThickness, d]} />
        <meshStandardMaterial color={tabletopColor} roughness={0.38} metalness={0.55} />
        <Edges color="#94A3B8" threshold={15} />
      </mesh>

      {/* 4 Rectangular Steel Tube Legs */}
      {[
        [-xOff, legCenterY, -zOff],
        [xOff, legCenterY, -zOff],
        [-xOff, legCenterY, zOff],
        [xOff, legCenterY, zOff],
      ].map((pos, idx) => (
        <mesh key={`wb-leg-${idx}`} position={pos as [number, number, number]} castShadow receiveShadow>
          <boxGeometry args={[tubeSize, legHeight, tubeSize]} />
          <meshStandardMaterial color={blueFrame} roughness={0.42} metalness={0.45} />
        </mesh>
      ))}

      {/* Upper & Lower Rectangular Steel Frame Rails */}
      {[upperRailY, lowerRailY].map((ry, rIdx) => (
        <group key={`wb-frame-${rIdx}`}>
          {[-zOff, zOff].map((rz, idx) => (
            <mesh key={`long-${rIdx}-${idx}`} position={[0, ry, rz]} castShadow receiveShadow>
              <boxGeometry args={[longRailLen, tubeSize, tubeSize]} />
              <meshStandardMaterial color={blueFrame} roughness={0.42} metalness={0.45} />
            </mesh>
          ))}
          {[-xOff, xOff].map((rx, idx) => (
            <mesh key={`short-${rIdx}-${idx}`} position={[rx, ry, 0]} castShadow receiveShadow>
              <boxGeometry args={[tubeSize, tubeSize, shortRailLen]} />
              <meshStandardMaterial color={blueFrame} roughness={0.42} metalness={0.45} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Lower Tool Shelf (leaves open space underneath tabletop) */}
      <mesh position={[0, shelfY, 0]} castShadow receiveShadow>
        <boxGeometry args={[shelfW, shelfThick, shelfD]} />
        <meshStandardMaterial color={tabletopColor} roughness={0.45} metalness={0.48} />
        <Edges color="#94A3B8" threshold={15} />
      </mesh>

      {/* 4 Caster Wheels at Bottom of Legs */}
      {[
        [-xOff, -zOff],
        [xOff, -zOff],
        [-xOff, zOff],
        [xOff, zOff],
      ].map(([cx, cz], idx) => (
        <group key={`wb-caster-${idx}`} position={[cx, 0, cz]}>
          {/* Caster mounting plate & fork */}
          <mesh position={[0, casterH - 0.012, 0]} castShadow receiveShadow>
            <boxGeometry args={[tubeSize * 0.9, 0.024, tubeSize * 0.9]} />
            <meshStandardMaterial color={wheelColor} roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, wheelR + (casterH - wheelR * 2) * 0.4, 0]} castShadow receiveShadow>
            <boxGeometry args={[wheelW * 1.4, Math.max(0.015, casterH - wheelR * 1.6), wheelR * 1.1]} />
            <meshStandardMaterial color={wheelColor} roughness={0.5} metalness={0.6} />
          </mesh>
          {/* Wheel cylinder */}
          <mesh position={[0, wheelR, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[wheelR, wheelR, wheelW, 16]} />
            <meshStandardMaterial color={wheelColor} roughness={0.65} metalness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

const cachedDeskMaterials = new Map<string, THREE.MeshStandardMaterial>();

function getSubtleWoodGrainTexture(): THREE.CanvasTexture | null {
  if (!cachedRubberwoodTex && typeof document !== 'undefined') {
    getRubberwoodMaterial('#FFFFFF');
  }
  return cachedRubberwoodTex;
}

function getCachedDeskMaterial(
  colorHex: string,
  useWoodGrain: boolean,
  roughness: number,
  metalness: number
): THREE.MeshStandardMaterial {
  const normalizedHex = /^#[0-9A-Fa-f]{6}$/.test(colorHex) ? colorHex.toUpperCase() : '#D5D8DC';
  const key = `${normalizedHex}|${useWoodGrain ? 'wood' : 'plain'}|${roughness}|${metalness}`;
  let mat = cachedDeskMaterials.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(normalizedHex),
      map: useWoodGrain ? getSubtleWoodGrainTexture() : null,
      roughness,
      metalness,
    });
    cachedDeskMaterials.set(key, mat);
  }
  return mat;
}

function ParametricDeskBody({
  w,
  h,
  d,
  materials,
  overrideColor,
}: {
  w: number;
  h: number;
  d: number;
  materials?: DeskMaterialConfig;
  overrideColor?: string;
}) {
  const topT = Math.min(0.025, h * 0.25); // 25 mm tabletop
  const panelT = Math.min(0.018, w * 0.08, d * 0.08); // 18 mm side & modesty panels
  const sideH = Math.max(0.05, h - topT); // 725 mm when h = 750 mm
  const sideD = Math.max(0.05, d - 0.02); // 10 mm front/back overhang
  const modestyW = Math.max(0.05, w - 2 * panelT);
  const modestyH = Math.min(0.45, Math.max(0.05, sideH - 0.05)); // ~450 mm
  const modestyZ = -(d / 2 - 0.05);

  const tabletopColor = overrideColor || materials?.tabletopColor || '#D9B477';
  const sideColor = overrideColor || materials?.sidePanelColor || '#CBA66D';
  const modestyColor = overrideColor || materials?.modestyPanelColor || sideColor;

  const tabletopMat = useMemo(
    () => getCachedDeskMaterial(tabletopColor, false, 0.55, 0),
    [tabletopColor]
  );
  const sideMat = useMemo(
    () => getCachedDeskMaterial(sideColor, false, 0.58, 0),
    [sideColor]
  );
  const modestyMat = useMemo(
    () => getCachedDeskMaterial(modestyColor, false, 0.58, 0),
    [modestyColor]
  );

  const tabletopGeo = useMemo(() => {
    const bevel = 0.0025;
    const hw = Math.max(0.04, w / 2 - bevel);
    const hd = Math.max(0.04, d / 2 - bevel);
    const r = Math.min(0.006, hw * 0.1, hd * 0.1);

    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.004, topT - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    geo.rotateX(Math.PI / 2);
    geo.computeBoundingBox();
    if (geo.boundingBox) {
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      geo.boundingBox.getSize(size);
      geo.boundingBox.getCenter(center);
      geo.translate(-center.x, -geo.boundingBox.min.y, -center.z);
      geo.scale(
        size.x > 0.001 ? w / size.x : 1,
        size.y > 0.001 ? topT / size.y : 1,
        size.z > 0.001 ? d / size.z : 1
      );
    }
    geo.computeVertexNormals();
    return geo;
  }, [w, d, topT]);

  const xSide = w / 2 - panelT / 2;

  return (
    <group>
      {/* Rectangular beveled tabletop (25 mm thick, top at exact Y = h) */}
      <mesh geometry={tabletopGeo} material={tabletopMat} position={[0, sideH, 0]} castShadow receiveShadow>
        <Edges color="#64748B" threshold={18} />
      </mesh>

      {/* Left & Right Solid Side Panels (18 mm thick, resting at Y = 0) */}
      {[-xSide, xSide].map((sx, idx) => (
        <mesh
          key={`side-${idx}`}
          material={sideMat}
          position={[sx, sideH / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[panelT, sideH, sideD]} />
          <Edges color="#64748B" threshold={18} />
        </mesh>
      ))}

      {/* Front Modesty Panel (18 mm thick, ~450 mm high, open legroom) */}
      <mesh
        material={modestyMat}
        position={[0, sideH - modestyH / 2, modestyZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[modestyW, modestyH, panelT]} />
        <Edges color="#64748B" threshold={18} />
      </mesh>
    </group>
  );
}

function IntegratedDeskBenchBody({
  w,
  h,
  d,
  params,
  woodColor,
}: {
  w: number;
  h: number;
  d: number;
  params?: IntegratedBenchParams;
  woodColor: string;
}) {
  const woodT = Math.max(0.012, Math.min(0.05, mmToM(params?.woodThicknessMm ?? 25)));
  const benchH = Math.max(0.18, Math.min(h - woodT - 0.08, mmToM(params?.benchHeightMm ?? 450)));
  const benchD = Math.max(0.14, Math.min(d * 0.48, mmToM(params?.benchDepthMm ?? 250)));

  const gapZ = Math.min(0.12, Math.max(0.05, d * 0.14));
  const deskD = Math.max(0.22, d - benchD - gapZ);
  const deskZ = -d / 2 + deskD / 2;
  const benchZ = d / 2 - benchD / 2;

  const tube = 0.036; // 36 x 36 mm constant steel section
  const xInset = Math.min(0.08, w * 0.1);
  const xEnd = Math.max(tube, w / 2 - xInset);
  const frameStations = w >= 1.5 ? [-xEnd, 0, xEnd] : [-xEnd, xEnd];

  const deskLegH = Math.max(0.08, h - woodT);
  const benchLegH = Math.max(0.08, benchH - woodT);
  const deskRearZ = deskZ - deskD / 2 + tube / 2 + 0.015;
  const deskFrontZ = deskZ + deskD / 2 - tube / 2 - 0.015;
  const runnerLen = Math.max(0.1, benchZ + tube / 2 - (deskRearZ - tube / 2));
  const runnerCenterZ = (deskRearZ + benchZ) / 2;

  const shelfDrop = Math.min(0.14, Math.max(0.07, deskLegH * 0.22));
  const shelfY = h - woodT - shelfDrop;
  const shelfThick = woodT * 0.8;

  const woodMat = useMemo(
    () => getCachedDeskMaterial(woodColor || '#D9B477', false, 0.55, 0),
    [woodColor]
  );
  const steelMat = useMemo(
    () => getCachedDeskMaterial('#94A3B8', false, 0.36, 0.65),
    []
  );

  const spanX = Math.max(0.05, xEnd * 2 - tube);
  const deskCrossLen = Math.max(0.05, deskFrontZ - deskRearZ - tube);

  return (
    <group>
      {/* Wooden Desk Tabletop (top at exact Y = h) */}
      <mesh
        material={woodMat}
        position={[0, h - woodT / 2, deskZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w, woodT, deskD]} />
        <Edges color="#8C6D3F" threshold={15} />
      </mesh>

      {/* Under-Desk Storage Shelf */}
      <mesh
        material={woodMat}
        position={[0, shelfY, deskZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[Math.max(0.1, w - xInset * 1.4), shelfThick, Math.max(0.1, deskD * 0.84)]} />
        <Edges color="#8C6D3F" threshold={15} />
      </mesh>

      {/* Wooden Bench Seat (top at exact Y = benchH) */}
      <mesh
        material={woodMat}
        position={[0, benchH - woodT / 2, benchZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w, woodT, benchD]} />
        <Edges color="#8C6D3F" threshold={15} />
      </mesh>

      {/* Silver-Grey Steel Frame Stations (desk legs + bench leg + floor runner + cross braces) */}
      {frameStations.map((sx, idx) => (
        <group key={`station-${idx}`} position={[sx, 0, 0]}>
          {/* Desk Rear Leg */}
          <mesh material={steelMat} position={[0, deskLegH / 2, deskRearZ]} castShadow receiveShadow>
            <boxGeometry args={[tube, deskLegH, tube]} />
            <Edges color="#64748B" threshold={15} />
          </mesh>
          {/* Desk Front Leg */}
          <mesh material={steelMat} position={[0, deskLegH / 2, deskFrontZ]} castShadow receiveShadow>
            <boxGeometry args={[tube, deskLegH, tube]} />
            <Edges color="#64748B" threshold={15} />
          </mesh>
          {/* Bench Leg */}
          <mesh material={steelMat} position={[0, benchLegH / 2, benchZ]} castShadow receiveShadow>
            <boxGeometry args={[tube, benchLegH, tube]} />
            <Edges color="#64748B" threshold={15} />
          </mesh>
          {/* Floor-level Connecting Steel Bar (links desk & bench at Y = 0) */}
          <mesh material={steelMat} position={[0, tube / 2, runnerCenterZ]} castShadow receiveShadow>
            <boxGeometry args={[tube, tube, runnerLen]} />
            <Edges color="#64748B" threshold={15} />
          </mesh>
          {/* Cross-braces under desk tabletop & under bench */}
          <mesh material={steelMat} position={[0, h - woodT - tube / 2, deskZ]} castShadow>
            <boxGeometry args={[tube, tube, deskCrossLen]} />
          </mesh>
          <mesh material={steelMat} position={[0, benchH - woodT - tube / 2, benchZ]} castShadow>
            <boxGeometry args={[tube, tube, Math.max(0.06, benchD * 0.8)]} />
          </mesh>
        </group>
      ))}

      {/* Longitudinal Horizontal Steel Stretcher Bars along X */}
      <mesh material={steelMat} position={[0, h - woodT - tube / 2, deskRearZ]} castShadow>
        <boxGeometry args={[spanX, tube, tube]} />
      </mesh>
      <mesh material={steelMat} position={[0, shelfY - shelfThick / 2 - tube / 2, deskZ]} castShadow>
        <boxGeometry args={[spanX, tube, tube]} />
      </mesh>
      <mesh material={steelMat} position={[0, benchH - woodT - tube / 2, benchZ]} castShadow>
        <boxGeometry args={[spanX, tube, tube]} />
      </mesh>
    </group>
  );
}

function ModularCabinetBody({
  w,
  h,
  d,
  drawerCount,
  baseColor,
}: {
  w: number;
  h: number;
  d: number;
  drawerCount?: number;
  baseColor: string;
}) {
  const count = Math.max(1, drawerCount ?? Math.max(1, Math.round(h / 0.33)));
  const moduleH = drawerCount ? 0.33 : h / count;

  const { shellGeo, drawerGeo, handleGeo } = useMemo(() => {
    const sGeo = new THREE.BoxGeometry(w, moduleH, d);
    const dGeo = new THREE.BoxGeometry(w * 0.9, moduleH * 0.86, 0.014);
    const hGeo = new THREE.BoxGeometry(Math.max(0.06, w * 0.34), 0.016, 0.016);
    return { shellGeo: sGeo, drawerGeo: dGeo, handleGeo: hGeo };
  }, [w, moduleH, d]);

  const shellMat = useMemo(
    () => getCachedDeskMaterial(baseColor, false, 0.55, 0.22),
    [baseColor]
  );
  const drawerMat = useMemo(
    () => getCachedDeskMaterial(baseColor, false, 0.5, 0.25),
    [baseColor]
  );
  const handleMat = useMemo(
    () => getCachedDeskMaterial('#475569', false, 0.25, 0.75),
    []
  );

  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const cy = moduleH * (i + 0.5);
        return (
          <group key={i} position={[0, cy, 0]}>
            {/* 330 mm Modular Cabinet Shell */}
            <mesh geometry={shellGeo} material={shellMat} castShadow receiveShadow>
              <Edges color="#64748B" threshold={15} />
            </mesh>
            {/* Front Drawer Face */}
            <mesh
              geometry={drawerGeo}
              material={drawerMat}
              position={[0, 0, d / 2 + 0.008]}
              castShadow
            >
              <Edges color="#78716C" threshold={15} />
            </mesh>
            {/* Metallic Handle */}
            <mesh
              geometry={handleGeo}
              material={handleMat}
              position={[0, moduleH * 0.12, d / 2 + 0.022]}
            />
          </group>
        );
      })}
    </group>
  );
}

function BowlFeederVisionBody({
  params,
  overrideColor,
}: {
  params?: BowlFeederParams;
  overrideColor?: string;
}) {
  const p: BowlFeederParams = params ?? {
    bowlDiameterMm: 330,
    bowlHeightMm: 300,
    standHeightMm: 650,
    armLengthMm: 300,
    standOffsetMm: 350,
    cameraPositionMm: { x: 0, y: 600, z: 0 },
    cameraRotationDeg: { x: -90, y: 0, z: 0 },
    cameraPreset: 'top_down',
    cameraVisible: true,
    trayVisible: true,
  };

  const bowlR = Math.max(0.08, mmToM(p.bowlDiameterMm) / 2);
  const bowlTotalH = Math.max(0.12, mmToM(p.bowlHeightMm));
  const baseH = Math.min(0.11, bowlTotalH * 0.36);
  const hopperH = Math.max(0.06, bowlTotalH - baseH);
  const standH = Math.max(0.2, mmToM(p.standHeightMm));
  const armLen = Math.max(0.1, mmToM(p.armLengthMm));
  const standX = Math.max(bowlR + 0.08, mmToM(p.standOffsetMm));

  const stainlessMat = useMemo(
    () => getCachedDeskMaterial(overrideColor || '#D1D5DB', false, 0.28, 0.82),
    [overrideColor]
  );
  const blackMat = useMemo(
    () => getCachedDeskMaterial('#1E2226', false, 0.55, 0.25),
    []
  );
  const aluMat = useMemo(
    () => getCachedDeskMaterial('#CBD5E1', false, 0.35, 0.72),
    []
  );
  const trayMat = useMemo(
    () => getCachedDeskMaterial('#94A3B8', false, 0.45, 0.5),
    []
  );
  const darkRecessMat = useMemo(
    () => getCachedDeskMaterial('#334155', false, 0.7, 0.3),
    []
  );

  const camPos: [number, number, number] = [
    mmToM(p.cameraPositionMm.x),
    mmToM(p.cameraPositionMm.y),
    mmToM(p.cameraPositionMm.z),
  ];
  const camRot: [number, number, number] = [
    degToRad(p.cameraRotationDeg.x),
    degToRad(p.cameraRotationDeg.y),
    degToRad(p.cameraRotationDeg.z),
  ];

  return (
    <group>
      {/* Black Cylindrical Electromagnetic Vibratory Base (Y = 0..baseH) */}
      <mesh material={blackMat} position={[0, baseH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[bowlR * 0.9, bowlR * 0.96, baseH, 24]} />
      </mesh>

      {/* Stainless Steel Round Vibratory Bowl */}
      <mesh material={stainlessMat} position={[0, baseH + hopperH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[bowlR, bowlR * 0.82, hopperH, 28]} />
      </mesh>
      {/* Recessed Bowl Interior & Simplified Spiral Track */}
      <mesh material={darkRecessMat} position={[0, baseH + hopperH - 0.012, 0]}>
        <cylinderGeometry args={[bowlR * 0.86, bowlR * 0.72, 0.026, 24]} />
      </mesh>
      <mesh
        material={stainlessMat}
        position={[0, baseH + hopperH - 0.008, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <torusGeometry args={[bowlR * 0.62, 0.012, 8, 24, Math.PI * 1.65]} />
      </mesh>

      {/* Aluminum Extrusion Camera Stand */}
      <group position={[standX, 0, 0]}>
        {/* Base Mounting Plate */}
        <mesh material={aluMat} position={[0, 0.01, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 0.02, 0.12]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Vertical Aluminum Extrusion Column (40 x 40 mm) */}
        <mesh material={aluMat} position={[0, standH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.04, standH, 0.04]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Horizontal Camera Arm extending toward Bowl (-X) */}
        <mesh
          material={aluMat}
          position={[-armLen / 2, standH - 0.02, 0]}
          castShadow
        >
          <boxGeometry args={[armLen, 0.036, 0.036]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
      </group>

      {/* Industrial Camera & Cylindrical Lens */}
      {p.cameraVisible && (
        <group position={camPos} rotation={camRot}>
          <mesh material={blackMat} castShadow>
            <boxGeometry args={[0.056, 0.056, 0.075]} />
            <Edges color="#0F172A" threshold={15} />
          </mesh>
          <mesh material={darkRecessMat} position={[0, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.022, 0.04, 16]} />
          </mesh>
        </group>
      )}

      {/* Optional Parts Tray */}
      {p.trayVisible && (
        <group position={[-bowlR - 0.11, 0, 0]}>
          <mesh material={trayMat} position={[0, 0.022, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.044, 0.2]} />
            <Edges color="#475569" threshold={15} />
          </mesh>
          <mesh material={darkRecessMat} position={[0, 0.042, 0]}>
            <boxGeometry args={[0.135, 0.008, 0.175]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function DoubleDoorSteelCabinetBody({
  w,
  h,
  d,
  params,
  baseColor,
}: {
  w: number;
  h: number;
  d: number;
  params?: DoubleDoorCabinetParams;
  baseColor: string;
}) {
  const modules = params?.modules?.length
    ? params.modules
    : [{ leftDoorWidthMm: 450, rightDoorWidthMm: 450 }];

  const totalRawMm = modules.reduce((sum, m) => sum + m.leftDoorWidthMm + m.rightDoorWidthMm, 0);
  const scaleW = totalRawMm > 0 ? w / mmToM(totalRawMm) : 1;

  const plinthH = Math.min(0.05, h * 0.04);
  const bodyH = Math.max(0.1, h - plinthH);

  const cabMat = useMemo(
    () => getCachedDeskMaterial(baseColor || '#D4D3C8', false, 0.52, 0.24),
    [baseColor]
  );
  const plinthMat = useMemo(
    () => getCachedDeskMaterial('#64748B', false, 0.6, 0.4),
    []
  );
  const handleMat = useMemo(
    () => getCachedDeskMaterial('#334155', false, 0.3, 0.75),
    []
  );

  let cursorX = -w / 2;

  return (
    <group>
      {modules.map((mod, idx) => {
        const lw = mmToM(mod.leftDoorWidthMm) * scaleW;
        const rw = mmToM(mod.rightDoorWidthMm) * scaleW;
        const modW = lw + rw;
        const modCenterX = cursorX + modW / 2;
        cursorX += modW;

        const leftDoorCenterX = -modW / 2 + lw / 2;
        const rightDoorCenterX = -modW / 2 + lw + rw / 2;
        const seamX = -modW / 2 + lw;

        return (
          <group key={`dd-mod-${idx}`} position={[modCenterX, 0, 0]}>
            {/* Low Base Plinth */}
            <mesh material={plinthMat} position={[0, plinthH / 2, -0.01]} castShadow receiveShadow>
              <boxGeometry args={[modW * 0.97, plinthH, d * 0.94]} />
            </mesh>
            {/* Standing Rectangular Steel Cabinet Body */}
            <mesh material={cabMat} position={[0, plinthH + bodyH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[modW, bodyH, d]} />
              <Edges color="#64748B" threshold={15} />
            </mesh>
            {/* Left Front Door */}
            <mesh
              material={cabMat}
              position={[leftDoorCenterX, plinthH + bodyH / 2, d / 2 + 0.008]}
              castShadow
            >
              <boxGeometry args={[Math.max(0.04, lw - 0.012), bodyH * 0.95, 0.014]} />
              <Edges color="#78716C" threshold={15} />
            </mesh>
            {/* Right Front Door */}
            <mesh
              material={cabMat}
              position={[rightDoorCenterX, plinthH + bodyH / 2, d / 2 + 0.008]}
              castShadow
            >
              <boxGeometry args={[Math.max(0.04, rw - 0.012), bodyH * 0.95, 0.014]} />
              <Edges color="#78716C" threshold={15} />
            </mesh>
            {/* Two Handles & Door Lock near Center Seam */}
            <mesh material={handleMat} position={[seamX - 0.035, plinthH + bodyH * 0.52, d / 2 + 0.022]}>
              <boxGeometry args={[0.014, Math.min(0.16, bodyH * 0.14), 0.018]} />
            </mesh>
            <mesh material={handleMat} position={[seamX + 0.035, plinthH + bodyH * 0.52, d / 2 + 0.022]}>
              <boxGeometry args={[0.014, Math.min(0.16, bodyH * 0.14), 0.018]} />
            </mesh>
            <mesh
              material={handleMat}
              position={[seamX + 0.035, plinthH + bodyH * 0.52 - 0.11, d / 2 + 0.018]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <cylinderGeometry args={[0.01, 0.01, 0.012, 10]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function DenfordMicromill2000Body({
  w,
  h,
  d,
  shellColor,
}: {
  w: number;
  h: number;
  d: number;
  shellColor: string;
}) {
  const creamMat = useMemo(
    () => getCachedDeskMaterial(shellColor || '#F4F1E8', false, 0.45, 0.12),
    [shellColor]
  );
  const blackMat = useMemo(
    () => getCachedDeskMaterial('#1E2226', false, 0.55, 0.25),
    []
  );
  const interiorMat = useMemo(
    () => getCachedDeskMaterial('#2B3036', false, 0.65, 0.3),
    []
  );
  const metalMat = useMemo(
    () => getCachedDeskMaterial('#BFC5C9', false, 0.3, 0.8),
    []
  );
  const eStopMat = useMemo(
    () => getCachedDeskMaterial('#DC2626', false, 0.35, 0.1),
    []
  );

  const panelH = Math.min(0.18, h * 0.25);
  const upperH = h - panelH;
  const sideThick = 0.032;

  // Slanted front side-cheek profile extruded across width w (simplified light shell)
  const housingGeo = useMemo(() => {
    const topD = d * 0.72;
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(topD / 2, upperH);
    shape.lineTo(-d / 2, upperH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: w,
      bevelEnabled: false,
    });
    // Extrude is along +Z; rotate so profile Z->world Z and extrude depth->world X
    geo.rotateY(Math.PI / 2);
    geo.translate(-w / 2, 0, 0);
    geo.computeVertexNormals();
    return geo;
  }, [w, d, upperH]);

  const slantAngle = Math.atan2(d / 2 - (d * 0.72) / 2, upperH);
  const slantLen = Math.hypot(upperH, d / 2 - (d * 0.72) / 2);
  const slantMidZ = (d / 2 + (d * 0.72) / 2) / 2;

  return (
    <group>
      {/* Black Lower Control Panel Base (Y = 0..panelH) */}
      <mesh material={blackMat} position={[0, panelH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, panelH, d]} />
        <Edges color="#0F172A" threshold={15} />
      </mesh>
      {/* Rotary Control Knobs + Red E-Stop on Lower Front */}
      {[-w * 0.22, -w * 0.1, w * 0.02].map((kx, idx) => (
        <mesh
          key={`knob-${idx}`}
          material={metalMat}
          position={[kx, panelH * 0.55, d / 2 + 0.012]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.016, 0.016, 0.02, 12]} />
        </mesh>
      ))}
      <mesh
        material={eStopMat}
        position={[w * 0.26, panelH * 0.55, d / 2 + 0.016]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.022, 0.022, 0.024, 14]} />
      </mesh>

      {/* Cream-White Slanted Upper Enclosure */}
      <mesh geometry={housingGeo} material={creamMat} position={[0, panelH, 0]} castShadow receiveShadow>
        <Edges color="#94A3B8" threshold={18} />
      </mesh>

      {/* Simplified Machining Chamber + Vertical Spindle & Table inside */}
      <mesh
        material={interiorMat}
        position={[0, panelH + upperH * 0.45, 0.02]}
      >
        <boxGeometry args={[w - sideThick * 2, upperH * 0.72, d * 0.52]} />
      </mesh>
      {/* Internal Machining Table */}
      <mesh material={metalMat} position={[0, panelH + upperH * 0.18, 0.04]}>
        <boxGeometry args={[w * 0.52, 0.032, d * 0.32]} />
      </mesh>
      {/* Internal Vertical Spindle */}
      <mesh material={metalMat} position={[0, panelH + upperH * 0.58, 0.04]}>
        <cylinderGeometry args={[0.036, 0.028, upperH * 0.42, 14]} />
      </mesh>

      {/* Slanted Grey Translucent Viewing Door */}
      <mesh
        position={[0, panelH + upperH * 0.52, slantMidZ + 0.01]}
        rotation={[-slantAngle, 0, 0]}
      >
        <boxGeometry args={[w * 0.82, slantLen * 0.78, 0.01]} />
        <meshStandardMaterial
          color="#64748B"
          transparent
          opacity={0.44}
          roughness={0.14}
          metalness={0.1}
        />
        <Edges color="#334155" threshold={15} />
      </mesh>
    </group>
  );
}

function DenfordMiracPcBody({
  w,
  h,
  d,
  shellColor,
}: {
  w: number;
  h: number;
  d: number;
  shellColor: string;
}) {
  const creamMat = useMemo(
    () => getCachedDeskMaterial(shellColor || '#F4F1E8', false, 0.45, 0.12),
    [shellColor]
  );
  const blackMat = useMemo(
    () => getCachedDeskMaterial('#1E2226', false, 0.55, 0.25),
    []
  );
  const interiorMat = useMemo(
    () => getCachedDeskMaterial('#2B3036', false, 0.65, 0.3),
    []
  );
  const metalMat = useMemo(
    () => getCachedDeskMaterial('#BFC5C9', false, 0.3, 0.8),
    []
  );
  const eStopMat = useMemo(
    () => getCachedDeskMaterial('#DC2626', false, 0.35, 0.1),
    []
  );

  const baseH = Math.min(0.08, h * 0.12);
  const bodyH = h - baseH;
  const ctrlBayW = w * 0.28;
  const doorBayW = w - ctrlBayW;

  return (
    <group>
      {/* Black Base (Y = 0..baseH) */}
      <mesh material={blackMat} position={[0, baseH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, baseH, d]} />
        <Edges color="#0F172A" threshold={15} />
      </mesh>

      {/* Cream-White Lathe Enclosure */}
      <mesh material={creamMat} position={[0, baseH + bodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, bodyH, d]} />
        <Edges color="#94A3B8" threshold={18} />
      </mesh>

      {/* Left Control Bay */}
      <mesh material={blackMat} position={[-w / 2 + ctrlBayW / 2 + 0.02, baseH + bodyH * 0.55, d / 2 + 0.008]}>
        <boxGeometry args={[ctrlBayW * 0.84, bodyH * 0.72, 0.014]} />
        <Edges color="#334155" threshold={15} />
      </mesh>
      {/* Control Screen & Keypad */}
      <mesh material={interiorMat} position={[-w / 2 + ctrlBayW / 2 + 0.02, baseH + bodyH * 0.68, d / 2 + 0.017]}>
        <boxGeometry args={[ctrlBayW * 0.64, bodyH * 0.28, 0.006]} />
      </mesh>

      {/* Right-Side Rectangular Viewing Window (Rounded-style Grey Translucent Glass) */}
      <group position={[w / 2 - doorBayW / 2 - 0.01, baseH + bodyH * 0.56, d / 2]}>
        {/* Dark recessed lathe chamber behind glass */}
        <mesh material={interiorMat} position={[0, 0, -0.02]}>
          <boxGeometry args={[doorBayW * 0.84, bodyH * 0.62, 0.04]} />
        </mesh>
        {/* Horizontal Spindle & Chuck inside */}
        <mesh material={metalMat} position={[-doorBayW * 0.2, 0.02, -0.005]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 0.14, 16]} />
        </mesh>
        {/* Simplified Tool Turret / Post */}
        <mesh material={metalMat} position={[doorBayW * 0.16, -0.02, -0.005]}>
          <boxGeometry args={[0.12, 0.1, 0.08]} />
        </mesh>
        {/* Grey Translucent Viewing Glass */}
        <mesh position={[0, 0, 0.008]}>
          <boxGeometry args={[doorBayW * 0.86, bodyH * 0.64, 0.01]} />
          <meshStandardMaterial
            color="#64748B"
            transparent
            opacity={0.44}
            roughness={0.14}
            metalness={0.1}
          />
          <Edges color="#334155" threshold={15} />
        </mesh>
      </group>

      {/* Emergency Stop Button at Bottom-Right */}
      <mesh
        material={eStopMat}
        position={[w / 2 - 0.075, baseH + 0.075, d / 2 + 0.016]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.022, 0.022, 0.024, 14]} />
      </mesh>
    </group>
  );
}

let cachedTvDashboardTex: THREE.CanvasTexture | null = null;

function getTvDashboardTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedTvDashboardTex) return cachedTvDashboardTex;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Dark UI dashboard background
  const grad = ctx.createLinearGradient(0, 0, 512, 340);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(1, '#1e293b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 340);

  // Header bar
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 512, 42);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('MECHATRONICS LAB — LIVE MONITOR', 18, 27);

  // Left card: CNC Telemetry
  ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.fillRect(18, 60, 228, 125);
  ctx.strokeRect(18, 60, 228, 125);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('CNC M01 • RUNNING', 30, 84);
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(224, 79, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '13px monospace';
  ctx.fillText('Spindle : 12,000 RPM', 30, 114);
  ctx.fillText('Feedrate: 850 mm/min', 30, 138);
  ctx.fillText('Progress: 74%', 30, 162);

  // Progress bar
  ctx.fillStyle = '#334155';
  ctx.fillRect(30, 170, 200, 7);
  ctx.fillStyle = '#22c55e';
  ctx.fillRect(30, 170, 148, 7);

  // Right card: Zone Status
  ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
  ctx.strokeStyle = '#475569';
  ctx.fillRect(264, 60, 230, 125);
  ctx.strokeRect(264, 60, 230, 125);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('FUNCTIONAL ZONES', 278, 84);
  const zones = [
    ['Z01 Workspace', '#0ea5e9'],
    ['Z02 VBF Team', '#10b981'],
    ['Z03 Meeting', '#f59e0b'],
    ['Z04 CNC Team', '#a855f7'],
  ];
  zones.forEach(([label, col], i) => {
    ctx.fillStyle = col;
    ctx.fillRect(278, 100 + i * 20, 10, 10);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px sans-serif';
    ctx.fillText(label, 296, 109 + i * 20);
  });

  // Bottom bar: Floor layout wireframe preview
  ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
  ctx.strokeStyle = '#334155';
  ctx.fillRect(18, 200, 476, 120);
  ctx.strokeRect(18, 200, 476, 120);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  for (let gx = 34; gx < 480; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, 208);
    ctx.lineTo(gx, 312);
    ctx.stroke();
  }
  for (let gy = 212; gy < 312; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(26, gy);
    ctx.lineTo(486, gy);
    ctx.stroke();
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = '12px monospace';
  ctx.fillText('LAB FLOOR: 9850 x 8650 mm • REALTIME 3D PLANNER', 32, 265);

  cachedTvDashboardTex = new THREE.CanvasTexture(canvas);
  cachedTvDashboardTex.colorSpace = THREE.SRGBColorSpace;
  return cachedTvDashboardTex;
}

function OpenFrameCncBody({
  w,
  h,
  d,
  overrideColor,
  liveMode = false,
}: {
  w: number;
  h: number;
  d: number;
  overrideColor?: string;
  liveMode?: boolean;
}) {
  const carriageRef = useRef<THREE.Group>(null);
  const toolRef = useRef<THREE.Mesh>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const creamMat = useMemo(
    () => getCachedDeskMaterial(overrideColor || '#D4C997', false, 0.48, 0.25),
    [overrideColor]
  );
  const silverMat = useMemo(
    () => getCachedDeskMaterial('#BFC5C9', false, 0.28, 0.85),
    []
  );
  const darkMat = useMemo(
    () => getCachedDeskMaterial('#25292D', false, 0.62, 0.25),
    []
  );
  const tableMat = useMemo(
    () => getCachedDeskMaterial('#41474D', false, 0.44, 0.72),
    []
  );

  // Proportions scaled cleanly within [w, h, d] = [1.0, 1.8, 0.9] m
  const footH = Math.min(0.06, h * 0.04);
  const cabH = h * 0.44; // ~0.79 m cabinet height
  const cabY = footH + cabH / 2;
  const cabTopY = footH + cabH;

  const colW = Math.min(0.11, w * 0.12);
  const colD = Math.min(0.14, d * 0.16);
  const colH = h - cabTopY;
  const colX = w / 2 - colW / 2 - 0.03;
  const gantryZ = -d * 0.04;

  const beamH = Math.min(0.12, h * 0.07);
  const beamY = h - beamH * 1.45;
  const beamW = w - colW * 0.5;

  const tableW = w * 0.72;
  const tableD = d * 0.62;
  const tableH = 0.045;
  const tableY = cabTopY + 0.085;

  useFrame((state, delta) => {
    if (!liveMode) return;
    const t = state.clock.elapsedTime;
    if (carriageRef.current) {
      carriageRef.current.position.x = Math.sin(t * 1.4) * (beamW * 0.22);
      carriageRef.current.position.y = beamY - 0.06 + Math.sin(t * 2.8) * 0.018;
    }
    if (toolRef.current) {
      toolRef.current.rotation.y += delta * 18;
    }
    if (beaconMatRef.current) {
      beaconMatRef.current.emissiveIntensity = 0.55 + Math.sin(t * 4) * 0.35;
    }
  });

  return (
    <group>
      {/* 4 Machine Feet / Casters resting at Y = 0 */}
      {[
        [-w * 0.42, footH / 2, -d * 0.4],
        [w * 0.42, footH / 2, -d * 0.4],
        [-w * 0.42, footH / 2, d * 0.4],
        [w * 0.42, footH / 2, d * 0.4],
      ].map((pos, idx) => (
        <mesh
          key={`foot-${idx}`}
          material={darkMat}
          position={pos as [number, number, number]}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[0.035, 0.042, footH, 14]} />
        </mesh>
      ))}

      {/* Cream-Yellow Base Cabinet (#D4C997) */}
      <mesh material={creamMat} position={[0, cabY, 0]} castShadow receiveShadow>
        <boxGeometry args={[w * 0.96, cabH, d * 0.94]} />
        <Edges color="#8C835D" threshold={18} />
      </mesh>

      {/* Two Front Cabinet Doors & Handles */}
      {[-1, 1].map((side) => (
        <group key={`door-${side}`}>
          <mesh
            material={creamMat}
            position={[side * (w * 0.22), cabY, d * 0.475]}
            castShadow
          >
            <boxGeometry args={[w * 0.42, cabH * 0.84, 0.014]} />
            <Edges color="#8C835D" threshold={18} />
          </mesh>
          <mesh
            material={darkMat}
            position={[side * (w * 0.05), cabY + cabH * 0.12, d * 0.49]}
          >
            <boxGeometry args={[0.016, 0.09, 0.018]} />
          </mesh>
        </group>
      ))}

      {/* Black Accordion Bellows Covers on Y-axis Bed */}
      {[-tableD * 0.46, tableD * 0.46].map((bz, idx) => (
        <mesh
          key={`bellow-${idx}`}
          material={darkMat}
          position={[0, cabTopY + 0.035, bz]}
          castShadow
        >
          <boxGeometry args={[tableW * 0.5, 0.06, 0.11]} />
          <Edges color="#111315" threshold={15} />
        </mesh>
      ))}

      {/* Dark Machining Table (#41474D) with Simplified T-Slots */}
      <mesh material={tableMat} position={[0, tableY, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[tableW, tableH, tableD]} />
        <Edges color="#25292D" threshold={15} />
      </mesh>
      {[-tableD * 0.3, -tableD * 0.1, tableD * 0.1, tableD * 0.3].map((sz, idx) => (
        <mesh
          key={`tslot-${idx}`}
          material={darkMat}
          position={[0, tableY + tableH / 2 + 0.002, 0.03 + sz]}
        >
          <boxGeometry args={[tableW * 0.96, 0.004, 0.012]} />
        </mesh>
      ))}

      {/* Simplified Workpiece Vise on Machining Table */}
      <group position={[0, tableY + tableH / 2, 0.03]}>
        <mesh material={tableMat} position={[0, 0.025, 0]} castShadow>
          <boxGeometry args={[0.2, 0.05, 0.14]} />
          <Edges color="#25292D" threshold={15} />
        </mesh>
        <mesh material={silverMat} position={[0, 0.055, -0.035]} castShadow>
          <boxGeometry args={[0.16, 0.03, 0.03]} />
        </mesh>
        <mesh material={silverMat} position={[0, 0.055, 0.035]} castShadow>
          <boxGeometry args={[0.16, 0.03, 0.03]} />
        </mesh>
      </group>

      {/* Open Gantry Vertical Supports (#D4C997) */}
      {[-colX, colX].map((cx, idx) => (
        <mesh
          key={`col-${idx}`}
          material={creamMat}
          position={[cx, cabTopY + colH / 2, gantryZ]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[colW, colH, colD]} />
          <Edges color="#8C835D" threshold={18} />
        </mesh>
      ))}

      {/* Top Gantry Cross-Header & Lower Gantry Beam (#D4C997) */}
      <mesh
        material={creamMat}
        position={[0, h - beamH * 0.45, gantryZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w * 0.96, beamH * 0.9, colD * 0.95]} />
        <Edges color="#8C835D" threshold={18} />
      </mesh>
      <mesh
        material={creamMat}
        position={[0, beamY, gantryZ]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[beamW, beamH, colD * 0.85]} />
        <Edges color="#8C835D" threshold={18} />
      </mesh>

      {/* Two Silver Cylindrical Linear Guide Rods & Horizontal Lead Screw (#BFC5C9) */}
      {[beamY + beamH * 0.25, beamY - beamH * 0.25].map((ry, idx) => (
        <mesh
          key={`rod-${idx}`}
          material={silverMat}
          position={[0, ry, gantryZ + colD * 0.46]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.014, 0.014, beamW * 0.88, 12]} />
        </mesh>
      ))}
      <mesh
        material={silverMat}
        position={[0, beamY, gantryZ + colD * 0.47]}
        rotation={[0, 0, Math.PI / 2]}
      >
        <cylinderGeometry args={[0.011, 0.011, beamW * 0.88, 12]} />
      </mesh>

      {/* Z-Axis Carriage, Vertical Spindle Motor & Cutting Tool */}
      <group ref={carriageRef} position={[0, beamY - 0.06, gantryZ + colD * 0.62]}>
        <mesh material={creamMat} position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.18, 0.34, 0.11]} />
          <Edges color="#8C835D" threshold={15} />
        </mesh>
        {/* Black Z-axis Stepper Motor */}
        <mesh material={darkMat} position={[0, 0.26, 0]} castShadow>
          <boxGeometry args={[0.085, 0.1, 0.085]} />
        </mesh>
        {/* Silver Spindle Body */}
        <mesh material={silverMat} position={[0, -0.05, 0.06]} castShadow>
          <cylinderGeometry args={[0.044, 0.044, 0.24, 16]} />
        </mesh>
        {/* Collet Chuck & Cutting Tool */}
        <mesh material={darkMat} position={[0, -0.19, 0.06]}>
          <cylinderGeometry args={[0.024, 0.018, 0.045, 12]} />
        </mesh>
        <mesh ref={toolRef} material={silverMat} position={[0, -0.245, 0.06]}>
          <cylinderGeometry args={[0.006, 0.004, 0.07, 10]} />
        </mesh>
      </group>

      {/* Running Status Beacon on Gantry */}
      <mesh position={[colX, h + 0.028, gantryZ]}>
        <cylinderGeometry args={[0.02, 0.02, 0.055, 12]} />
        <meshStandardMaterial
          ref={beaconMatRef}
          color={liveMode ? '#22c55e' : '#64748b'}
          emissive={liveMode ? '#16a34a' : '#000000'}
          emissiveIntensity={liveMode ? 0.7 : 0}
        />
      </mesh>

      {/* Black Stepper Motors (X-axis & Y-axis) */}
      <mesh
        material={darkMat}
        position={[w / 2 - 0.03, beamY, gantryZ + colD * 0.35]}
        castShadow
      >
        <boxGeometry args={[0.085, 0.085, 0.085]} />
      </mesh>
      <mesh
        material={darkMat}
        position={[0, cabTopY + 0.06, d * 0.42]}
        castShadow
      >
        <boxGeometry args={[0.085, 0.085, 0.095]} />
      </mesh>

      {/* Black Cable Drag Chain along X-axis Gantry */}
      <mesh
        material={darkMat}
        position={[-w * 0.18, h - beamH * 0.92, gantryZ + colD * 0.4]}
        castShadow
      >
        <boxGeometry args={[w * 0.44, 0.038, 0.048]} />
        <Edges color="#111315" threshold={15} />
      </mesh>
    </group>
  );
}

function AirCompressorBody({
  w,
  h,
  d,
  tankColor,
}: {
  w: number;
  h: number;
  d: number;
  tankColor: string;
}) {
  const tankMat = useMemo(
    () => getCachedDeskMaterial(tankColor || '#C86452', false, 0.42, 0.25),
    [tankColor]
  );
  const darkMetalMat = useMemo(
    () => getCachedDeskMaterial('#24292E', false, 0.55, 0.45),
    []
  );
  const pumpMat = useMemo(
    () => getCachedDeskMaterial('#8E969E', false, 0.42, 0.68),
    []
  );
  const motorMat = useMemo(
    () => getCachedDeskMaterial('#64748B', false, 0.45, 0.55),
    []
  );
  const hoseMat = useMemo(
    () => getCachedDeskMaterial('#EAB308', false, 0.48, 0.05),
    []
  );
  const redCapMat = useMemo(
    () => getCachedDeskMaterial('#DC2626', false, 0.4, 0.1),
    []
  );

  // Horizontal tank & wheel dimensions scaled within [w, h, d]
  const wheelR = Math.min(0.085, h * 0.12);
  const tankR = Math.min(d * 0.38, h * 0.23);
  const tankLen = Math.max(0.3, w * 0.68);
  const tankCenterX = w * 0.06;
  const tankCenterY = wheelR + tankR * 0.92;
  const tankTopY = tankCenterY + tankR;

  const pumpH = Math.max(0.14, h - tankTopY - 0.04);
  const plateY = tankTopY + 0.014;

  // Curved rear push-handle on -X side
  const handleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tankCenterX - tankLen * 0.42, tankCenterY + tankR * 0.4, 0),
      new THREE.Vector3(-w * 0.38, tankCenterY + tankR * 0.85, 0),
      new THREE.Vector3(-w * 0.46, tankTopY + pumpH * 0.45, 0),
      new THREE.Vector3(-w * 0.48, tankTopY + pumpH * 0.55, 0),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.014, 10, false);
  }, [w, tankCenterX, tankLen, tankCenterY, tankR, tankTopY, pumpH]);

  return (
    <group>
      {/* Two Rear Rubber Wheels (-X side, resting at Y = 0) */}
      {[-d * 0.36, d * 0.36].map((wz, idx) => (
        <group key={`wheel-${idx}`} position={[tankCenterX - tankLen * 0.34, wheelR, wz]}>
          <mesh material={darkMetalMat} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[wheelR, wheelR, 0.036, 18]} />
          </mesh>
          <mesh material={tankMat} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[wheelR * 0.45, wheelR * 0.45, 0.04, 12]} />
          </mesh>
        </group>
      ))}

      {/* Front Support Foot (+X side, resting at Y = 0) */}
      <mesh
        material={darkMetalMat}
        position={[tankCenterX + tankLen * 0.34, wheelR * 0.65, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.06, wheelR * 1.3, d * 0.42]} />
      </mesh>

      {/* Horizontal Cylindrical Air Tank (#C86452) with Domed End Caps */}
      <mesh
        material={tankMat}
        position={[tankCenterX, tankCenterY, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[tankR, tankR, tankLen, 24]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`cap-${side}`}
          material={tankMat}
          position={[tankCenterX + side * (tankLen / 2), tankCenterY, 0]}
          scale={[0.55, 1, 1]}
          castShadow
        >
          <sphereGeometry args={[tankR, 20, 14]} />
        </mesh>
      ))}

      {/* Curved Push-Handle & Black Grip (-X) */}
      <mesh geometry={handleGeo} material={tankMat} castShadow />
      <mesh
        material={darkMetalMat}
        position={[-w * 0.48, tankTopY + pumpH * 0.55, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.02, 0.02, d * 0.45, 12]} />
      </mesh>

      {/* Coiled Yellow Air Hose hanging on -X side */}
      {[-0.025, 0, 0.025].map((off, idx) => (
        <mesh
          key={`hose-${idx}`}
          material={hoseMat}
          position={[tankCenterX - tankLen * 0.44 + off * 0.7, tankCenterY + 0.05, -d * 0.24]}
          rotation={[0, Math.PI / 6, 0]}
          castShadow
        >
          <torusGeometry args={[0.13, 0.011, 8, 22]} />
        </mesh>
      ))}

      {/* Top Mounting Plate */}
      <mesh material={darkMetalMat} position={[tankCenterX - tankLen * 0.08, plateY, 0]} castShadow>
        <boxGeometry args={[tankLen * 0.62, 0.022, tankR * 1.4]} />
      </mesh>

      {/* Ribbed Grey Compressor Pump Head (left on mounting plate) */}
      <group position={[tankCenterX - tankLen * 0.22, plateY + pumpH * 0.45, 0]}>
        <mesh material={pumpMat} castShadow receiveShadow>
          <boxGeometry args={[tankLen * 0.22, pumpH * 0.78, tankR * 1.05]} />
          <Edges color="#475569" threshold={15} />
        </mesh>
        {/* Cooling fins / cylinder head cap */}
        <mesh material={pumpMat} position={[0, pumpH * 0.44, 0]} castShadow>
          <boxGeometry args={[tankLen * 0.24, pumpH * 0.18, tankR * 1.12]} />
          <Edges color="#475569" threshold={15} />
        </mesh>
        {/* Air intake filter */}
        <mesh material={darkMetalMat} position={[-tankLen * 0.05, pumpH * 0.52, -tankR * 0.62]}>
          <cylinderGeometry args={[0.042, 0.042, 0.07, 14]} />
        </mesh>
      </group>

      {/* Electric Drive Motor (right on mounting plate) */}
      <mesh
        material={motorMat}
        position={[tankCenterX + tankLen * 0.08, plateY + pumpH * 0.36, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[pumpH * 0.28, pumpH * 0.28, tankLen * 0.28, 18]} />
      </mesh>

      {/* Dark Belt-Guard Cage on Front Side (+Z) */}
      <mesh
        material={darkMetalMat}
        position={[tankCenterX - tankLen * 0.08, plateY + pumpH * 0.4, tankR * 0.85]}
        castShadow
      >
        <boxGeometry args={[tankLen * 0.56, pumpH * 0.78, 0.055]} />
        <Edges color="#111315" threshold={15} />
      </mesh>

      {/* Pressure Regulator & Red Cap (+X end of tank) */}
      <group position={[tankCenterX + tankLen * 0.34, tankTopY, 0]}>
        <mesh material={motorMat} position={[0, 0.065, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.13, 12]} />
        </mesh>
        <mesh material={redCapMat} position={[0, 0.135, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.025, 12]} />
        </mesh>
        {/* Pressure Gauge */}
        <mesh
          material={pumpMat}
          position={[0.038, 0.095, 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.024, 0.024, 0.018, 14]} />
        </mesh>
      </group>
    </group>
  );
}

function CncLaserEnclosureBody({
  w,
  h,
  d,
  shellColor,
  liveMode = false,
}: {
  w: number;
  h: number;
  d: number;
  shellColor: string;
  liveMode?: boolean;
}) {
  const gantryRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const bodyMat = useMemo(
    () => getCachedDeskMaterial(shellColor || '#C8CBC6', false, 0.52, 0.22),
    [shellColor]
  );
  const innerMat = useMemo(
    () => getCachedDeskMaterial('#9CA3AF', false, 0.58, 0.25),
    []
  );
  const aluMat = useMemo(
    () => getCachedDeskMaterial('#CBD5E1', false, 0.3, 0.8),
    []
  );
  const darkMat = useMemo(
    () => getCachedDeskMaterial('#1E293B', false, 0.5, 0.4),
    []
  );

  const wallT = Math.min(0.14, w * 0.09);
  const backT = 0.04;
  const frontTopZ = -d * 0.05; // top roof extends to just past center, then slopes down to +d/2
  const frontSlopeBottomY = h * 0.26;
  const frontSlopeTopY = h;

  // Side wall trapezoid in (Z, Y) extruded along X
  const sideWallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    // Shape X -> -Z, Shape Y -> Y after rotateY(-PI/2)
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(d / 2, frontSlopeBottomY);
    shape.lineTo(frontTopZ, h);
    shape.lineTo(-d / 2, h);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: wallT,
      bevelEnabled: false,
    });
    geo.rotateY(Math.PI / 2);
    // Center X at 0
    geo.translate(-wallT / 2, 0, 0);
    geo.computeVertexNormals();
    return geo;
  }, [d, h, wallT, frontTopZ, frontSlopeBottomY]);

  // Slanted front pillar cheeks (left/right of opening)
  const slopeDx = d / 2 - frontTopZ;
  const slopeDy = frontSlopeTopY - frontSlopeBottomY;
  const slopeLen = Math.hypot(slopeDx, slopeDy);
  const slopeAngle = Math.atan2(slopeDy, slopeDx);

  const innerW = Math.max(0.2, w - wallT * 2);
  const bedY = h * 0.22;
  const bedD = d * 0.72;
  const bedZ = -d * 0.06;

  useFrame((state) => {
    if (!liveMode) return;
    const t = state.clock.elapsedTime;
    if (gantryRef.current) {
      gantryRef.current.position.z = bedZ + Math.sin(t * 0.9) * (bedD * 0.26);
    }
    if (headRef.current) {
      headRef.current.position.x = Math.cos(t * 1.5) * (innerW * 0.28);
    }
  });

  const sideX = w / 2 - wallT / 2;

  return (
    <group>
      {/* Left & Right Slanted Side Enclosures */}
      {[-sideX, sideX].map((sx, idx) => (
        <mesh
          key={`side-wall-${idx}`}
          geometry={sideWallGeo}
          material={bodyMat}
          position={[sx, 0, 0]}
          castShadow
          receiveShadow
        >
          <Edges color="#64748B" threshold={18} />
        </mesh>
      ))}

      {/* Back Enclosure Wall */}
      <mesh
        material={bodyMat}
        position={[0, h / 2, -d / 2 + backT / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, h, backT]} />
        <Edges color="#64748B" threshold={18} />
      </mesh>

      {/* Top Roof Panel */}
      <mesh
        material={bodyMat}
        position={[0, h - backT / 2, (-d / 2 + frontTopZ) / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w, backT, frontTopZ - -d / 2]} />
        <Edges color="#64748B" threshold={18} />
      </mesh>

      {/* Slanted Top Fascia Header */}
      <mesh
        material={bodyMat}
        position={[0, h - slopeDy * 0.14, frontTopZ + slopeDx * 0.14]}
        rotation={[slopeAngle - Math.PI / 2, 0, 0]}
        castShadow
      >
        <boxGeometry args={[innerW, slopeLen * 0.28, 0.035]} />
        <Edges color="#64748B" threshold={18} />
      </mesh>

      {/* Lower Front Apron */}
      <mesh
        material={bodyMat}
        position={[0, frontSlopeBottomY * 0.42, d / 2 - 0.025]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, frontSlopeBottomY * 0.84, 0.05]} />
        <Edges color="#64748B" threshold={18} />
      </mesh>

      {/* Inner Floor Plate */}
      <mesh material={innerMat} position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[innerW, 0.06, d * 0.92]} />
      </mesh>

      {/* Internal Aluminum Bed & Linear Rails */}
      <group position={[0, bedY, bedZ]}>
        {/* Outer bed frame */}
        <mesh material={aluMat} position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[innerW * 0.86, 0.04, bedD]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Dark cutting / work bed inset */}
        <mesh material={darkMat} position={[0, 0.022, 0]}>
          <boxGeometry args={[innerW * 0.78, 0.008, bedD * 0.88]} />
        </mesh>
        {/* Two Y-axis linear rails */}
        {[-innerW * 0.36, innerW * 0.36].map((rx, idx) => (
          <mesh key={`y-rail-${idx}`} material={aluMat} position={[rx, 0.045, 0]} castShadow>
            <boxGeometry args={[0.045, 0.045, bedD * 0.94]} />
          </mesh>
        ))}
      </group>

      {/* Moving X-Gantry & Z-Axis Head */}
      <group ref={gantryRef} position={[0, bedY + 0.14, bedZ]}>
        {/* Gantry cross-beam */}
        <mesh material={aluMat} position={[0, 0, 0]} castShadow>
          <boxGeometry args={[innerW * 0.84, 0.16, 0.045]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Z-Axis Laser/Spindle Head + Stepper Motor */}
        <group ref={headRef} position={[0, 0.02, 0.06]}>
          <mesh material={aluMat} position={[0, 0.02, 0]} castShadow>
            <boxGeometry args={[0.11, 0.22, 0.08]} />
            <Edges color="#64748B" threshold={15} />
          </mesh>
          <mesh material={darkMat} position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.06, 0.07, 0.06]} />
          </mesh>
          <mesh material={darkMat} position={[0, -0.11, 0.02]}>
            <cylinderGeometry args={[0.018, 0.01, 0.07, 12]} />
          </mesh>
          {liveMode && (
            <mesh position={[0, -0.155, 0.02]}>
              <sphereGeometry args={[0.012, 10, 10]} />
              <meshStandardMaterial
                color="#ef4444"
                emissive="#ef4444"
                emissiveIntensity={1.2}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
}

function ParametricGeometryBody({
  obj,
  baseColor,
  liveMode,
}: {
  obj: LabObject;
  baseColor: string;
  liveMode: boolean;
}) {
  const w = mmToM(obj.dimensionsMm.width);
  const d = mmToM(obj.dimensionsMm.depth);
  const h = mmToM(obj.dimensionsMm.height);

  if (obj.type === 'glb_model' && obj.modelPath) {
    return (
      <Suspense
        fallback={
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial color={baseColor} wireframe />
          </mesh>
        }
      >
        <GlbModelBody
          modelPath={obj.modelPath}
          w={w}
          h={h}
          d={d}
          bladeColor={obj.bladeColor}
          bodyColor={obj.bodyColor}
        />
      </Suspense>
    );
  }

  if (obj.type === 'air_compressor') {
    return <AirCompressorBody w={w} h={h} d={d} tankColor={baseColor} />;
  }

  if (obj.type === 'integrated_desk_bench') {
    return (
      <IntegratedDeskBenchBody
        w={w}
        h={h}
        d={d}
        params={obj.integratedBenchParams}
        woodColor={baseColor}
      />
    );
  }

  if (obj.type === 'desk_parametric') {
    return (
      <ParametricDeskBody
        w={w}
        h={h}
        d={d}
        materials={obj.materials}
        overrideColor={baseColor !== obj.color ? baseColor : undefined}
      />
    );
  }

  if (obj.type === 'table_wooden_large') {
    return <LargeWoodenWorktableBody w={w} h={h} d={d} tintColor={baseColor} />;
  }

  if (obj.type === 'steel_workbench') {
    return <SteelWorkbenchBody w={w} h={h} d={d} frameColor={baseColor} />;
  }

  if (obj.type === 'workbench' || obj.type === 'table') {
    const topThickness = Math.min(0.045, h * 0.08);
    const legSize = Math.min(0.05, Math.min(w, d) * 0.06);
    const legHeight = Math.max(0.05, h - topThickness);
    const xOff = w / 2 - legSize / 2 - 0.025;
    const zOff = d / 2 - legSize / 2 - 0.025;
    const frameColor = '#475569';

    return (
      <group>
        {/* Wooden / Surface Tabletop */}
        <mesh position={[0, h - topThickness / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, topThickness, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.62} metalness={0.06} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Top Metal Apron Frame */}
        <mesh position={[0, h - topThickness - 0.025, 0]} castShadow>
          <boxGeometry args={[w - 0.05, 0.04, d - 0.05]} />
          <meshStandardMaterial color={frameColor} roughness={0.5} metalness={0.55} />
        </mesh>
        {/* 4 Metal Legs */}
        {[
          [-xOff, legHeight / 2, -zOff],
          [xOff, legHeight / 2, -zOff],
          [-xOff, legHeight / 2, zOff],
          [xOff, legHeight / 2, zOff],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow>
            <boxGeometry args={[legSize, legHeight, legSize]} />
            <meshStandardMaterial color={frameColor} roughness={0.48} metalness={0.6} />
            <Edges color="#334155" threshold={15} />
          </mesh>
        ))}
      </group>
    );
  }

  if (obj.type === 'drawer_cabinet') {
    return (
      <ModularCabinetBody
        w={w}
        h={h}
        d={d}
        drawerCount={obj.drawerCount}
        baseColor={baseColor}
      />
    );
  }

  if (obj.type === 'bowl_feeder_vision_system') {
    return (
      <BowlFeederVisionBody
        params={obj.bowlFeederParams}
        overrideColor={baseColor !== obj.color ? baseColor : undefined}
      />
    );
  }

  if (obj.type === 'double_door_steel_cabinet') {
    return (
      <DoubleDoorSteelCabinetBody
        w={w}
        h={h}
        d={d}
        params={obj.doubleDoorCabinetParams}
        baseColor={baseColor}
      />
    );
  }

  if (obj.type === 'cnc_micromill_2000') {
    return <DenfordMicromill2000Body w={w} h={h} d={d} shellColor={baseColor} />;
  }

  if (obj.type === 'cnc_mirac_pc') {
    return <DenfordMiracPcBody w={w} h={h} d={d} shellColor={baseColor} />;
  }

  if (obj.type === 'cnc_laser_enclosure') {
    return (
      <CncLaserEnclosureBody
        w={w}
        h={h}
        d={d}
        shellColor={baseColor}
        liveMode={liveMode}
      />
    );
  }

  if (obj.type === 'cnc') {
    return (
      <OpenFrameCncBody
        w={w}
        h={h}
        d={d}
        overrideColor={baseColor !== obj.color ? baseColor : undefined}
        liveMode={liveMode}
      />
    );
  }

  if (obj.type === 'cabinet') {
    return (
      <group>
        {/* Cabinet body */}
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.55} metalness={0.25} />
        </mesh>
        {/* Front door seam + handles */}
        <mesh position={[0, h / 2, d / 2 + 0.004]}>
          <boxGeometry args={[0.008, h * 0.92, 0.006]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[-0.045, h * 0.52, d / 2 + 0.015]}>
          <boxGeometry args={[0.014, Math.min(0.16, h * 0.14), 0.02]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.045, h * 0.52, d / 2 + 0.015]}>
          <boxGeometry args={[0.014, Math.min(0.16, h * 0.14), 0.02]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>
    );
  }

  if (obj.type === 'rack') {
    const post = Math.min(0.04, Math.min(w, d) * 0.1);
    const xOff = w / 2 - post / 2;
    const zOff = d / 2 - post / 2;
    const shelfCount = 4;
    const shelves = Array.from({ length: shelfCount }, (_, i) =>
      0.12 + ((h - 0.16) / (shelfCount - 1)) * i
    );

    return (
      <group>
        {[
          [-xOff, h / 2, -zOff],
          [xOff, h / 2, -zOff],
          [-xOff, h / 2, zOff],
          [xOff, h / 2, zOff],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow>
            <boxGeometry args={[post, h, post]} />
            <meshStandardMaterial color="#334155" metalness={0.65} roughness={0.4} />
          </mesh>
        ))}
        {shelves.map((sy, idx) => (
          <mesh key={idx} position={[0, sy, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.028, d]} />
            <meshStandardMaterial color={baseColor} roughness={0.65} metalness={0.2} />
          </mesh>
        ))}
      </group>
    );
  }

  if (obj.type === 'equipment') {
    const baseH = h * 0.42;
    const upperH = h - baseH;
    return (
      <group>
        {/* Lower heavy pedestal */}
        <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, baseH, d]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Upper machine housing */}
        <mesh position={[0, baseH + upperH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.94, upperH, d * 0.92]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.35} />
        </mesh>
        {/* Front viewport window */}
        <mesh position={[0, baseH + upperH * 0.52, (d * 0.92) / 2 + 0.005]}>
          <boxGeometry args={[w * 0.62, upperH * 0.52, 0.01]} />
          <meshStandardMaterial color="#0f172a" roughness={0.15} metalness={0.8} />
        </mesh>
        {/* Status beacon */}
        <mesh position={[w * 0.38, h + 0.03, -d * 0.32]}>
          <cylinderGeometry args={[0.025, 0.025, 0.06, 12]} />
          <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.6} />
        </mesh>
      </group>
    );
  }

  if (obj.type === 'tv_stand') {
    // TV panel: width = w (1200mm), screen height = 800mm (0.8m), center at Y = h - 0.40m (= 1.65m when h = 2.05m)
    const screenH = Math.min(0.8, h * 0.55);
    const screenCenterY = h - screenH / 2;
    const screenThick = 0.055;
    const postH = Math.max(0.4, screenCenterY);
    const postOffset = w * 0.24;

    return (
      <group>
        {/* Floor stand base frame */}
        <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.72, 0.045, d]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
          <Edges color="#1E293B" threshold={15} />
        </mesh>
        {/* Mid media shelf */}
        <mesh position={[0, 0.68, d * 0.1]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.56, 0.025, d * 0.55]} />
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.55} />
        </mesh>
        {/* Dual vertical support columns */}
        {[-postOffset, postOffset].map((px, idx) => (
          <mesh key={idx} position={[px, postH / 2, -0.02]} castShadow>
            <boxGeometry args={[0.045, postH, 0.045]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.65} />
          </mesh>
        ))}
        {/* TV Chassis / Bezel (front faces local +Z) */}
        <mesh position={[0, screenCenterY, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[w, screenH, screenThick]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.35} />
          <Edges color="#0F172A" threshold={15} />
        </mesh>
        {/* Matte dark TV display screen / Live Monitor Dashboard on local +Z face */}
        <mesh position={[0, screenCenterY, 0.02 + screenThick / 2 + 0.004]}>
          <boxGeometry args={[w - 0.04, screenH - 0.04, 0.006]} />
          {liveMode ? (
            <meshStandardMaterial
              color="#ffffff"
              map={getTvDashboardTexture()}
              emissive="#ffffff"
              emissiveMap={getTvDashboardTexture()}
              emissiveIntensity={0.35}
              roughness={0.22}
              metalness={0.15}
            />
          ) : (
            <meshStandardMaterial color="#111827" roughness={0.18} metalness={0.3} />
          )}
        </mesh>
      </group>
    );
  }

  if (obj.type === 'chair') {
    const seatH = h * 0.5;
    const backH = h - seatH;
    return (
      <group>
        {/* Base cylinder */}
        <mesh position={[0, seatH / 2, 0]} castShadow>
          <cylinderGeometry args={[0.03, 0.04, seatH, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[Math.min(w, d) * 0.44, Math.min(w, d) * 0.48, 0.04, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Seat */}
        <mesh position={[0, seatH, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.88, 0.055, d * 0.85]} />
          <meshStandardMaterial color={baseColor} roughness={0.75} />
        </mesh>
        {/* Backrest */}
        <mesh position={[0, seatH + backH / 2, -d * 0.38]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.84, backH, 0.05]} />
          <meshStandardMaterial color={baseColor} roughness={0.75} />
        </mesh>
      </group>
    );
  }

  // Default generic box
  return (
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={baseColor} roughness={0.65} metalness={0.15} />
    </mesh>
  );
}

export function ParametricObject({
  obj,
  selected,
  transformMode,
  snapEnabled,
  snapStepMm,
  showStatusColors,
  showLabels,
  onSelect,
  onTransformStart,
  onTransformCommit,
  onDraggingChange,
}: ParametricObjectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const transformRef = useRef<any>(null);

  const w = mmToM(obj.dimensionsMm.width);
  const d = mmToM(obj.dimensionsMm.depth);
  const h = mmToM(obj.dimensionsMm.height);

  const baseColor = showStatusColors ? STATUS_COLORS[obj.verificationStatus] : obj.color;

  // Keep group synced with store when not actively dragging
  useEffect(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(
      mmToM(obj.positionMm.x),
      mmToM(obj.positionMm.y),
      mmToM(obj.positionMm.z)
    );
    groupRef.current.rotation.set(
      degToRad(obj.rotationDeg.x),
      degToRad(obj.rotationDeg.y),
      degToRad(obj.rotationDeg.z)
    );
  }, [
    obj.positionMm.x,
    obj.positionMm.y,
    obj.positionMm.z,
    obj.rotationDeg.x,
    obj.rotationDeg.y,
    obj.rotationDeg.z,
  ]);

  if (!obj.visible) return null;

  const axisLock = {
    x: Boolean(obj.axisLock?.x),
    y: Boolean(obj.axisLock?.y),
    z: Boolean(obj.axisLock?.z),
  };
  const allAxesLocked = axisLock.x && axisLock.y && axisLock.z;
  const viewerMode = useLabStore((s) => s.viewerMode);
  const liveMode = useLabStore((s) => s.liveMode);
  const [hovered, setHovered] = useState(false);
  const showGizmo =
    !viewerMode &&
    selected &&
    !obj.locked &&
    (transformMode === 'rotate' || (transformMode === 'translate' && !allAxesLocked));

  const handleMouseDown = () => {
    onDraggingChange(true);
    onTransformStart();
  };

  const handleObjectChange = () => {
    if (!groupRef.current) return;
    const pos = groupRef.current.position;
    const rot = groupRef.current.rotation;

    if (transformMode === 'translate') {
      let candX = axisLock.x ? obj.positionMm.x : mToMm(pos.x);
      let candZ = axisLock.z ? obj.positionMm.z : mToMm(pos.z);
      const candY = axisLock.y ? obj.positionMm.y : Math.max(0, mToMm(pos.y));

      const state = useLabStore.getState();
      let guides = [] as ReturnType<typeof computeSmartAlignmentAndSnap>['guides'];
      if (state.room && state.layout && (state.objectSnapEnabled || state.smartAlignmentEnabled)) {
        const res = computeSmartAlignmentAndSnap(obj, candX, candZ, state.layout.objects, state.room, {
          objectSnap: state.objectSnapEnabled,
          smartAlign: state.smartAlignmentEnabled,
        });
        if (!axisLock.x) candX = res.x;
        if (!axisLock.z) candZ = res.z;
        guides = res.guides;
      }

      groupRef.current.position.set(mmToM(candX), mmToM(candY), mmToM(candZ));
      state.setLiveDragPreview({
        id: obj.id,
        positionMm: { x: candX, y: candY, z: candZ },
        rotationDeg: obj.rotationDeg,
        guides,
      });
    } else if (transformMode === 'rotate') {
      useLabStore.getState().setLiveDragPreview({
        id: obj.id,
        positionMm: obj.positionMm,
        rotationDeg: {
          x: 0,
          y: ((Math.round(radToDeg(rot.y)) % 360) + 360) % 360,
          z: 0,
        },
        guides: [],
      });
    }
  };

  const handleMouseUp = () => {
    onDraggingChange(false);
    useLabStore.getState().setLiveDragPreview(null);
    if (!groupRef.current) return;
    const pos = groupRef.current.position;
    const rot = groupRef.current.rotation;

    const nextPosMm = {
      x: axisLock.x ? obj.positionMm.x : snapMm(mToMm(pos.x), snapStepMm, snapEnabled),
      y: axisLock.y ? obj.positionMm.y : Math.max(0, snapMm(mToMm(pos.y), snapStepMm, snapEnabled)),
      z: axisLock.z ? obj.positionMm.z : snapMm(mToMm(pos.z), snapStepMm, snapEnabled),
    };
    const nextRotDeg = {
      x: 0,
      y: ((Math.round(radToDeg(rot.y)) % 360) + 360) % 360,
      z: 0,
    };
    onTransformCommit(obj.id, nextPosMm, nextRotDeg);
  };

  return (
    <>
      <group
        ref={groupRef}
        position={[mmToM(obj.positionMm.x), mmToM(obj.positionMm.y), mmToM(obj.positionMm.z)]}
        rotation={[degToRad(obj.rotationDeg.x), degToRad(obj.rotationDeg.y), degToRad(obj.rotationDeg.z)]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(obj.id);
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
        <ParametricGeometryBody obj={obj} baseColor={baseColor} liveMode={liveMode} />

        {/* Selection or Hover Bounding Wireframe */}
        {(selected || hovered) && (
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w + 0.025, h + 0.025, d + 0.025]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color={selected ? '#0284C7' : '#38BDF8'} threshold={15} />
          </mesh>
        )}

        {/* Selected or Hovered floating label */}
        {(selected || hovered) && showLabels && (
          <Html position={[0, h + 0.18, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: selected ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.9)',
                border: selected ? '1px solid #0284C7' : '1px solid #38BDF8',
                color: selected ? '#0F172A' : '#F8FAFC',
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10.5,
                fontFamily: 'monospace',
                fontWeight: 600,
                boxShadow: '0 2px 6px rgba(15, 23, 42, 0.14)',
                whiteSpace: 'nowrap',
              }}
            >
              {obj.name} ({obj.dimensionsMm.width}×{obj.dimensionsMm.depth}×{obj.dimensionsMm.height} mm)
            </div>
          </Html>
        )}
      </group>

      {showGizmo && groupRef.current && (
        <TransformControls
          ref={transformRef}
          object={groupRef.current}
          mode={transformMode}
          size={0.75}
          showX={transformMode === 'translate' ? !axisLock.x : false}
          showY={transformMode === 'translate' ? !axisLock.y : true}
          showZ={transformMode === 'translate' ? !axisLock.z : false}
          translationSnap={snapEnabled ? mmToM(snapStepMm) : null}
          rotationSnap={snapEnabled ? degToRad(15) : null}
          onObjectChange={handleObjectChange}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        />
      )}
    </>
  );
}
