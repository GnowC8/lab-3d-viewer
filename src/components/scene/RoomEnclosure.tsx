import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import type { RoomConfig } from '../../types/lab';
import { mmToM } from '../../utils/units';

interface RoomEnclosureProps {
  room: RoomConfig;
  showGrid: boolean;
  showAxes: boolean;
  showWalls: boolean;
  onFloorClick: () => void;
}

export function RoomEnclosure({
  room,
  showGrid,
  showAxes,
  showWalls,
  onFloorClick,
}: RoomEnclosureProps) {
  const w = mmToM(room.dimensionsMm.widthX);
  const d = mmToM(room.dimensionsMm.depthZ);
  const h = mmToM(room.dimensionsMm.heightY);
  const t = mmToM(room.wallThicknessMm || 150);
  const step = Math.max(0.1, mmToM(room.gridSpacingMm || 500));

  const gridLines = useMemo(() => {
    const minor: [number, number, number][][] = [];
    const major: [number, number, number][][] = [];
    const y = 0.002;

    for (let x = 0; x <= w + 0.0001; x += step) {
      const clampedX = Math.min(x, w);
      const isMajor = Math.abs(Math.round(clampedX) - clampedX) < 0.01;
      const seg: [number, number, number][] = [
        [clampedX, y, 0],
        [clampedX, y, d],
      ];
      (isMajor ? major : minor).push(seg);
    }

    for (let z = 0; z <= d + 0.0001; z += step) {
      const clampedZ = Math.min(z, d);
      const isMajor = Math.abs(Math.round(clampedZ) - clampedZ) < 0.01;
      const seg: [number, number, number][] = [
        [0, y, clampedZ],
        [w, y, clampedZ],
      ];
      (isMajor ? major : minor).push(seg);
    }

    return { minor, major };
  }, [w, d, step]);

  const floorOutline = useMemo<[number, number, number][]>(
    () => [
      [0, 0.003, 0],
      [w, 0.003, 0],
      [w, 0.003, d],
      [0, 0.003, d],
      [0, 0.003, 0],
    ],
    [w, d]
  );

  const axisLength = Math.min(1.6, Math.max(0.8, Math.min(w, d) * 0.25));

  return (
    <group>
      {/* Floor */}
      <mesh
        position={[w / 2, -0.025, d / 2]}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick();
        }}
      >
        <boxGeometry args={[w, 0.05, d]} />
        <meshStandardMaterial color="#1e293b" roughness={0.88} metalness={0.05} />
      </mesh>

      {/* Floor Perimeter Outline */}
      <Line points={floorOutline} color="#38bdf8" lineWidth={1.5} />

      {/* Millimeter / Meter Coordinate Grid */}
      {showGrid && (
        <group>
          {gridLines.minor.map((pts, i) => (
            <Line
              key={`minor-${i}`}
              points={pts}
              color="#2b3a50"
              lineWidth={0.75}
              transparent
              opacity={0.55}
            />
          ))}
          {gridLines.major.map((pts, i) => (
            <Line
              key={`major-${i}`}
              points={pts}
              color="#475d7a"
              lineWidth={1.1}
              transparent
              opacity={0.85}
            />
          ))}
        </group>
      )}

      {/* XYZ Coordinate Axes at Origin (0,0,0) */}
      {showAxes && (
        <group position={[0, 0.008, 0]}>
          <Line
            points={[
              [0, 0, 0],
              [axisLength, 0, 0],
            ]}
            color="#ef4444"
            lineWidth={2.5}
          />
          <Line
            points={[
              [0, 0, 0],
              [0, axisLength, 0],
            ]}
            color="#22c55e"
            lineWidth={2.5}
          />
          <Line
            points={[
              [0, 0, 0],
              [0, 0, axisLength],
            ]}
            color="#3b82f6"
            lineWidth={2.5}
          />
          <Html position={[axisLength + 0.12, 0.04, 0]} style={{ pointerEvents: 'none' }}>
            <span style={{ color: '#f87171', fontFamily: 'monospace', fontSize: 10, fontWeight: 700 }}>
              +X
            </span>
          </Html>
          <Html position={[0, axisLength + 0.12, 0]} style={{ pointerEvents: 'none' }}>
            <span style={{ color: '#4ade80', fontFamily: 'monospace', fontSize: 10, fontWeight: 700 }}>
              +Y
            </span>
          </Html>
          <Html position={[0, 0.04, axisLength + 0.12]} style={{ pointerEvents: 'none' }}>
            <span style={{ color: '#60a5fa', fontFamily: 'monospace', fontSize: 10, fontWeight: 700 }}>
              +Z
            </span>
          </Html>
        </group>
      )}

      {/* Room Walls */}
      {showWalls && (
        <group>
          {/* Back Wall (Z = 0) */}
          <mesh position={[w / 2, h / 2, -t / 2]} receiveShadow castShadow>
            <boxGeometry args={[w + t * 2, h, t]} />
            <meshStandardMaterial color="#334155" roughness={0.9} transparent opacity={0.85} />
          </mesh>

          {/* Left Wall (X = 0) */}
          <mesh position={[-t / 2, h / 2, d / 2]} receiveShadow castShadow>
            <boxGeometry args={[t, h, d]} />
            <meshStandardMaterial color="#2c3a4f" roughness={0.9} transparent opacity={0.82} />
          </mesh>

          {/* Right Wall (X = w) — semi-transparent cutaway */}
          <mesh position={[w + t / 2, h / 2, d / 2]} receiveShadow>
            <boxGeometry args={[t, h, d]} />
            <meshStandardMaterial
              color="#334155"
              roughness={0.9}
              transparent
              opacity={0.22}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Front Wall (Z = d) — low curb so interior stays unobstructed */}
          <mesh position={[w / 2, 0.075, d + t / 2]} receiveShadow>
            <boxGeometry args={[w + t * 2, 0.15, t]} />
            <meshStandardMaterial color="#475569" roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* Dimension Labels */}
      <Html position={[w / 2, 0.04, -0.35]} center style={{ pointerEvents: 'none' }}>
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid #334155',
            color: '#cbd5e1',
            padding: '2px 6px',
            borderRadius: 4,
            fontSize: 10,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          X: {room.dimensionsMm.widthX} mm
        </div>
      </Html>
      <Html position={[-0.45, 0.04, d / 2]} center style={{ pointerEvents: 'none' }}>
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.85)',
            border: '1px solid #334155',
            color: '#cbd5e1',
            padding: '2px 6px',
            borderRadius: 4,
            fontSize: 10,
            fontFamily: 'monospace',
            whiteSpace: 'nowrap',
          }}
        >
          Z: {room.dimensionsMm.depthZ} mm
        </div>
      </Html>
    </group>
  );
}
