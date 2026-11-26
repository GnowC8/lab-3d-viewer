import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Edges, Html, TransformControls } from '@react-three/drei';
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

  if (obj.type === 'workbench' || obj.type === 'table') {
    const topThickness = Math.min(0.05, h * 0.08);
    const legSize = Math.min(0.05, Math.min(w, d) * 0.08);
    const legHeight = Math.max(0.05, h - topThickness);
    const xOff = w / 2 - legSize / 2 - 0.02;
    const zOff = d / 2 - legSize / 2 - 0.02;

    return (
      <group>
        {/* Tabletop */}
        <mesh position={[0, h - topThickness / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, topThickness, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.6} metalness={0.15} />
        </mesh>
        {/* 4 Legs */}
        {[
          [-xOff, legHeight / 2, -zOff],
          [xOff, legHeight / 2, -zOff],
          [-xOff, legHeight / 2, zOff],
          [xOff, legHeight / 2, zOff],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow>
            <boxGeometry args={[legSize, legHeight, legSize]} />
            <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.6} />
          </mesh>
        ))}
        {/* Lower utility shelf for workbench */}
        {obj.type === 'workbench' && (
          <mesh position={[0, Math.min(0.22, h * 0.25), 0]} castShadow receiveShadow>
            <boxGeometry args={[Math.max(0.1, w - 0.08), 0.025, Math.max(0.1, d - 0.08)]} />
            <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.35} />
          </mesh>
        )}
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

  const showGizmo = selected && !obj.locked && (transformMode === 'translate' || transformMode === 'rotate');

  const handleMouseDown = () => {
    onDraggingChange(true);
    onTransformStart();
  };

  const handleMouseUp = () => {
    onDraggingChange(false);
    if (!groupRef.current) return;
    const pos = groupRef.current.position;
    const rot = groupRef.current.rotation;

    const nextPosMm = {
      x: snapMm(mToMm(pos.x), snapStepMm, snapEnabled),
      y: Math.max(0, snapMm(mToMm(pos.y), snapStepMm, snapEnabled)),
      z: snapMm(mToMm(pos.z), snapStepMm, snapEnabled),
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
            <boxGeometry args={[w + 0.02, h + 0.02, d + 0.02]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color="#38bdf8" threshold={15} />
          </mesh>
        )}

        {/* Selected floating label */}
        {selected && (
          <Html position={[0, h + 0.18, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.92)',
                border: '1px solid #38bdf8',
                color: '#e2e8f0',
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10.5,
                fontFamily: 'monospace',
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
          showX={transformMode === 'translate'}
          showY={true}
          showZ={transformMode === 'translate'}
          translationSnap={snapEnabled ? mmToM(snapStepMm) : null}
          rotationSnap={snapEnabled ? degToRad(15) : null}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
        />
      )}
    </>
  );
}
