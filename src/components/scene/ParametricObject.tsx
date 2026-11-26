import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Edges, Html, TransformControls, useGLTF } from '@react-three/drei';
import type { LabObject, TransformMode, VerificationStatus } from '../../types/lab';
import { degToRad, mToMm, mmToM, radToDeg, snapMm } from '../../utils/units';

interface ParametricObjectProps {
  obj: LabObject;
  selected: boolean;
  transformMode: TransformMode;
  snapEnabled: boolean;
  snapStepMm: number;
  showStatusColors: boolean;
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
}: {
  modelPath: string;
  w: number;
  h: number;
  d: number;
}) {
  const gltf = useGLTF(modelPath);

  const { clonedScene, scale } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const sx = size.x > 0.001 ? w / size.x : 1;
    const sy = size.y > 0.001 ? h / size.y : 1;
    const sz = size.z > 0.001 ? d / size.z : 1;
    return { clonedScene: clone, scale: [sx, sy, sz] as [number, number, number] };
  }, [gltf.scene, w, h, d]);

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

function ParametricGeometryBody({
  obj,
  baseColor,
}: {
  obj: LabObject;
  baseColor: string;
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
        <GlbModelBody modelPath={obj.modelPath} w={w} h={h} d={d} />
      </Suspense>
    );
  }

  if (obj.type === 'table_wooden_large') {
    return <LargeWoodenWorktableBody w={w} h={h} d={d} tintColor={baseColor} />;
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
        {/* Lower utility shelf / cross-frame for workbench */}
        {obj.type === 'workbench' && (
          <mesh position={[0, Math.min(0.2, h * 0.24), 0]} castShadow receiveShadow>
            <boxGeometry args={[Math.max(0.1, w - 0.09), 0.025, Math.max(0.1, d - 0.09)]} />
            <meshStandardMaterial color="#64748B" roughness={0.6} metalness={0.4} />
            <Edges color="#475569" threshold={15} />
          </mesh>
        )}
      </group>
    );
  }

  if (obj.type === 'drawer_cabinet') {
    const baseKickH = Math.min(0.08, h * 0.07);
    const bodyH = h - baseKickH;
    const drawerCount = 5;
    const drawerH = (bodyH - 0.08) / drawerCount;

    return (
      <group>
        {/* Toe-kick base */}
        <mesh position={[0, baseKickH / 2, -0.015]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.96, baseKickH, d * 0.94]} />
          <meshStandardMaterial color="#64748B" roughness={0.6} metalness={0.4} />
        </mesh>
        {/* Main beige metal cabinet body */}
        <mesh position={[0, baseKickH + bodyH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, bodyH, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.55} metalness={0.22} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Simplified drawer fronts & handles */}
        {Array.from({ length: drawerCount }, (_, i) => {
          const cy = baseKickH + 0.04 + drawerH * (i + 0.5);
          return (
            <group key={i}>
              <mesh position={[0, cy, d / 2 + 0.008]} castShadow>
                <boxGeometry args={[w * 0.9, drawerH * 0.86, 0.014]} />
                <meshStandardMaterial color={baseColor} roughness={0.5} metalness={0.25} />
                <Edges color="#78716C" threshold={15} />
              </mesh>
              <mesh position={[0, cy + drawerH * 0.12, d / 2 + 0.022]}>
                <boxGeometry args={[w * 0.34, 0.016, 0.016]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  if (obj.type === 'cnc') {
    const baseH = h * 0.36;
    const midH = h * 0.5;
    const topH = h - baseH - midH;

    return (
      <group>
        {/* Lower heavy gray machine base */}
        <mesh position={[0, baseH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, baseH, d]} />
          <meshStandardMaterial color="#475569" roughness={0.55} metalness={0.45} />
          <Edges color="#334155" threshold={15} />
        </mesh>
        {/* Middle industrial blue enclosure */}
        <mesh position={[0, baseH + midH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.98, midH, d * 0.96]} />
          <meshStandardMaterial color={baseColor} roughness={0.42} metalness={0.35} />
          <Edges color="#1E3A8A" threshold={15} />
        </mesh>
        {/* Upper gray header/crown */}
        <mesh position={[0, baseH + midH + topH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w * 0.96, topH, d * 0.94]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.48} metalness={0.4} />
          <Edges color="#475569" threshold={15} />
        </mesh>
        {/* Front machining chamber dark interior + light-blue translucent polycarbonate window */}
        <mesh position={[-w * 0.08, baseH + midH * 0.5, (d * 0.96) / 2 + 0.002]}>
          <boxGeometry args={[w * 0.56, midH * 0.72, 0.01]} />
          <meshStandardMaterial color="#1E293B" roughness={0.7} />
        </mesh>
        <mesh position={[-w * 0.08, baseH + midH * 0.5, (d * 0.96) / 2 + 0.012]}>
          <boxGeometry args={[w * 0.54, midH * 0.68, 0.01]} />
          <meshStandardMaterial
            color="#93C5FD"
            transparent
            opacity={0.48}
            roughness={0.12}
            metalness={0.1}
          />
          <Edges color="#3B82F6" threshold={15} />
        </mesh>
        {/* Right-side CNC Control Panel */}
        <mesh position={[w * 0.34, baseH + midH * 0.56, (d * 0.96) / 2 + 0.025]} castShadow>
          <boxGeometry args={[w * 0.22, midH * 0.56, 0.04]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.45} metalness={0.3} />
          <Edges color="#475569" threshold={15} />
        </mesh>
        {/* Control Screen */}
        <mesh position={[w * 0.34, baseH + midH * 0.68, (d * 0.96) / 2 + 0.048]}>
          <boxGeometry args={[w * 0.16, midH * 0.22, 0.008]} />
          <meshStandardMaterial color="#0F172A" roughness={0.2} />
        </mesh>
        {/* Red E-Stop Button */}
        <mesh position={[w * 0.34, baseH + midH * 0.38, (d * 0.96) / 2 + 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 12]} />
          <meshStandardMaterial color="#DC2626" roughness={0.3} />
        </mesh>
        {/* Top Status Beacon */}
        <mesh position={[w * 0.36, h + 0.045, -d * 0.3]}>
          <cylinderGeometry args={[0.024, 0.024, 0.09, 12]} />
          <meshStandardMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={0.35} />
        </mesh>
      </group>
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
        {/* Matte dark TV display screen on local +Z face */}
        <mesh position={[0, screenCenterY, 0.02 + screenThick / 2 + 0.004]}>
          <boxGeometry args={[w - 0.04, screenH - 0.04, 0.006]} />
          <meshStandardMaterial color="#111827" roughness={0.18} metalness={0.3} />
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
  const showGizmo =
    selected &&
    !obj.locked &&
    (transformMode === 'rotate' || (transformMode === 'translate' && !allAxesLocked));

  const handleMouseDown = () => {
    onDraggingChange(true);
    onTransformStart();
  };

  const handleObjectChange = () => {
    if (!groupRef.current || transformMode !== 'translate') return;
    if (axisLock.x) groupRef.current.position.x = mmToM(obj.positionMm.x);
    if (axisLock.y) groupRef.current.position.y = mmToM(obj.positionMm.y);
    if (axisLock.z) groupRef.current.position.z = mmToM(obj.positionMm.z);
  };

  const handleMouseUp = () => {
    onDraggingChange(false);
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
      >
        <ParametricGeometryBody obj={obj} baseColor={baseColor} />

        {/* Selection Bounding Wireframe */}
        {selected && (
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w + 0.025, h + 0.025, d + 0.025]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color="#0284C7" threshold={15} />
          </mesh>
        )}

        {/* Selected floating label */}
        {selected && (
          <Html position={[0, h + 0.18, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.95)',
                border: '1px solid #0284C7',
                color: '#0F172A',
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10.5,
                fontFamily: 'monospace',
                fontWeight: 600,
                boxShadow: '0 2px 6px rgba(15, 23, 42, 0.12)',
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
