import { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import type { WorkspaceZone } from '../../types/lab';
import { mmToM } from '../../utils/units';

interface WorkspaceZoneMeshProps {
  zone: WorkspaceZone;
  selected: boolean;
  onSelect: (id: string) => void;
}

export function WorkspaceZoneMesh({ zone, selected, onSelect }: WorkspaceZoneMeshProps) {
  if (!zone.visible) return null;

  const w = mmToM(zone.dimensionsMm.width);
  const d = mmToM(zone.dimensionsMm.depth);
  const x = mmToM(zone.positionMm.x);
  const z = mmToM(zone.positionMm.z);

  const borderPoints = useMemo<[number, number, number][]>(
    () => [
      [-w / 2, 0.006, -d / 2],
      [w / 2, 0.006, -d / 2],
      [w / 2, 0.006, d / 2],
      [-w / 2, 0.006, d / 2],
      [-w / 2, 0.006, -d / 2],
    ],
    [w, d]
  );

  return (
    <group position={[x, 0, z]}>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.004, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(zone.id);
        }}
      >
        <planeGeometry args={[w, d]} />
        <meshBasicMaterial
          color={zone.color}
          transparent
          opacity={selected ? Math.min(0.45, zone.opacity + 0.14) : zone.opacity}
          depthWrite={false}
        />
      </mesh>
      <Line
        points={borderPoints}
        color={selected ? '#ffffff' : zone.color}
        lineWidth={selected ? 2.2 : 1.4}
      />
      <Html position={[0, 0.02, -d / 2 + 0.14]} center style={{ pointerEvents: 'none' }}>
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.85)',
            border: `1px solid ${zone.color}`,
            color: '#f1f5f9',
            padding: '1px 6px',
            borderRadius: 4,
            fontSize: 10,
            fontWeight: 600,
            whiteSpace: 'nowrap',
          }}
        >
          {zone.name}
        </div>
      </Html>
    </group>
  );
}
