import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges, Html, Line } from '@react-three/drei';
import type { CameraMode, Point2DMm, RoomConfig, RoomDoorMetadata } from '../../types/lab';
import { mmToM } from '../../utils/units';

interface RoomEnclosureProps {
  room: RoomConfig;
  cameraMode: CameraMode;
  showGrid: boolean;
  showAxes: boolean;
  showWalls: boolean;
  showLabels: boolean;
  onFloorClick: (pointM?: { x: number; y: number; z: number }) => void;
}

function InteractiveDoubleDoor({
  door,
  groupPos,
  groupRot,
  doorW,
  doorH,
  showLabels,
  cameraMode,
}: {
  door: RoomDoorMetadata;
  groupPos: [number, number, number];
  groupRot: [number, number, number];
  doorW: number;
  doorH: number;
  showLabels: boolean;
  cameraMode: CameraMode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const leftHingeRef = useRef<THREE.Group>(null);
  const rightHingeRef = useRef<THREE.Group>(null);

  const woodColor = door.color || '#7C4A2D';
  const frameColor = '#5B341E';
  const leafW = doorW / 2 - 0.025;
  const glassW = leafW * 0.34;
  const glassH = doorH * 0.62;
  const glassCenterY = doorH * 0.56;

  useFrame((_, delta) => {
    const targetAngle = isOpen ? Math.PI * 0.46 : 0;
    const speed = Math.min(1, delta * 7);
    if (leftHingeRef.current) {
      leftHingeRef.current.rotation.y = THREE.MathUtils.lerp(
        leftHingeRef.current.rotation.y,
        targetAngle,
        speed
      );
    }
    if (rightHingeRef.current) {
      rightHingeRef.current.rotation.y = THREE.MathUtils.lerp(
        rightHingeRef.current.rotation.y,
        -targetAngle,
        speed
      );
    }
  });

  return (
    <group
      position={groupPos}
      rotation={groupRot}
      onClick={(e) => {
        e.stopPropagation();
        setIsOpen((prev) => !prev);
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
      <mesh position={[0, doorH / 2, 0]} receiveShadow>
        <boxGeometry args={[0.032, doorH, doorW]} />
        <meshStandardMaterial color={frameColor} roughness={0.72} />
        <Edges color="#3E2213" threshold={15} />
      </mesh>

      {[-1, 1].map((side) => {
        const hingeZ = side * (doorW / 2 - 0.02);
        const leafOffsetZ = -side * (leafW / 2);
        return (
          <group
            key={side}
            ref={side === -1 ? leftHingeRef : rightHingeRef}
            position={[0.012, 0, hingeZ]}
          >
            <group position={[0, 0, leafOffsetZ]}>
              <mesh position={[0, doorH / 2 - 0.015, 0]} castShadow receiveShadow>
                <boxGeometry args={[0.024, doorH - 0.04, leafW - 0.01]} />
                <meshStandardMaterial
                  color={woodColor}
                  roughness={0.65}
                  metalness={0.05}
                  emissive={hovered ? '#7C4A2D' : '#000000'}
                  emissiveIntensity={hovered ? 0.18 : 0}
                />
                <Edges color={hovered ? '#0284c7' : '#4A2917'} threshold={15} />
              </mesh>
              <mesh position={[0.014, glassCenterY, 0]}>
                <boxGeometry args={[0.008, glassH, glassW]} />
                <meshStandardMaterial
                  color="#BFDBFE"
                  transparent
                  opacity={0.55}
                  roughness={0.12}
                  metalness={0.15}
                />
                <Edges color="#4A2917" threshold={15} />
              </mesh>
              <mesh position={[0.024, 1.05, -side * (leafW * 0.34)]}>
                <boxGeometry args={[0.016, 0.24, 0.016]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.2} />
              </mesh>
            </group>
          </group>
        );
      })}

      {(showLabels || hovered) && (
        <Html
          position={[0.14, cameraMode === 'top' ? 0.1 : doorH + 0.14, 0]}
          center
          style={{ pointerEvents: 'none' }}
        >
          <div
            style={{
              background: hovered ? 'rgba(2, 132, 199, 0.95)' : 'rgba(255, 255, 255, 0.94)',
              border: hovered ? '1px solid #0284c7' : '1px solid #7C4A2D',
              color: hovered ? '#ffffff' : '#5B341E',
              padding: '1px 6px',
              borderRadius: 4,
              fontSize: 9.5,
              fontFamily: 'monospace',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            {hovered
              ? `${door.id} — Click to ${isOpen ? 'Close' : 'Open'}`
              : `${door.id} (${door.widthMm} mm)`}
          </div>
        </Html>
      )}
    </group>
  );
}

/**
 * Intersect vertical line x = x0 with a simple closed polygon in XZ (mm),
 * returning sorted [zStart, zEnd] interior intervals.
 */
function clipVerticalLineToPolygon(poly: Point2DMm[], x0: number): [number, number][] {
  const zs: number[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    if (a.x === b.x) continue;
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    if (x0 >= minX && x0 < maxX) {
      const t = (x0 - a.x) / (b.x - a.x);
      zs.push(a.z + t * (b.z - a.z));
    }
  }
  zs.sort((u, v) => u - v);
  const segments: [number, number][] = [];
  for (let i = 0; i + 1 < zs.length; i += 2) {
    if (zs[i + 1] - zs[i] > 1) {
      segments.push([zs[i], zs[i + 1]]);
    }
  }
  return segments;
}

/**
 * Intersect horizontal line z = z0 with a simple closed polygon in XZ (mm),
 * returning sorted [xStart, xEnd] interior intervals.
 */
function clipHorizontalLineToPolygon(poly: Point2DMm[], z0: number): [number, number][] {
  const xs: number[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    if (a.z === b.z) continue;
    const minZ = Math.min(a.z, b.z);
    const maxZ = Math.max(a.z, b.z);
    if (z0 >= minZ && z0 < maxZ) {
      const t = (z0 - a.z) / (b.z - a.z);
      xs.push(a.x + t * (b.x - a.x));
    }
  }
  xs.sort((u, v) => u - v);
  const segments: [number, number][] = [];
  for (let i = 0; i + 1 < xs.length; i += 2) {
    if (xs[i + 1] - xs[i] > 1) {
      segments.push([xs[i], xs[i + 1]]);
    }
  }
  return segments;
}

export function RoomEnclosure({
  room,
  cameraMode,
  showGrid,
  showAxes,
  showWalls,
  showLabels,
  onFloorClick,
}: RoomEnclosureProps) {
  const widthX = room.dimensionsMm.widthX;
  const depthZ = room.dimensionsMm.depthZ;
  const w = mmToM(widthX);
  const d = mmToM(depthZ);
  const h = mmToM(room.dimensionsMm.heightY);
  const t = mmToM(room.wallThicknessMm || 150);

  // Active polygon footprint in mm (falls back to rectangle for backward compatibility)
  const polygonMm: Point2DMm[] = useMemo(() => {
    if (room.shapeType === 'polygon' && room.footprintPolygonMm && room.footprintPolygonMm.length >= 3) {
      return room.footprintPolygonMm;
    }
    return [
      { x: 0, z: 0 },
      { x: widthX, z: 0 },
      { x: widthX, z: depthZ },
      { x: 0, z: depthZ },
    ];
  }, [room.shapeType, room.footprintPolygonMm, widthX, depthZ]);

  // Extruded polygon floor geometry (top surface sits cleanly at Y = 0)
  const floorGeometry = useMemo(() => {
    const shape = new THREE.Shape();
    polygonMm.forEach((pt, idx) => {
      // Shape XY -> rotateX(-PI/2) maps (x, y) to world (x, 0, -y)
      const sx = mmToM(pt.x);
      const sy = -mmToM(pt.z);
      if (idx === 0) shape.moveTo(sx, sy);
      else shape.lineTo(sx, sy);
    });
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: false,
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -0.05, 0);
    return geo;
  }, [polygonMm]);

  // Closed perimeter outline in meters
  const floorOutline = useMemo<[number, number, number][]>(() => {
    const pts = polygonMm.map((p): [number, number, number] => [mmToM(p.x), 0.004, mmToM(p.z)]);
    if (pts.length > 0) pts.push(pts[0]);
    return pts;
  }, [polygonMm]);

  // 600 x 600 mm tile grid anchored at P0(0,0), strictly clipped to room polygon
  const tileSizeMm = room.tileGridMm?.tileSizeMm || room.gridSpacingMm || 600;
  const tilesCountX = room.tileGridMm?.tilesCountX ?? Math.floor(widthX / tileSizeMm);
  const tilesCountZ = room.tileGridMm?.tilesCountZ ?? Math.floor(depthZ / tileSizeMm);

  const tileGroutLines = useMemo(() => {
    const lines: [number, number, number][][] = [];
    const y = 0.0025;

    for (let xMm = tileSizeMm; xMm < widthX; xMm += tileSizeMm) {
      const segs = clipVerticalLineToPolygon(polygonMm, xMm);
      for (const [z1, z2] of segs) {
        lines.push([
          [mmToM(xMm), y, mmToM(z1)],
          [mmToM(xMm), y, mmToM(z2)],
        ]);
      }
    }

    for (let zMm = tileSizeMm; zMm < depthZ; zMm += tileSizeMm) {
      const segs = clipHorizontalLineToPolygon(polygonMm, zMm);
      for (const [x1, x2] of segs) {
        lines.push([
          [mmToM(x1), y, mmToM(zMm)],
          [mmToM(x2), y, mmToM(zMm)],
        ]);
      }
    }

    return lines;
  }, [polygonMm, widthX, depthZ, tileSizeMm]);

  // Compute walls strictly along the polygon edges (outward offset by wallThickness / 2)
  const wallSegments = useMemo(() => {
    let area2 = 0;
    for (let i = 0; i < polygonMm.length; i++) {
      const a = polygonMm[i];
      const b = polygonMm[(i + 1) % polygonMm.length];
      area2 += a.x * b.z - b.x * a.z;
    }
    const isClockwiseXZ = area2 > 0;

    return polygonMm.map((a, idx) => {
      const b = polygonMm[(idx + 1) % polygonMm.length];
      const dx = mmToM(b.x - a.x);
      const dz = mmToM(b.z - a.z);
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dz, dx);

      // Outward unit normal in XZ
      const nx = isClockwiseXZ ? dz / len : -dz / len;
      const nz = isClockwiseXZ ? -dx / len : dx / len;

      const midX = mmToM((a.x + b.x) / 2) + nx * (t / 2);
      const midZ = mmToM((a.z + b.z) / 2) + nz * (t / 2);

      const isFrontOuter = Math.abs(a.z - depthZ) < 1 && Math.abs(b.z - depthZ) < 1;
      const isRightOuter = Math.abs(a.x - widthX) < 1 && Math.abs(b.x - widthX) < 1;

      return {
        key: `wall-${idx}`,
        midX,
        midZ,
        len: len + t * 0.4,
        angle,
        isFrontOuter,
        isRightOuter,
      };
    });
  }, [polygonMm, t, widthX, depthZ]);

  const axisLength = Math.min(1.6, Math.max(0.9, Math.min(w, d) * 0.16));

  return (
    <group>
      {/* Polygon Floor — light cream lab tile (#F3EFE5) */}
      <mesh
        geometry={floorGeometry}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onFloorClick({ x: e.point.x, y: e.point.y, z: e.point.z });
        }}
      >
        <meshStandardMaterial color="#F3EFE5" roughness={0.85} metalness={0.02} />
      </mesh>

      {/* Floor Perimeter Outline */}
      <Line points={floorOutline} color="#64748B" lineWidth={1.8} />

      {/* 600 x 600 mm Floor Tile Grout Grid (#C5C5BF, clipped strictly to polygon) */}
      {showGrid && (
        <group>
          {tileGroutLines.map((pts, i) => (
            <Line
              key={`grout-${i}`}
              points={pts}
              color="#C5C5BF"
              lineWidth={1.15}
            />
          ))}
        </group>
      )}

      {/* Top View Tile Module Numbers (1..16 along X, 1..14 along Z) */}
      {showGrid && showLabels && cameraMode === 'top' && (
        <group>
          {Array.from({ length: tilesCountX }, (_, idx) => {
            const num = idx + 1;
            const xM = mmToM((idx + 0.5) * tileSizeMm);
            return (
              <Html key={`tx-${num}`} position={[xM, 0.02, -0.3]} center style={{ pointerEvents: 'none' }}>
                <span
                  style={{
                    color: '#475569',
                    fontFamily: 'monospace',
                    fontSize: 9.5,
                    fontWeight: 600,
                    background: 'rgba(255, 255, 255, 0.86)',
                    border: '1px solid #cbd5e1',
                    padding: '0 3px',
                    borderRadius: 2,
                  }}
                >
                  {num}
                </span>
              </Html>
            );
          })}

          {Array.from({ length: tilesCountZ }, (_, idx) => {
            const num = idx + 1;
            const zM = mmToM((idx + 0.5) * tileSizeMm);
            return (
              <Html key={`tz-${num}`} position={[-0.32, 0.02, zM]} center style={{ pointerEvents: 'none' }}>
                <span
                  style={{
                    color: '#475569',
                    fontFamily: 'monospace',
                    fontSize: 9.5,
                    fontWeight: 600,
                    background: 'rgba(255, 255, 255, 0.86)',
                    border: '1px solid #cbd5e1',
                    padding: '0 3px',
                    borderRadius: 2,
                  }}
                >
                  {num}
                </span>
              </Html>
            );
          })}
        </group>
      )}

      {/* Coordinate Axes at Origin P0(0,0,0) */}
      {showAxes && (
        <group position={[0, 0.012, 0]}>
          {/* +X arrow (Right) */}
          <Line
            points={[
              [0, 0, 0],
              [axisLength, 0, 0],
            ]}
            color="#ef4444"
            lineWidth={2.8}
          />
          <Line
            points={[
              [axisLength - 0.16, 0, -0.09],
              [axisLength, 0, 0],
              [axisLength - 0.16, 0, 0.09],
            ]}
            color="#ef4444"
            lineWidth={2.8}
          />

          {/* +Y (3D vertical) — shown in 3D/Entrance view */}
          {cameraMode !== 'top' && (
            <Line
              points={[
                [0, 0, 0],
                [0, axisLength, 0],
              ]}
              color="#22c55e"
              lineWidth={2.5}
            />
          )}

          {/* +Y (2D Top View, Down) / +Z (3D) arrow */}
          <Line
            points={[
              [0, 0, 0],
              [0, 0, axisLength],
            ]}
            color="#2563eb"
            lineWidth={2.8}
          />
          <Line
            points={[
              [-0.09, 0, axisLength - 0.16],
              [0, 0, axisLength],
              [0.09, 0, axisLength - 0.16],
            ]}
            color="#2563eb"
            lineWidth={2.8}
          />

          {showLabels && (
            <>
              <Html position={[axisLength + 0.18, 0.04, 0]} center style={{ pointerEvents: 'none' }}>
                <span
                  style={{
                    color: '#dc2626',
                    fontFamily: 'monospace',
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(255,255,255,0.88)',
                    padding: '0 3px',
                    borderRadius: 3,
                  }}
                >
                  X
                </span>
              </Html>
              {cameraMode !== 'top' && (
                <Html position={[0, axisLength + 0.14, 0]} center style={{ pointerEvents: 'none' }}>
                  <span style={{ color: '#16a34a', fontFamily: 'monospace', fontSize: 10, fontWeight: 700 }}>
                    +Y
                  </span>
                </Html>
              )}
              <Html position={[0, 0.04, axisLength + 0.2]} center style={{ pointerEvents: 'none' }}>
                <span
                  style={{
                    color: '#2563eb',
                    fontFamily: 'monospace',
                    fontSize: 11,
                    fontWeight: 700,
                    background: 'rgba(255,255,255,0.88)',
                    padding: '0 3px',
                    borderRadius: 3,
                  }}
                >
                  {cameraMode === 'top' ? 'Y' : '+Z'}
                </span>
              </Html>
            </>
          )}
        </group>
      )}

      {/* Top View "view" direction arrow pointing UP from inside room toward top entrance wall */}
      {cameraMode === 'top' && (
        <group position={[w * 0.45, 0.015, d * 0.52]}>
          <Line
            points={[
              [0, 0, 0.9],
              [0, 0, -0.9],
            ]}
            color="#0284c7"
            lineWidth={3}
          />
          <Line
            points={[
              [-0.22, 0, -0.58],
              [0, 0, -0.9],
              [0.22, 0, -0.58],
            ]}
            color="#0284c7"
            lineWidth={3}
          />
          <Html position={[0, 0.04, 1.18]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(224, 242, 254, 0.95)',
                border: '1px solid #0284c7',
                color: '#0369a1',
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontFamily: 'monospace',
                fontWeight: 700,
                whiteSpace: 'nowrap',
              }}
            >
              view ▲
            </div>
          </Html>
        </group>
      )}

      {/* Polygon Walls — Pure White (#FFFFFF) with crisp edges */}
      {showWalls && (
        <group>
          {wallSegments.map((seg) => {
            if (seg.isFrontOuter && cameraMode === 'perspective') {
              return (
                <mesh
                  key={seg.key}
                  position={[seg.midX, 0.09, seg.midZ]}
                  rotation={[0, -seg.angle, 0]}
                  receiveShadow
                >
                  <boxGeometry args={[seg.len, 0.18, t]} />
                  <meshStandardMaterial color="#F1F5F9" roughness={0.9} />
                  <Edges color="#94A3B8" threshold={15} />
                </mesh>
              );
            }
            if (seg.isRightOuter && cameraMode === 'perspective') {
              return (
                <mesh
                  key={seg.key}
                  position={[seg.midX, h / 2, seg.midZ]}
                  rotation={[0, -seg.angle, 0]}
                  receiveShadow
                >
                  <boxGeometry args={[seg.len, h, t]} />
                  <meshStandardMaterial
                    color="#FFFFFF"
                    roughness={0.92}
                    transparent
                    opacity={0.28}
                    depthWrite={false}
                    side={THREE.DoubleSide}
                  />
                  <Edges color="#CBD5E1" threshold={15} />
                </mesh>
              );
            }
            return (
              <mesh
                key={seg.key}
                position={[seg.midX, h / 2, seg.midZ]}
                rotation={[0, -seg.angle, 0]}
                receiveShadow
              >
                <boxGeometry args={[seg.len, h, t]} />
                <meshStandardMaterial color="#FFFFFF" roughness={0.92} />
                <Edges color="#CBD5E1" threshold={15} />
              </mesh>
            );
          })}

          {/* Light-blue translucent window panels (from room.windows metadata) */}
          {room.windows?.map((win) => {
            if (win.wall !== 'back') return null;
            const winW = mmToM(win.widthMm);
            const winH = mmToM(win.heightMm);
            const cx = mmToM(win.startAlongWallMm + win.widthMm / 2);
            const cy = mmToM(win.sillHeightMm + win.heightMm / 2);
            return (
              <mesh key={win.id} position={[cx, cy, 0.008]}>
                <boxGeometry args={[winW, winH, 0.025]} />
                <meshStandardMaterial
                  color="#93C5FD"
                  transparent
                  opacity={0.42}
                  roughness={0.15}
                  metalness={0.1}
                />
                <Edges color="#60A5FA" threshold={15} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* Entrance Wall Doors (supports wall = 'back' on Z=0 and wall = 'left' on X=0) */}
      {room.doors?.map((door) => {
        if (door.wall !== 'left' && door.wall !== 'back') return null;
        const alongM = mmToM(door.positionAlongWallMm);
        const doorW = mmToM(door.widthMm);
        const doorH = mmToM(door.heightMm || 2300);
        const isBack = door.wall === 'back';
        const groupPos: [number, number, number] = isBack ? [alongM, 0, 0.015] : [0.015, 0, alongM];
        const groupRot: [number, number, number] = isBack ? [0, -Math.PI / 2, 0] : [0, 0, 0];

        if (door.style === 'double_wood_glass') {
          return (
            <InteractiveDoubleDoor
              key={door.id}
              door={door}
              groupPos={groupPos}
              groupRot={groupRot}
              doorW={doorW}
              doorH={doorH}
              showLabels={showLabels}
              cameraMode={cameraMode}
            />
          );
        }

        // Fallback temporary marker
        const halfW = doorW / 2;
        return (
          <group key={door.id} position={groupPos} rotation={groupRot}>
            <Line
              points={[
                [0, 0.015, -halfW],
                [0, 0.015, halfW],
              ]}
              color="#D97706"
              lineWidth={4}
            />
          </group>
        );
      })}

      {/* Fixed Wall Fixtures (e.g. Whiteboard WB01 on wall='back' or wall='left') */}
      {room.wallFixtures?.map((fix) => {
        if ((fix.wall !== 'left' && fix.wall !== 'back') || fix.type !== 'whiteboard') return null;
        const alongM = mmToM(fix.positionAlongWallMm);
        const boardW = mmToM(fix.widthMm);
        const boardH = mmToM(fix.heightMm);
        const centerY = mmToM(fix.bottomElevationMm + fix.heightMm / 2);
        const bottomY = mmToM(fix.bottomElevationMm);
        const isBack = fix.wall === 'back';
        const groupPos: [number, number, number] = isBack ? [alongM, 0, 0.018] : [0.018, 0, alongM];
        const groupRot: [number, number, number] = isBack ? [0, -Math.PI / 2, 0] : [0, 0, 0];

        return (
          <group key={fix.id} position={groupPos} rotation={groupRot}>
            {/* Brushed Aluminum Perimeter Frame */}
            <mesh position={[0, centerY, 0]} castShadow receiveShadow>
              <boxGeometry args={[0.026, boardH, boardW]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.65} roughness={0.35} />
              <Edges color="#64748B" threshold={15} />
            </mesh>
            {/* Pure White Writing Surface */}
            <mesh position={[0.015, centerY, 0]} receiveShadow>
              <boxGeometry args={[0.008, boardH - 0.055, boardW - 0.055]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.22} metalness={0.02} />
            </mesh>
            {/* Bottom Aluminum Marker Tray */}
            <mesh position={[0.036, bottomY + 0.012, 0]} castShadow>
              <boxGeometry args={[0.05, 0.022, boardW * 0.72]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.6} roughness={0.35} />
            </mesh>
            {/* Whiteboard ID label */}
            {showLabels && (
              <Html
                position={[0.14, cameraMode === 'top' ? 0.1 : mmToM(fix.bottomElevationMm + fix.heightMm) + 0.12, 0]}
                center
                style={{ pointerEvents: 'none' }}
              >
                <div
                  style={{
                    background: 'rgba(255, 255, 255, 0.94)',
                    border: '1px solid #64748B',
                    color: '#334155',
                    padding: '1px 6px',
                    borderRadius: 4,
                    fontSize: 9.5,
                    fontFamily: 'monospace',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {fix.id} ({fix.widthMm}×{fix.heightMm})
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* Overall Dimension Labels */}
      {showLabels && (
        <>
          <Html position={[w / 2, 0.04, -0.78]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.92)',
                border: '1px solid #CBD5E1',
                color: '#334155',
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10,
                fontFamily: 'monospace',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              X: {widthX} mm ({tilesCountX}×{tileSizeMm} + {room.tileGridMm?.borderXMm ?? 0})
            </div>
          </Html>

          <Html position={[-0.95, 0.04, d / 2]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(255, 255, 255, 0.92)',
                border: '1px solid #CBD5E1',
                color: '#334155',
                padding: '2px 7px',
                borderRadius: 4,
                fontSize: 10,
                fontFamily: 'monospace',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              {cameraMode === 'top' ? 'Y' : 'Z'}: {depthZ} mm ({tilesCountZ}×{tileSizeMm} + {room.tileGridMm?.borderZMm ?? 0})
            </div>
          </Html>
        </>
      )}

      {/* Cutout Labels (placed inside the empty cutout zone, outside the floor polygon) */}
      {showLabels &&
        room.cutouts?.map((cutout) => {
        const cx =
          cutout.corner === 'front-left' || cutout.corner === 'back-left'
            ? mmToM(cutout.sizeXMm / 2)
            : mmToM(widthX - cutout.sizeXMm / 2);
        const cz =
          cutout.corner === 'front-left' || cutout.corner === 'front-right'
            ? mmToM(depthZ - cutout.sizeZMm / 2)
            : mmToM(cutout.sizeZMm / 2);

        return (
          <Html key={cutout.id} position={[cx, 0.06, cz]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(255, 251, 235, 0.94)',
                border: '1px dashed #D97706',
                color: '#92400E',
                padding: '2px 6px',
                borderRadius: 4,
                fontSize: 9.5,
                fontFamily: 'monospace',
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              Cutout {cutout.sizeXMm}×{cutout.sizeZMm} mm ({cutout.verificationStatus})
            </div>
          </Html>
        );
      })}
    </group>
  );
}
