import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Html, Line, TransformControls } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import type {
  EditorMode,
  LabObject,
  Point2DMm,
  RoomConfig,
  TransformMode,
  WorkspaceZone,
  ZoneVisibilitySettings,
} from '../../types/lab';
import { degToRad, mToMm, mmToM, radToDeg, snapMm } from '../../utils/units';
import {
  computePolygonBBoxMm,
  getZoneLocalPolygonMm,
  isPolygonSelfIntersecting,
  localToWorldZonePointMm,
  snapPointToGridAndObjectsMm,
  worldToLocalZonePointMm,
} from '../../utils/zoneGeometry';

interface WorkspaceZoneMeshProps {
  zone: WorkspaceZone;
  selected: boolean;
  readOnly?: boolean;
  editorMode: EditorMode;
  transformMode: TransformMode;
  zoneVisibility: ZoneVisibilitySettings;
  snapEnabled: boolean;
  snapStepMm: number;
  objectSnapEnabled: boolean;
  objects: LabObject[];
  room: RoomConfig | null;
  onSelect: (id: string) => void;
  onTransformStart: () => void;
  onUpdateZone: (id: string, patch: Partial<WorkspaceZone>, pushHistory?: boolean) => void;
  onDraggingChange: (dragging: boolean) => void;
}

const NOOP_RAYCAST = () => null;

export function WorkspaceZoneMesh({
  zone,
  selected,
  readOnly = false,
  editorMode,
  transformMode,
  zoneVisibility,
  snapEnabled,
  snapStepMm,
  objectSnapEnabled,
  objects,
  room,
  onSelect,
  onTransformStart,
  onUpdateZone,
  onDraggingChange,
}: WorkspaceZoneMeshProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [draggingVertexIdx, setDraggingVertexIdx] = useState<number | null>(null);
  const [vertexError, setVertexError] = useState<string | null>(null);

  const localPts = useMemo(() => getZoneLocalPolygonMm(zone), [zone]);
  const shapeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    if (localPts.length >= 3) {
      // Shape is in XY, rotated -PI/2 around X so shape Y maps to -Z
      shape.moveTo(mmToM(localPts[0].x), -mmToM(localPts[0].z));
      for (let i = 1; i < localPts.length; i++) {
        shape.lineTo(mmToM(localPts[i].x), -mmToM(localPts[i].z));
      }
      shape.closePath();
    }
    return new THREE.ShapeGeometry(shape);
  }, [localPts]);

  const borderPoints = useMemo<[number, number, number][]>(() => {
    if (localPts.length < 2) return [];
    const pts = localPts.map((p): [number, number, number] => [mmToM(p.x), 0.008, mmToM(p.z)]);
    pts.push([mmToM(localPts[0].x), 0.008, mmToM(localPts[0].z)]);
    return pts;
  }, [localPts]);

  // Visibility resolution (must stay AFTER all hooks to obey React Rules of Hooks)
  if (!zone.visible) return null;
  if (zoneVisibility.viewMode === 'clean') return null;
  if (zoneVisibility.viewMode === 'selected' && !selected) return null;

  const showFill = zoneVisibility.showFill && (zone.showFill ?? true);
  const showBoundary = zoneVisibility.showBoundary && (zone.showBoundary ?? true);
  const showLabel = zoneVisibility.showName && (zone.showLabel ?? true);
  const showDesc =
    (zoneVisibility.viewMode === 'detail' || zoneVisibility.showDescription) &&
    (zone.showDescription ?? true) &&
    Boolean(zone.description?.trim());

  const x = mmToM(zone.positionMm.x);
  const z = mmToM(zone.positionMm.z);
  const rotY = degToRad(zone.rotationDeg ?? 0);

  const boundaryColor = selected ? '#0284c7' : zone.boundaryColor || zone.color;
  const boundaryWidth = selected ? Math.max(2.4, zone.boundaryWidth ?? 2) : zone.boundaryWidth ?? 2;
  const isDashed = (zone.boundaryStyle ?? 'dashed') === 'dashed';
  const fillOpacity = selected ? Math.min(0.45, zone.opacity + 0.1) : zone.opacity;

  const annStyle = zone.annotationStyle ?? 'floating';
  const annX = mmToM(zone.annotationPositionMm?.x ?? 0);
  const annZ = mmToM(zone.annotationPositionMm?.z ?? 0);
  const annHeightM =
    annStyle === 'floor' ? 0.02 : mmToM(zone.annotationHeightMm ?? (annStyle === 'callout' ? 1400 : 1100));
  const anchorX = mmToM(zone.calloutAnchorMm?.x ?? 0);
  const anchorZ = mmToM(zone.calloutAnchorMm?.z ?? 0);

  const isZoneInteractive = editorMode === 'zone' || readOnly;
  const canEdit = !readOnly && editorMode === 'zone' && selected && !zone.locked;
  const showGizmo = canEdit && (transformMode === 'translate' || transformMode === 'rotate');

  const handleGizmoMouseDown = () => {
    onDraggingChange(true);
    onTransformStart();
  };

  const handleGizmoMouseUp = () => {
    onDraggingChange(false);
    if (!groupRef.current) return;
    const pos = groupRef.current.position;
    const rot = groupRef.current.rotation;
    const nextX = snapMm(mToMm(pos.x), snapStepMm, snapEnabled);
    const nextZ = snapMm(mToMm(pos.z), snapStepMm, snapEnabled);
    const nextRotDeg = ((Math.round(radToDeg(rot.y)) % 360) + 360) % 360;
    onUpdateZone(
      zone.id,
      {
        positionMm: { x: nextX, z: nextZ },
        rotationDeg: nextRotDeg,
      },
      false
    );
  };

  const handleVertexPointerDown = (idx: number, e: ThreeEvent<PointerEvent>) => {
    if (!canEdit) return;
    e.stopPropagation();
    onTransformStart();
    onDraggingChange(true);
    setDraggingVertexIdx(idx);
    setVertexError(null);
  };

  const handleVertexDragMove = (e: ThreeEvent<PointerEvent>) => {
    if (draggingVertexIdx === null || !canEdit) return;
    e.stopPropagation();
    const worldPt: Point2DMm = {
      x: mToMm(e.point.x),
      z: mToMm(e.point.z),
    };
    const snappedWorld = snapPointToGridAndObjectsMm(worldPt, {
      snapEnabled,
      snapStepMm,
      objectSnapEnabled,
      objects,
      room,
    });
    const localPt = worldToLocalZonePointMm(snappedWorld, zone.positionMm, zone.rotationDeg ?? 0);

    if (zone.shapeType === 'polygon') {
      const nextVerts = localPts.map((v, i) =>
        i === draggingVertexIdx ? { x: Math.round(localPt.x), z: Math.round(localPt.z) } : v
      );
      if (isPolygonSelfIntersecting(nextVerts)) {
        setVertexError('Self-intersecting polygon');
        return;
      }
      setVertexError(null);
      onUpdateZone(zone.id, { verticesMm: nextVerts }, false);
    } else {
      // Rectangle corner resize: symmetric around center
      const nextW = Math.max(300, Math.round(Math.abs(localPt.x) * 2));
      const nextD = Math.max(300, Math.round(Math.abs(localPt.z) * 2));
      onUpdateZone(zone.id, { dimensionsMm: { width: nextW, depth: nextD } }, false);
    }
  };

  const handleVertexDragEnd = () => {
    if (draggingVertexIdx === null) return;
    setDraggingVertexIdx(null);
    setVertexError(null);
    onDraggingChange(false);
    // Re-center polygon vertices if polygon
    if (zone.shapeType === 'polygon' && zone.verticesMm && zone.verticesMm.length >= 3) {
      const bbox = computePolygonBBoxMm(zone.verticesMm);
      if (Math.abs(bbox.centerX) > 5 || Math.abs(bbox.centerZ) > 5) {
        const worldCenter = localToWorldZonePointMm(
          { x: bbox.centerX, z: bbox.centerZ },
          zone.positionMm,
          zone.rotationDeg ?? 0
        );
        const recentered = zone.verticesMm.map((v) => ({
          x: Math.round(v.x - bbox.centerX),
          z: Math.round(v.z - bbox.centerZ),
        }));
        onUpdateZone(
          zone.id,
          {
            positionMm: { x: Math.round(worldCenter.x), z: Math.round(worldCenter.z) },
            verticesMm: recentered,
          },
          false
        );
      }
    }
  };

  const handleInsertVertex = (edgeIdx: number, e: ThreeEvent<MouseEvent>) => {
    if (!canEdit || zone.shapeType !== 'polygon') return;
    e.stopPropagation();
    const a = localPts[edgeIdx];
    const b = localPts[(edgeIdx + 1) % localPts.length];
    const mid: Point2DMm = {
      x: Math.round((a.x + b.x) / 2),
      z: Math.round((a.z + b.z) / 2),
    };
    const nextVerts = [...localPts];
    nextVerts.splice(edgeIdx + 1, 0, mid);
    onUpdateZone(zone.id, { verticesMm: nextVerts }, true);
  };

  return (
    <>
      <group ref={groupRef} position={[x, 0, z]} rotation={[0, rotY, 0]}>
        {/* Semi-transparent floor overlay */}
        {showFill && (
          <mesh
            geometry={shapeGeo}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.004, 0]}
            raycast={isZoneInteractive ? undefined : NOOP_RAYCAST}
            onClick={(e) => {
              if (!isZoneInteractive) return;
              e.stopPropagation();
              onSelect(zone.id);
            }}
          >
            <meshBasicMaterial
              color={zone.color}
              transparent
              opacity={fillOpacity}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
              polygonOffsetUnits={-2}
            />
          </mesh>
        )}

        {/* Boundary line */}
        {showBoundary && borderPoints.length >= 2 && (
          <Line
            points={borderPoints}
            color={boundaryColor}
            lineWidth={boundaryWidth}
            dashed={isDashed}
            dashSize={0.18}
            gapSize={0.1}
          />
        )}

        {/* Zone Annotation */}
        {showLabel && (
          <>
            {annStyle === 'callout' && (
              <Line
                points={[
                  [anchorX, 0.015, anchorZ],
                  [annX, annHeightM, annZ],
                ]}
                color={boundaryColor}
                lineWidth={1.6}
              />
            )}

            <Html
              position={[annX, annHeightM, annZ]}
              center
              style={{ pointerEvents: isZoneInteractive ? 'auto' : 'none' }}
            >
              {annStyle === 'callout' ? (
                <div
                  onClick={(e) => {
                    if (!isZoneInteractive) return;
                    e.stopPropagation();
                    onSelect(zone.id);
                  }}
                  style={{
                    background: 'rgba(255, 255, 255, 0.96)',
                    border: `1.5px solid ${zone.color}`,
                    borderLeft: `5px solid ${zone.color}`,
                    color: '#0f172a',
                    padding: '6px 10px',
                    borderRadius: 6,
                    minWidth: 150,
                    maxWidth: 240,
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.14)',
                    fontFamily: 'system-ui, -apple-system, sans-serif',
                    cursor: isZoneInteractive ? 'pointer' : 'default',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700 }}>
                    <span
                      style={{
                        background: zone.color,
                        color: '#fff',
                        padding: '1px 5px',
                        borderRadius: 3,
                        fontSize: 10,
                        fontFamily: 'monospace',
                      }}
                    >
                      {zone.id}
                    </span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {zone.name}
                    </span>
                  </div>
                  {showDesc && zone.description && (
                    <div style={{ marginTop: 4, fontSize: 10.5, color: '#475569', lineHeight: 1.35 }}>
                      {zone.description}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onClick={(e) => {
                    if (!isZoneInteractive) return;
                    e.stopPropagation();
                    onSelect(zone.id);
                  }}
                  style={{
                    background:
                      annStyle === 'floor' ? 'rgba(255, 255, 255, 0.88)' : 'rgba(15, 23, 42, 0.86)',
                    border: `1.5px solid ${zone.color}`,
                    color: annStyle === 'floor' ? '#0f172a' : '#f8fafc',
                    padding: '2px 8px',
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.16)',
                    cursor: isZoneInteractive ? 'pointer' : 'default',
                  }}
                >
                  <span>
                    {zone.id} – {zone.name}
                  </span>
                  {showDesc && zone.description && (
                    <div
                      style={{
                        fontSize: 9.5,
                        fontWeight: 400,
                        color: annStyle === 'floor' ? '#475569' : '#cbd5e1',
                        marginTop: 1,
                        maxWidth: 200,
                        whiteSpace: 'normal',
                      }}
                    >
                      {zone.description}
                    </div>
                  )}
                </div>
              )}
            </Html>
          </>
        )}

        {/* Interactive Vertex / Corner Handles when selected in Zone mode & unlocked */}
        {canEdit &&
          localPts.map((pt, idx) => (
            <mesh
              key={`v-${idx}`}
              position={[mmToM(pt.x), 0.035, mmToM(pt.z)]}
              onPointerDown={(e) => handleVertexPointerDown(idx, e)}
            >
              <boxGeometry args={[0.09, 0.04, 0.09]} />
              <meshBasicMaterial
                color={draggingVertexIdx === idx ? '#f59e0b' : '#ffffff'}
              />
            </mesh>
          ))}

        {/* Midpoint '+' handles to insert vertices on Polygon Zones */}
        {canEdit &&
          zone.shapeType === 'polygon' &&
          localPts.map((pt, idx) => {
            const next = localPts[(idx + 1) % localPts.length];
            const mx = mmToM((pt.x + next.x) / 2);
            const mz = mmToM((pt.z + next.z) / 2);
            return (
              <mesh
                key={`mid-${idx}`}
                position={[mx, 0.03, mz]}
                onClick={(e) => handleInsertVertex(idx, e)}
              >
                <sphereGeometry args={[0.035, 10, 10]} />
                <meshBasicMaterial color="#0284c7" />
              </mesh>
            );
          })}

        {vertexError && (
          <Html position={[0, 0.4, 0]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: '#dc2626',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 10.5,
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              {vertexError}
            </div>
          </Html>
        )}
      </group>

      {/* Full-floor invisible capture plane while dragging a vertex */}
      {draggingVertexIdx !== null && (
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[5, 0.02, 5]}
          onPointerMove={handleVertexDragMove}
          onPointerUp={handleVertexDragEnd}
        >
          <planeGeometry args={[100, 100]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}

      {/* TransformControls for Move & Rotate */}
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
          onMouseDown={handleGizmoMouseDown}
          onMouseUp={handleGizmoMouseUp}
        />
      )}
    </>
  );
}
