import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { LabObject } from '../../types/lab';
import { degToRad, mmToM } from '../../utils/units';

const NOOP_RAYCAST = () => null;

function SeatedResearcher({
  x,
  z,
  rotYRad,
  shirtColor,
  phase = 0,
}: {
  x: number;
  z: number;
  rotYRad: number;
  shirtColor: string;
  phase?: number;
}) {
  const torsoRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phase;
    if (torsoRef.current) {
      torsoRef.current.rotation.x = 0.08 + Math.sin(t * 1.8) * 0.03;
    }
  });

  return (
    <group position={[x, 0, z]} rotation={[0, rotYRad, 0]}>
      {/* Lower legs (feet on floor, knees bent forward +Z) */}
      {[-0.1, 0.1].map((lx, idx) => (
        <group key={idx}>
          <mesh position={[lx, 0.22, 0.18]} castShadow raycast={NOOP_RAYCAST}>
            <boxGeometry args={[0.09, 0.42, 0.09]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} />
          </mesh>
          <mesh position={[lx, 0.45, 0.05]} castShadow raycast={NOOP_RAYCAST}>
            <boxGeometry args={[0.1, 0.09, 0.34]} />
            <meshStandardMaterial color="#1e293b" roughness={0.75} />
          </mesh>
        </group>
      ))}

      {/* Upper torso + head + arms */}
      <group ref={torsoRef} position={[0, 0.48, -0.04]}>
        <mesh position={[0, 0.24, 0]} castShadow raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.32, 0.44, 0.18]} />
          <meshStandardMaterial color={shirtColor} roughness={0.65} />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.57, 0.02]} castShadow raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.105, 14, 14]} />
          <meshStandardMaterial color="#f1c29b" roughness={0.6} />
        </mesh>
        {/* Hair cap */}
        <mesh position={[0, 0.62, -0.01]} raycast={NOOP_RAYCAST}>
          <sphereGeometry args={[0.108, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          <meshStandardMaterial color="#1e1b18" roughness={0.8} />
        </mesh>
        {/* Forearms reaching forward */}
        {[-0.19, 0.19].map((ax, idx) => (
          <mesh
            key={idx}
            position={[ax, 0.22, 0.16]}
            rotation={[0.95, 0, 0]}
            castShadow
            raycast={NOOP_RAYCAST}
          >
            <boxGeometry args={[0.07, 0.28, 0.07]} />
            <meshStandardMaterial color={shirtColor} roughness={0.65} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function StandingOperator({
  x,
  z,
  rotYRad,
  coatColor = '#f8fafc',
}: {
  x: number;
  z: number;
  rotYRad: number;
  coatColor?: string;
}) {
  const headRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.9) * 0.16;
    }
  });

  return (
    <group position={[x, 0, z]} rotation={[0, rotYRad, 0]}>
      {/* Legs */}
      {[-0.1, 0.1].map((lx, idx) => (
        <mesh key={idx} position={[lx, 0.44, 0]} castShadow raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.11, 0.88, 0.12]} />
          <meshStandardMaterial color="#334155" roughness={0.75} />
        </mesh>
      ))}
      {/* Torso (lab coat) */}
      <mesh position={[0, 1.12, 0]} castShadow raycast={NOOP_RAYCAST}>
        <boxGeometry args={[0.36, 0.54, 0.2]} />
        <meshStandardMaterial color={coatColor} roughness={0.6} />
      </mesh>
      {/* Head */}
      <mesh ref={headRef} position={[0, 1.51, 0]} castShadow raycast={NOOP_RAYCAST}>
        <sphereGeometry args={[0.11, 14, 14]} />
        <meshStandardMaterial color="#f1c29b" roughness={0.6} />
      </mesh>
      {/* Hair */}
      <mesh position={[0, 1.56, -0.01]} raycast={NOOP_RAYCAST}>
        <sphereGeometry args={[0.112, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
        <meshStandardMaterial color="#1e1b18" roughness={0.8} />
      </mesh>
      {/* Arms */}
      {[-0.22, 0.22].map((ax, idx) => (
        <mesh
          key={idx}
          position={[ax, 1.12, 0.1]}
          rotation={[0.45, 0, 0]}
          castShadow
          raycast={NOOP_RAYCAST}
        >
          <boxGeometry args={[0.08, 0.42, 0.08]} />
          <meshStandardMaterial color={coatColor} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function GlowingLaptop({
  x,
  y,
  z,
  rotYRad,
}: {
  x: number;
  y: number;
  z: number;
  rotYRad: number;
}) {
  return (
    <group position={[x, y, z]} rotation={[0, rotYRad, 0]}>
      {/* Base */}
      <mesh position={[0, 0.008, 0]} castShadow raycast={NOOP_RAYCAST}>
        <boxGeometry args={[0.32, 0.012, 0.22]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* Open glowing screen */}
      <group position={[0, 0.014, -0.105]} rotation={[-0.32, 0, 0]}>
        <mesh position={[0, 0.1, 0]} raycast={NOOP_RAYCAST}>
          <boxGeometry args={[0.32, 0.2, 0.008]} />
          <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.1, 0.005]} raycast={NOOP_RAYCAST}>
          <planeGeometry args={[0.29, 0.17]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0ea5e9"
            emissiveIntensity={0.65}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

export function LabPeopleLayer({
  objects,
  liveMode,
}: {
  objects: LabObject[];
  liveMode: boolean;
}) {
  const actors = useMemo(() => {
    if (!liveMode) return { seated: [], standing: [], laptops: [] };

    const chairs = objects.filter(
      (o) =>
        o.visible &&
        (o.type === 'chair' || o.templateId === 'tpl-chair-blue-folding')
    );
    // Pick up to 3 well-spaced chairs
    const seated = chairs.slice(0, 3).map((c, idx) => ({
      id: c.id,
      x: mmToM(c.positionMm.x),
      z: mmToM(c.positionMm.z),
      rotYRad: degToRad(c.rotationDeg.y || 0),
      shirtColor: ['#2563eb', '#0d9488', '#475569'][idx % 3],
      phase: idx * 1.4,
    }));

    const cnc = objects.find((o) => o.visible && o.type === 'cnc');
    const standing = cnc
      ? [
          {
            id: cnc.id,
            x: mmToM(cnc.positionMm.x) + Math.sin(degToRad(cnc.rotationDeg.y || 0)) * 0.78,
            z: mmToM(cnc.positionMm.z) + Math.cos(degToRad(cnc.rotationDeg.y || 0)) * 0.78,
            rotYRad: degToRad((cnc.rotationDeg.y || 0) + 180),
          },
        ]
      : [];

    // Place 2 glowing laptops on desk_parametric desks
    const desks = objects.filter(
      (o) => o.visible && (o.type === 'desk_parametric' || o.templateId === 'desk_grey_panel')
    );
    const laptops = desks.slice(0, 2).map((d) => ({
      id: d.id,
      x: mmToM(d.positionMm.x),
      y: mmToM(d.positionMm.y + d.dimensionsMm.height),
      z: mmToM(d.positionMm.z),
      rotYRad: degToRad(d.rotationDeg.y || 0),
    }));

    return { seated, standing, laptops };
  }, [objects, liveMode]);

  if (!liveMode) return null;

  return (
    <group>
      {actors.seated.map((p) => (
        <SeatedResearcher
          key={`seated-${p.id}`}
          x={p.x}
          z={p.z}
          rotYRad={p.rotYRad}
          shirtColor={p.shirtColor}
          phase={p.phase}
        />
      ))}
      {actors.standing.map((p) => (
        <StandingOperator
          key={`stand-${p.id}`}
          x={p.x}
          z={p.z}
          rotYRad={p.rotYRad}
        />
      ))}
      {actors.laptops.map((l) => (
        <GlowingLaptop
          key={`laptop-${l.id}`}
          x={l.x}
          y={l.y}
          z={l.z}
          rotYRad={l.rotYRad}
        />
      ))}
    </group>
  );
}
