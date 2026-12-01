import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';
import { getCachedDeskMaterial } from '../ParametricObject';

export function DenfordMicromill2000Body({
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

export function DenfordMiracPcBody({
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


export function OpenFrameCncBody({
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


export function CncLaserEnclosureBody({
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
  const xCarriageRef = useRef<THREE.Group>(null);
  const toolRef = useRef<THREE.Mesh>(null);
  const chuckRef = useRef<THREE.Group>(null);

  const bodyMat = useMemo(
    () => getCachedDeskMaterial(shellColor || '#D4D2CA', false, 0.48, 0.18),
    [shellColor]
  );
  const innerMat = useMemo(
    () => getCachedDeskMaterial('#B5B3AB', false, 0.54, 0.2),
    []
  );
  const aluMat = useMemo(
    () => getCachedDeskMaterial('#C4C9CE', false, 0.28, 0.82),
    []
  );
  const steelMat = useMemo(
    () => getCachedDeskMaterial('#9AA1A8', false, 0.22, 0.88),
    []
  );
  const darkMat = useMemo(
    () => getCachedDeskMaterial('#1E242B', false, 0.55, 0.35),
    []
  );

  const footH = Math.min(0.055, h * 0.045);
  const bodyBaseY = footH;
  const bodyH = h - footH;
  const wallT = Math.min(0.11, w * 0.075);
  const backT = 0.04;
  const frontTopZ = -d * 0.02; // top roof extends ~48% from back, then slopes down
  const frontShoulderY = bodyBaseY + bodyH * 0.72; // tall vertical front pillars (72% height)
  const sillH = bodyH * 0.1;

  // Side wall trapezoid in (Z, Y) extruded along X
  const sideWallGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, bodyBaseY);
    shape.lineTo(d / 2, bodyBaseY);
    shape.lineTo(d / 2, frontShoulderY);
    shape.lineTo(frontTopZ, h);
    shape.lineTo(-d / 2, h);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: wallT,
      bevelEnabled: false,
    });
    // rotateY(-PI/2) maps shape X -> +Z (front), shape Y -> +Y (up), extrusion Z -> -X
    geo.rotateY(-Math.PI / 2);
    geo.translate(wallT / 2, 0, 0);
    geo.computeVertexNormals();
    return geo;
  }, [d, h, wallT, bodyBaseY, frontTopZ, frontShoulderY]);

  const slopeDx = d / 2 - frontTopZ;
  const slopeDy = h - frontShoulderY;
  const slopeLen = Math.hypot(slopeDx, slopeDy);
  const slopeAngle = Math.atan2(slopeDy, slopeDx);

  const innerW = Math.max(0.25, w - wallT * 2);
  const bedY = bodyBaseY + sillH;
  const bedD = d * 0.76;
  const bedZ = 0.02;
  const gantryZ = d * 0.16;
  const beamY = bodyBaseY + bodyH * 0.56;
  const sideX = w / 2 - wallT / 2;

  useFrame((state, delta) => {
    if (!liveMode) return;
    const t = state.clock.elapsedTime;
    if (xCarriageRef.current) {
      xCarriageRef.current.position.x = Math.sin(t * 1.1) * (innerW * 0.18);
    }
    if (toolRef.current) {
      toolRef.current.rotation.y += delta * 18;
    }
    if (chuckRef.current) {
      chuckRef.current.rotation.x += delta * 1.6;
    }
  });

  return (
    <group>
      {/* 4 Adjustable Leveling Feet */}
      {[
        [-w * 0.44, -d * 0.44],
        [w * 0.44, -d * 0.44],
        [-w * 0.44, d * 0.44],
        [w * 0.44, d * 0.44],
      ].map(([fx, fz], idx) => (
        <group key={`foot-${idx}`} position={[fx, 0, fz]}>
          <mesh material={darkMat} position={[0, footH * 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.04, footH * 0.5, 14]} />
          </mesh>
          <mesh material={steelMat} position={[0, footH * 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, footH * 0.55, 12]} />
          </mesh>
        </group>
      ))}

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
          <Edges color="#78756E" threshold={18} />
        </mesh>
      ))}

      {/* Side Louvered Vent Grille on Right Lower Side Panel */}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh
          key={`vent-${i}`}
          material={darkMat}
          position={[w / 2 + 0.002, bodyBaseY + bodyH * 0.22 + i * 0.028, d * 0.22]}
        >
          <boxGeometry args={[0.006, 0.012, 0.14]} />
        </mesh>
      ))}

      {/* Back Enclosure Wall */}
      <mesh
        material={bodyMat}
        position={[0, bodyBaseY + bodyH / 2, -d / 2 + backT / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, bodyH, backT]} />
        <Edges color="#78756E" threshold={18} />
      </mesh>

      {/* Top Roof Panel */}
      <mesh
        material={bodyMat}
        position={[0, h - backT / 2, (-d / 2 + frontTopZ) / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[w, backT, frontTopZ - -d / 2]} />
        <Edges color="#78756E" threshold={18} />
      </mesh>

      {/* Slanted Top Fascia Header */}
      <mesh
        material={bodyMat}
        position={[0, h - slopeDy * 0.14, frontTopZ + slopeDx * 0.14]}
        rotation={[slopeAngle, 0, 0]}
        castShadow
      >
        <boxGeometry args={[innerW, 0.032, slopeLen * 0.28]} />
        <Edges color="#78756E" threshold={18} />
      </mesh>

      {/* Lower Front Sill / Apron */}
      <mesh
        material={bodyMat}
        position={[0, bodyBaseY + sillH / 2, d / 2 - 0.025]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[innerW, sillH, 0.05]} />
        <Edges color="#78756E" threshold={18} />
      </mesh>

      {/* Machined Aluminum Base Bed Plate & Longitudinal Y-Rails */}
      <mesh material={aluMat} position={[0, bedY - 0.015, bedZ]} receiveShadow>
        <boxGeometry args={[innerW, 0.03, bedD + 0.12]} />
        <Edges color="#64748B" threshold={15} />
      </mesh>
      {[-d * 0.18, d * 0.16].map((rz, idx) => (
        <mesh key={`bed-rail-${idx}`} material={steelMat} position={[0, bedY + 0.012, rz]} castShadow>
          <boxGeometry args={[innerW * 0.88, 0.024, 0.032]} />
        </mesh>
      ))}

      {/* Two Heavy Angled Aluminum Gantry Uprights */}
      {[-innerW * 0.38, innerW * 0.38].map((ux, idx) => {
        const upH = beamY - bedY;
        return (
          <group key={`upright-${idx}`} position={[ux, bedY + upH / 2, gantryZ]}>
            <mesh material={aluMat} position={[0, 0, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.09, upH, 0.24]} />
              <Edges color="#64748B" threshold={15} />
            </mesh>
            {/* Darkened inner gusset recess */}
            <mesh material={innerMat} position={[0, -upH * 0.08, 0.02]}>
              <boxGeometry args={[0.096, upH * 0.42, 0.11]} />
            </mesh>
          </group>
        );
      })}

      {/* Wide Horizontal X-Axis Gantry Beam + Dual Linear Rails */}
      <mesh material={aluMat} position={[0, beamY, gantryZ]} castShadow receiveShadow>
        <boxGeometry args={[innerW * 0.9, 0.18, 0.14]} />
        <Edges color="#64748B" threshold={15} />
      </mesh>
      {[beamY + 0.06, beamY - 0.06].map((ry, idx) => (
        <mesh key={`x-rail-${idx}`} material={steelMat} position={[0, ry, gantryZ + 0.075]} castShadow>
          <boxGeometry args={[innerW * 0.88, 0.022, 0.018]} />
        </mesh>
      ))}
      {/* Horizontal Black Cable Drag Chain along X-Gantry */}
      <mesh material={darkMat} position={[innerW * 0.18, beamY + 0.11, gantryZ + 0.02]} castShadow>
        <boxGeometry args={[innerW * 0.42, 0.038, 0.045]} />
      </mesh>

      {/* Moving X-Carriage + Tall Vertical Z-Axis Column + Ballscrew + Spindle */}
      <group ref={xCarriageRef} position={[0, beamY, gantryZ + 0.11]}>
        {/* X-Carriage plate */}
        <mesh material={aluMat} position={[0, 0, -0.02]} castShadow>
          <boxGeometry args={[0.2, 0.24, 0.04]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>

        {/* Tall Z-Axis Column */}
        <mesh material={aluMat} position={[0, 0.08, 0.035]} castShadow receiveShadow>
          <boxGeometry args={[0.14, bodyH * 0.56, 0.075]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>

        {/* Exposed Silver Vertical Ballscrew */}
        <mesh material={steelMat} position={[0, 0.08, 0.078]} castShadow>
          <cylinderGeometry args={[0.013, 0.013, bodyH * 0.52, 12]} />
        </mesh>

        {/* Black Z-Axis Servo/Stepper Motor on Top */}
        <mesh material={darkMat} position={[0, bodyH * 0.36 + 0.05, 0.035]} castShadow>
          <boxGeometry args={[0.085, 0.1, 0.085]} />
        </mesh>

        {/* Vertical Black Cable Drag Chain Loop */}
        <mesh material={darkMat} position={[0.1, 0.22, -0.01]} castShadow>
          <boxGeometry args={[0.04, bodyH * 0.36, 0.048]} />
        </mesh>

        {/* Spindle Housing + Collet Chuck + Cutting Tool */}
        <mesh material={aluMat} position={[0, -0.09, 0.095]} castShadow>
          <boxGeometry args={[0.11, 0.24, 0.095]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        <mesh material={steelMat} position={[0, -0.24, 0.095]} castShadow>
          <cylinderGeometry args={[0.036, 0.028, 0.07, 16]} />
        </mesh>
        <mesh material={darkMat} position={[0, -0.29, 0.095]}>
          <cylinderGeometry args={[0.02, 0.014, 0.035, 12]} />
        </mesh>
        <mesh ref={toolRef} material={steelMat} position={[0, -0.335, 0.095]}>
          <cylinderGeometry args={[0.006, 0.004, 0.06, 10]} />
        </mesh>
      </group>

      {/* 4th-Axis Rotary Chuck Assembly on Left Side of Bed */}
      <group position={[-innerW * 0.22, bedY + 0.12, gantryZ + 0.06]}>
        {/* Black Servo Motor */}
        <mesh material={darkMat} position={[-0.14, 0.02, 0]} castShadow>
          <boxGeometry args={[0.14, 0.11, 0.11]} />
        </mesh>
        {/* Bearing Housing */}
        <mesh material={aluMat} position={[-0.02, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 0.18, 0.16]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        {/* Rotating 3-Jaw Chuck */}
        <group ref={chuckRef} position={[0.09, 0.02, 0]}>
          <mesh material={steelMat} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.095, 0.095, 0.08, 20]} />
            <Edges color="#475569" threshold={18} />
          </mesh>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
            <mesh
              key={`jaw-${idx}`}
              material={darkMat}
              position={[0.05, Math.cos(ang) * 0.055, Math.sin(ang) * 0.055]}
            >
              <boxGeometry args={[0.03, 0.028, 0.028]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

