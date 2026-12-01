import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Edges, Html, Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { type InspectorView, useLabStore } from '../../store/useLabStore';
import { mToMm, mmToM } from '../../utils/units';
import { findSupportingTableSurface } from '../../utils/surfacePlacement';
import { evaluateLayoutSafety } from '../../utils/collisionCheck';
import {
  computeSmartDistances,
  getObjectObb2D,
  getObjectSnapCandidates,
  getRoomPolygonMm,
  raycastRoomWallMm,
} from '../../utils/geometryMath';
import { RoomEnclosure } from './RoomEnclosure';
import { WorkspaceZoneMesh } from './WorkspaceZoneMesh';
import { ZoneCreationOverlay } from './ZoneCreationOverlay';
import { ParametricGeometryBody, ParametricObject } from './ParametricObject';
import { DimensionOverlays } from './DimensionOverlays';
import { LabPeopleLayer } from './LabPeopleLayer';
import { HumanInstanceMesh } from './HumanInstanceMesh';
import { HumanContextMenu } from '../ui/HumanContextMenu';
import type { DimensionAnchor, LabObject } from '../../types/lab';

function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const cameraMode = useLabStore((s) => s.cameraMode);
  const cameraResetTick = useLabStore((s) => s.cameraResetTick);
  const cameraFocusTarget = useLabStore((s) => s.cameraFocusTarget);
  const isDraggingTransform = useLabStore((s) => s.isDraggingTransform);
  const inspectedObjectId = useLabStore((s) => s.inspectedObjectId);
  const inspectorView = useLabStore((s) => s.inspectorView);
  const inspectorViewTick = useLabStore((s) => s.inspectorViewTick);

  useEffect(() => {
    if (!inspectedObjectId || !layout || !controlsRef.current) return;
    const obj = layout.objects.find((o) => o.id === inspectedObjectId);
    if (!obj) return;

    const w = mmToM(obj.dimensionsMm.width);
    const d = mmToM(obj.dimensionsMm.depth);
    const h = mmToM(obj.dimensionsMm.height);
    const span = Math.max(w, d, h, 0.75);
    const targetY = h * 0.48;
    const dist = span * 1.95;

    if (inspectorView === 'front') {
      camera.position.set(0, targetY, dist);
      controlsRef.current.target.set(0, targetY, 0);
    } else if (inspectorView === 'rear') {
      camera.position.set(0, targetY, -dist);
      controlsRef.current.target.set(0, targetY, 0);
    } else if (inspectorView === 'left') {
      camera.position.set(-dist, targetY, 0);
      controlsRef.current.target.set(0, targetY, 0);
    } else if (inspectorView === 'right') {
      camera.position.set(dist, targetY, 0);
      controlsRef.current.target.set(0, targetY, 0);
    } else if (inspectorView === 'top') {
      camera.position.set(0, h + dist * 1.05, 0.01);
      controlsRef.current.target.set(0, targetY * 0.5, 0);
    } else {
      camera.position.set(dist * 0.72, targetY + dist * 0.48, dist * 0.78);
      controlsRef.current.target.set(0, targetY, 0);
    }
    controlsRef.current.enableRotate = true;
    controlsRef.current.update();
  }, [camera, inspectedObjectId, inspectorView, inspectorViewTick, layout]);

  useEffect(() => {
    if (inspectedObjectId) return;
    if (!cameraFocusTarget || !controlsRef.current) return;
    const tx = mmToM(cameraFocusTarget.xMm);
    const ty = mmToM(cameraFocusTarget.yMm);
    const tz = mmToM(cameraFocusTarget.zMm);
    const span = Math.max(2.0, mmToM(cameraFocusTarget.spanMm));

    if (cameraMode === 'top') {
      camera.position.set(tx, span * 1.8, tz + 0.01);
      controlsRef.current.target.set(tx, 0, tz);
    } else {
      camera.position.set(tx + span * 0.85, span * 0.9, tz + span * 0.95);
      controlsRef.current.target.set(tx, ty + 0.2, tz);
    }
    controlsRef.current.update();
  }, [camera, cameraFocusTarget, cameraMode, inspectedObjectId]);

  useEffect(() => {
    if (inspectedObjectId) return;
    if (!room || !controlsRef.current) return;
    const w = mmToM(room.dimensionsMm.widthX);
    const d = mmToM(room.dimensionsMm.depthZ);
    const maxSpan = Math.max(w, d, 4);
    const cx = w / 2;
    const cz = d / 2;

    if (cameraMode === 'top') {
      camera.position.set(cx, maxSpan * 1.75, cz + 0.01);
      controlsRef.current.target.set(cx, 0, cz);
      controlsRef.current.enableRotate = false;
      controlsRef.current.update();
    } else if (cameraMode === 'entrance') {
      // Standing inside the lab looking UP toward top entrance wall Z = 0
      const wallMidX = 3.49;
      camera.position.set(wallMidX, 1.75, 6.2);
      controlsRef.current.target.set(wallMidX, 1.45, 0);
      controlsRef.current.enableRotate = true;
      controlsRef.current.update();
    } else {
      camera.position.set(cx + maxSpan * 0.72, maxSpan * 0.72, cz + maxSpan * 0.95);
      controlsRef.current.target.set(cx, 0.3, cz);
      controlsRef.current.enableRotate = true;
      controlsRef.current.update();
    }
  }, [camera, cameraMode, cameraResetTick, inspectedObjectId, room?.dimensionsMm.widthX, room?.dimensionsMm.depthZ]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingTransform}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.02}
      minDistance={inspectedObjectId ? 0.35 : 0.8}
      maxDistance={45}
    />
  );
}

function ModelInspectorStage({
  obj,
  liveMode,
  showBounds,
}: {
  obj: LabObject;
  liveMode: boolean;
  showBounds: boolean;
}) {
  const w = mmToM(obj.dimensionsMm.width);
  const d = mmToM(obj.dimensionsMm.depth);
  const h = mmToM(obj.dimensionsMm.height);
  const span = Math.max(w, d, 1.2);
  const gridSize = Math.ceil(span * 2.6);
  const pad = 0.14;

  return (
    <group>
      {/* Studio inspection floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} receiveShadow>
        <circleGeometry args={[gridSize * 0.85, 64]} />
        <meshStandardMaterial color="#EEF2F6" roughness={0.92} metalness={0.04} />
      </mesh>
      <gridHelper args={[gridSize, Math.max(10, gridSize * 5), '#94A3B8', '#CBD5E1']} position={[0, 0.001, 0]} />

      {/* Isolated Model centered at (0,0,0) */}
      <ParametricGeometryBody obj={obj} baseColor={obj.color} liveMode={Boolean(obj.liveActive)} />

      {/* Bounding Box + W / D / H Dimension Guides */}
      {showBounds && (
        <group>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, d]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            <Edges color="#0284C7" threshold={15} />
          </mesh>

          {/* Width (X) */}
          <Line
            points={[
              [-w / 2, 0.015, d / 2 + pad],
              [w / 2, 0.015, d / 2 + pad],
            ]}
            color="#0284C7"
            lineWidth={1.6}
          />
          <Html position={[0, 0.02, d / 2 + pad + 0.04]} center style={{ pointerEvents: 'none' }}>
            <div className="inspector-dim-pill">W: {obj.dimensionsMm.width} mm</div>
          </Html>

          {/* Depth (Z) */}
          <Line
            points={[
              [w / 2 + pad, 0.015, -d / 2],
              [w / 2 + pad, 0.015, d / 2],
            ]}
            color="#059669"
            lineWidth={1.6}
          />
          <Html position={[w / 2 + pad + 0.04, 0.02, 0]} center style={{ pointerEvents: 'none' }}>
            <div className="inspector-dim-pill" style={{ borderColor: '#059669', color: '#065F46' }}>
              D: {obj.dimensionsMm.depth} mm
            </div>
          </Html>

          {/* Height (Y) */}
          <Line
            points={[
              [-w / 2 - pad, 0, d / 2 + pad],
              [-w / 2 - pad, h, d / 2 + pad],
            ]}
            color="#D97706"
            lineWidth={1.6}
          />
          <Html position={[-w / 2 - pad - 0.04, h / 2, d / 2 + pad]} center style={{ pointerEvents: 'none' }}>
            <div className="inspector-dim-pill" style={{ borderColor: '#D97706', color: '#92400E' }}>
              H: {obj.dimensionsMm.height} mm
            </div>
          </Html>
        </group>
      )}
    </group>
  );
}

export function Viewport3D() {
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const selection = useLabStore((s) => s.selection);
  const cameraMode = useLabStore((s) => s.cameraMode);
  const transformMode = useLabStore((s) => s.transformMode);
  const snapEnabled = useLabStore((s) => s.snapEnabled);
  const snapStepMm = useLabStore((s) => s.snapStepMm);
  const showGrid = useLabStore((s) => s.showGrid);
  const showAxes = useLabStore((s) => s.showAxes);
  const showWalls = useLabStore((s) => s.showWalls);
  const showZones = useLabStore((s) => s.showZones);
  const showStatusColors = useLabStore((s) => s.showStatusColors);
  const showLabels = useLabStore((s) => s.showLabels);
  const showSafetyCheck = useLabStore((s) => s.showSafetyCheck);
  const liveMode = useLabStore((s) => s.liveMode);
  const objectSnapEnabled = useLabStore((s) => s.objectSnapEnabled);
  const editorMode = useLabStore((s) => s.editorMode);
  const viewerMode = useLabStore((s) => s.viewerMode);
  const zoneCreationTool = useLabStore((s) => s.zoneCreationTool);
  const zoneVisibility = useLabStore((s) => s.zoneVisibility);

  const setSelection = useLabStore((s) => s.setSelection);
  const setEditorMode = useLabStore((s) => s.setEditorMode);
  const setTransformMode = useLabStore((s) => s.setTransformMode);
  const toggleViewOption = useLabStore((s) => s.toggleViewOption);
  const rotateObjectBy = useLabStore((s) => s.rotateObjectBy);
  const duplicateObject = useLabStore((s) => s.duplicateObject);
  const deleteObject = useLabStore((s) => s.deleteObject);
  const pushHistorySnapshot = useLabStore((s) => s.pushHistorySnapshot);
  const updateObject = useLabStore((s) => s.updateObject);
  const updateZone = useLabStore((s) => s.updateZone);
  const members = useLabStore((s) => s.members);
  const updateHumanInstance = useLabStore((s) => s.updateHumanInstance);
  const setIsDraggingTransform = useLabStore((s) => s.setIsDraggingTransform);
  const [humanMenu, setHumanMenu] = useState<{ id: string; x: number; y: number } | null>(null);

  const inspectedObjectId = useLabStore((s) => s.inspectedObjectId);
  const inspectorView = useLabStore((s) => s.inspectorView);
  const setInspectedObjectId = useLabStore((s) => s.setInspectedObjectId);
  const setInspectorView = useLabStore((s) => s.setInspectorView);
  const contextMenu = useLabStore((s) => s.contextMenu);
  const setContextMenu = useLabStore((s) => s.setContextMenu);
  const [inspectorShowBounds, setInspectorShowBounds] = useState(true);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (contextMenu) {
          setContextMenu(null);
        } else if (inspectedObjectId) {
          setInspectedObjectId(null);
        }
      }
    };
    const onWindowClick = () => {
      if (contextMenu) setContextMenu(null);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('click', onWindowClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('click', onWindowClick);
    };
  }, [contextMenu, inspectedObjectId, setContextMenu, setInspectedObjectId]);

  const library = useLabStore((s) => s.library);
  const addObjectFromTemplate = useLabStore((s) => s.addObjectFromTemplate);
  const dimToolActive = useLabStore((s) => s.dimToolActive);
  const dimToolMode = useLabStore((s) => s.dimToolMode);
  const dimPendingAnchor = useLabStore((s) => s.dimPendingAnchor);
  const setDimPendingAnchor = useLabStore((s) => s.setDimPendingAnchor);
  const addDimension = useLabStore((s) => s.addDimension);

  const handleDimObjectPick = (objectId: string) => {
    if (!room || !layout) return;
    const obj = layout.objects.find((o) => o.id === objectId);
    if (!obj) return;

    if (dimToolMode === 'object') {
      const hw = obj.dimensionsMm.width / 2;
      const hd = obj.dimensionsMm.depth / 2;
      addDimension({
        mode: 'linear',
        label: 'W',
        persistent: true,
        anchorA: { kind: 'object', objectId: obj.id, pointMm: { x: -hw, y: obj.dimensionsMm.height, z: hd + 80 } },
        anchorB: { kind: 'object', objectId: obj.id, pointMm: { x: hw, y: obj.dimensionsMm.height, z: hd + 80 } },
      });
      addDimension({
        mode: 'linear',
        label: 'D',
        persistent: true,
        anchorA: { kind: 'object', objectId: obj.id, pointMm: { x: hw + 80, y: obj.dimensionsMm.height, z: -hd } },
        anchorB: { kind: 'object', objectId: obj.id, pointMm: { x: hw + 80, y: obj.dimensionsMm.height, z: hd } },
      });
      return;
    }

    if (dimToolMode === 'wall') {
      const dists = computeSmartDistances(obj, layout.objects, room).filter((d) => d.targetKind === 'wall');
      const nearest = dists.sort((a, b) => a.distanceMm - b.distanceMm)[0];
      if (nearest) {
        addDimension({
          mode: 'wall',
          label: 'Wall',
          persistent: true,
          anchorA: { kind: 'point', pointMm: nearest.startMm },
          anchorB: { kind: 'wall', pointMm: nearest.endMm },
        });
      }
      return;
    }

    const anchor: DimensionAnchor = {
      kind: 'object',
      objectId: obj.id,
      snapKind: 'center',
      pointMm: { x: 0, y: 20, z: 0 },
    };

    if (!dimPendingAnchor) {
      setDimPendingAnchor(anchor);
    } else {
      if (dimToolMode === 'clearance' && dimPendingAnchor.objectId && dimPendingAnchor.objectId !== obj.id) {
        const objA = layout.objects.find((o) => o.id === dimPendingAnchor.objectId);
        if (objA) {
          const obbA = getObjectObb2D(objA);
          const obbB = getObjectObb2D(obj);
          const dx = obbB.centerX - obbA.centerX;
          const dz = obbB.centerZ - obbA.centerZ;
          const useX = Math.abs(dx) >= Math.abs(dz);
          const sign = (useX ? dx : dz) >= 0 ? 1 : -1;
          const aLocal = useX ? { x: sign * obbA.halfW, y: 25, z: 0 } : { x: 0, y: 25, z: sign * obbA.halfD };
          const bLocal = useX ? { x: -sign * obbB.halfW, y: 25, z: 0 } : { x: 0, y: 25, z: -sign * obbB.halfD };
          addDimension({
            mode: 'clearance',
            label: 'Clear',
            persistent: true,
            anchorA: { kind: 'object', objectId: objA.id, pointMm: aLocal },
            anchorB: { kind: 'object', objectId: obj.id, pointMm: bLocal },
          });
          setDimPendingAnchor(null);
          return;
        }
      }

      addDimension({
        mode: dimToolMode,
        persistent: true,
        anchorA: dimPendingAnchor,
        anchorB: anchor,
      });
      setDimPendingAnchor(null);
    }
  };

  const handleDimFloorPick = (worldPtM?: { x: number; y: number; z: number }) => {
    if (!dimToolActive || !worldPtM || !room || !layout) {
      setSelection({ kind: 'room' });
      return;
    }
    const rawX = mToMm(worldPtM.x);
    const rawZ = mToMm(worldPtM.z);
    let snappedPt = { x: Math.round(rawX), y: 20, z: Math.round(rawZ) };
    let anchor: DimensionAnchor = { kind: 'point', pointMm: snappedPt };

    // Snap to nearest object corner/midpoint/center within 220 mm
    let bestD = 220;
    for (const o of layout.objects) {
      for (const c of getObjectSnapCandidates(o)) {
        const dist = Math.hypot(c.pointMm.x - rawX, c.pointMm.z - rawZ);
        if (dist < bestD) {
          bestD = dist;
          snappedPt = c.pointMm;
          anchor = {
            kind: 'object',
            objectId: o.id,
            snapKind: c.kind,
            pointMm: c.localOffsetMm || { x: 0, y: 20, z: 0 },
          };
        }
      }
    }

    // Or snap to nearest wall boundary if closer
    const poly = getRoomPolygonMm(room);
    for (const [dx, dz] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ]) {
      const wd = raycastRoomWallMm(rawX, rawZ, dx, dz, poly);
      if (wd !== null && wd < bestD) {
        bestD = wd;
        snappedPt = { x: Math.round(rawX + dx * wd), y: 20, z: Math.round(rawZ + dz * wd) };
        anchor = { kind: 'wall', snapKind: 'wall', pointMm: snappedPt };
      }
    }

    if (!dimPendingAnchor) {
      setDimPendingAnchor({ ...anchor, pointMm: snappedPt });
    } else {
      addDimension({
        mode: dimToolMode,
        persistent: true,
        anchorA: dimPendingAnchor,
        anchorB: anchor,
      });
      setDimPendingAnchor(null);
    }
  };

  if (!room || !layout) {
    return (
      <div className="viewport-container" style={{ display: 'grid', placeItems: 'center', color: '#94a3b8' }}>
        Loading 3D scene...
      </div>
    );
  }

  const safetyReport = useMemo(() => {
    if (!showSafetyCheck || !layout) return null;
    return evaluateLayoutSafety(layout.objects, { minAisleMm: 600 });
  }, [showSafetyCheck, layout]);

  const inspectedObj = inspectedObjectId
    ? layout.objects.find((o) => o.id === inspectedObjectId) ?? null
    : null;
  const contextObj = contextMenu
    ? layout.objects.find((o) => o.id === contextMenu.objectId) ?? null
    : null;

  const inspectorViews: { id: InspectorView; label: string }[] = [
    { id: 'isometric', label: 'Iso' },
    { id: 'front', label: 'Front' },
    { id: 'rear', label: 'Rear' },
    { id: 'left', label: 'Left' },
    { id: 'right', label: 'Right' },
    { id: 'top', label: 'Top' },
  ];

  return (
    <div
      className="viewport-container"
      onContextMenu={(e) => e.preventDefault()}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('application/lab-template-id')) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }
      }}
      onDrop={(e) => {
        const templateId = e.dataTransfer.getData('application/lab-template-id');
        if (!templateId || !library) return;
        e.preventDefault();
        const tpl = library.templates.find((t) => t.templateId === templateId);
        if (tpl) {
          addObjectFromTemplate(tpl);
        }
      }}
    >
      {inspectedObj ? (
        <>
          <div className="viewport-overlay-top" style={{ flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="viewport-pill"
              onClick={() => setInspectedObjectId(null)}
              style={{
                cursor: 'pointer',
                background: '#0F172A',
                color: '#F8FAFC',
                borderColor: '#0F172A',
                fontWeight: 600,
              }}
            >
              ← Back to Lab (Esc)
            </button>

            <div className="viewport-pill" style={{ gap: 6 }}>
              <strong style={{ color: '#0F172A' }}>{inspectedObj.name}</strong>
              <span style={{ fontFamily: 'monospace', fontSize: 11, color: '#64748B' }}>
                {inspectedObj.templateId ?? inspectedObj.type}
              </span>
            </div>

            <div className="viewport-pill" style={{ gap: 3, padding: '3px 6px' }}>
              {inspectorViews.map((v) => {
                const active = inspectorView === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setInspectorView(v.id)}
                    style={{
                      border: 'none',
                      borderRadius: 4,
                      padding: '3px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: active ? '#0284C7' : 'transparent',
                      color: active ? '#FFFFFF' : '#334155',
                    }}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="viewport-pill"
              onClick={() => setInspectorShowBounds((b) => !b)}
              style={{
                cursor: 'pointer',
                borderColor: inspectorShowBounds ? '#0284C7' : '#CBD5E1',
                background: inspectorShowBounds ? '#EFF6FF' : 'rgba(255,255,255,0.92)',
                color: inspectorShowBounds ? '#0284C7' : '#334155',
                fontWeight: 600,
              }}
            >
              {inspectorShowBounds ? '✓ Dimensions' : 'Dimensions'}
            </button>

            <button
              type="button"
              className="viewport-pill"
              onClick={() =>
                updateObject(
                  inspectedObj.id,
                  { liveActive: !inspectedObj.liveActive },
                  { pushHistory: false, persist: true }
                )
              }
              style={{
                cursor: 'pointer',
                borderColor: inspectedObj.liveActive ? '#16A34A' : '#CBD5E1',
                background: inspectedObj.liveActive ? '#F0FDF4' : 'rgba(255,255,255,0.92)',
                color: inspectedObj.liveActive ? '#15803D' : '#334155',
                fontWeight: 600,
              }}
            >
              {inspectedObj.liveActive ? '● Live Animation' : '○ Live Animation'}
            </button>
          </div>

          <div
            style={{
              position: 'absolute',
              left: 12,
              bottom: 38,
              zIndex: 25,
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #CBD5E1',
              borderRadius: 8,
              padding: '10px 12px',
              minWidth: 225,
              maxWidth: 280,
              boxShadow: '0 6px 18px rgba(15, 23, 42, 0.12)',
              fontSize: 11.5,
              color: '#0F172A',
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 6, display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>Model Specifications</span>
              <span
                style={{
                  fontSize: 10,
                  textTransform: 'uppercase',
                  padding: '1px 6px',
                  borderRadius: 4,
                  background: inspectedObj.verificationStatus === 'measured' ? '#DCFCE7' : '#FEF3C7',
                  color: inspectedObj.verificationStatus === 'measured' ? '#166534' : '#92400E',
                }}
              >
                {inspectedObj.verificationStatus}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '3px 12px', fontFamily: 'monospace', fontSize: 11 }}>
              <span style={{ color: '#64748B' }}>Width (X):</span>
              <strong>{inspectedObj.dimensionsMm.width} mm</strong>
              <span style={{ color: '#64748B' }}>Depth (Z):</span>
              <strong>{inspectedObj.dimensionsMm.depth} mm</strong>
              <span style={{ color: '#64748B' }}>Height (Y):</span>
              <strong>{inspectedObj.dimensionsMm.height} mm</strong>
              <span style={{ color: '#64748B' }}>Category:</span>
              <span>{inspectedObj.category}</span>
            </div>
            {inspectedObj.notes && (
              <div style={{ marginTop: 6, paddingTop: 6, borderTop: '1px solid #E2E8F0', fontSize: 10.5, color: '#475569', lineHeight: 1.35 }}>
                {inspectedObj.notes}
              </div>
            )}
          </div>
        </>
      ) : !viewerMode ? (
        <div className="viewport-overlay-top">
        <div className="viewport-pill">
          <span>View:</span>
          <strong style={{ color: '#0284c7' }}>
            {cameraMode === 'perspective'
              ? 'Perspective 3D'
              : cameraMode === 'top'
              ? 'Top Plan View'
              : 'Interior → Entrance (-X)'}
          </strong>
        </div>
        <div className="viewport-pill">
          <span>Mode:</span>
          <strong style={{ color: '#334155', textTransform: 'capitalize' }}>
            {editorMode === 'zone' ? `Zone (${transformMode})` : transformMode}
          </strong>
        </div>
        {zoneCreationTool !== 'none' && (
          <div className="viewport-pill" style={{ borderColor: '#0284c7', background: '#eff6ff' }}>
            <strong style={{ color: '#0284c7' }}>
              {zoneCreationTool === 'rectangle'
                ? 'Draw Rectangle Zone: Drag two corners (Esc to cancel)'
                : 'Draw Polygon Zone: Click points, Enter/DblClick to finish (Esc to cancel)'}
            </strong>
          </div>
        )}
        {snapEnabled && (
          <div className="viewport-pill">
            <span>Snap:</span>
            <strong style={{ color: '#16a34a', fontFamily: 'monospace' }}>{snapStepMm} mm</strong>
          </div>
        )}
        {showSafetyCheck && safetyReport && (
          <div
            className="viewport-pill"
            style={{
              borderColor:
                safetyReport.overlapIds.size > 0
                  ? '#DC2626'
                  : safetyReport.narrowAisleIds.size > 0
                  ? '#D97706'
                  : '#16A34A',
              background:
                safetyReport.overlapIds.size > 0
                  ? '#FEF2F2'
                  : safetyReport.narrowAisleIds.size > 0
                  ? '#FFFBEB'
                  : '#F0FDF4',
            }}
          >
            <strong
              style={{
                color:
                  safetyReport.overlapIds.size > 0
                    ? '#DC2626'
                    : safetyReport.narrowAisleIds.size > 0
                    ? '#B45309'
                    : '#15803D',
              }}
            >
              {safetyReport.issues.length === 0
                ? '✓ Safety: No collisions / narrow aisles'
                : `Safety: ${safetyReport.issues.filter((i) => i.kind === 'overlap').length} overlap(s), ${
                    safetyReport.issues.filter((i) => i.kind === 'narrow_aisle').length
                  } narrow aisle(s)`}
            </strong>
          </div>
        )}
      </div>
      ) : null}

      {(inspectedObj || !viewerMode) && (
        <div className="viewport-overlay-bottom">
          {inspectedObj
            ? 'LMB: Orbit • RMB: Pan • Scroll: Zoom • Esc: Exit Model Inspector'
            : 'LMB: Orbit / Select • RMB: Pan / Object Menu • Scroll: Zoom • Shortcuts: W (Move), E (Rotate), R (+90°), Ctrl+Z/Y (Undo/Redo), Del (Delete)'}
        </div>
      )}

      {contextMenu && contextObj && !inspectedObj && (
        <div
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: 'fixed',
            left: Math.min(contextMenu.x, (typeof window !== 'undefined' ? window.innerWidth : 1200) - 220),
            top: Math.min(contextMenu.y, (typeof window !== 'undefined' ? window.innerHeight : 800) - 250),
            zIndex: 20000000,
            background: 'rgba(255, 255, 255, 0.98)',
            border: '1px solid #CBD5E1',
            borderRadius: 8,
            boxShadow: '0 10px 28px rgba(15, 23, 42, 0.18)',
            minWidth: 205,
            padding: 5,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
        >
          <div style={{ padding: '5px 8px', borderBottom: '1px solid #E2E8F0', marginBottom: 2 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {contextObj.name}
            </div>
            <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#64748B' }}>
              {contextObj.dimensionsMm.width}×{contextObj.dimensionsMm.depth}×{contextObj.dimensionsMm.height} mm
            </div>
          </div>

          <button
            type="button"
            onClick={() => setInspectedObjectId(contextObj.id)}
            style={{
              textAlign: 'left',
              padding: '6px 9px',
              borderRadius: 5,
              border: 'none',
              background: '#EFF6FF',
              color: '#0369A1',
              fontWeight: 600,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            🔍 Inspect Model (Isolate View)
          </button>

          {(contextObj.type === 'cnc' ||
            contextObj.type === 'cnc_laser_enclosure' ||
            contextObj.type === 'spindle_test_rig' ||
            contextObj.type === 'tv_stand' ||
            contextObj.type === 'vinawind_standing_fan' ||
            contextObj.templateId === 'fan_standing') && (
            <button
              type="button"
              onClick={() => {
                updateObject(
                  contextObj.id,
                  { liveActive: !contextObj.liveActive },
                  { pushHistory: false, persist: true }
                );
                setContextMenu(null);
              }}
              style={{
                textAlign: 'left',
                padding: '6px 9px',
                borderRadius: 5,
                border: 'none',
                background: contextObj.liveActive ? '#F0FDF4' : 'transparent',
                color: contextObj.liveActive ? '#15803D' : '#0F172A',
                fontWeight: 600,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {contextObj.liveActive ? '⏸ Stop Live / Animation' : '▶ Play Live / Animation'}
            </button>
          )}

          {!viewerMode && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSelection({ kind: 'object', id: contextObj.id });
                  setTransformMode('translate');
                  setContextMenu(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 5,
                  border: 'none',
                  background: 'transparent',
                  color: '#0F172A',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                ✥ Move (W)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelection({ kind: 'object', id: contextObj.id });
                  setTransformMode('rotate');
                  setContextMenu(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 5,
                  border: 'none',
                  background: 'transparent',
                  color: '#0F172A',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                ↻ Rotate (E)
              </button>
              <button
                type="button"
                disabled={contextObj.locked}
                onClick={() => {
                  rotateObjectBy(contextObj.id, 90);
                  setContextMenu(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 5,
                  border: 'none',
                  background: 'transparent',
                  color: contextObj.locked ? '#94A3B8' : '#0F172A',
                  fontSize: 12,
                  cursor: contextObj.locked ? 'not-allowed' : 'pointer',
                }}
              >
                ⟳ Rotate +90° (R)
              </button>
              <button
                type="button"
                onClick={() => {
                  duplicateObject(contextObj.id);
                  setContextMenu(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 5,
                  border: 'none',
                  background: 'transparent',
                  color: '#0F172A',
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                ⧉ Duplicate
              </button>
              <button
                type="button"
                disabled={contextObj.locked}
                onClick={() => {
                  deleteObject(contextObj.id);
                  setContextMenu(null);
                }}
                style={{
                  textAlign: 'left',
                  padding: '6px 9px',
                  borderRadius: 5,
                  border: 'none',
                  background: 'transparent',
                  color: contextObj.locked ? '#94A3B8' : '#DC2626',
                  fontSize: 12,
                  cursor: contextObj.locked ? 'not-allowed' : 'pointer',
                }}
              >
                ✕ Delete (Del)
              </button>
            </>
          )}
        </div>
      )}

      {!inspectedObj && showZones && zoneVisibility.viewMode !== 'clean' && zoneVisibility.showLegend && layout.zones.length > 0 && (
        <div
          style={{
            position: 'absolute',
            right: 12,
            top: 48,
            zIndex: 20,
            background: 'rgba(255, 255, 255, 0.94)',
            border: '1px solid #cbd5e1',
            borderRadius: 6,
            padding: '8px 10px',
            minWidth: 165,
            maxWidth: 230,
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.1)',
          }}
        >
          <div style={{ fontSize: 10.5, fontWeight: 700, color: '#334155', marginBottom: 6, textTransform: 'uppercase' }}>
            Zone Legend
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {layout.zones.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => {
                  setEditorMode('zone');
                  setSelection({ kind: 'zone', id: z.id });
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: selection?.kind === 'zone' && selection.id === z.id ? '#e0f2fe' : 'transparent',
                  border: 'none',
                  borderRadius: 4,
                  padding: '3px 5px',
                  cursor: 'pointer',
                  textAlign: 'left',
                  fontSize: 11,
                  color: '#0f172a',
                  opacity: z.visible ? 1 : 0.45,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    background: z.color,
                    flexShrink: 0,
                  }}
                />
                <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 10 }}>{z.id}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {z.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 45, near: 0.05, far: 150, position: [9, 7, 10] }}
        onPointerMissed={() => {
          setContextMenu(null);
          if (!inspectedObj) setSelection({ kind: 'room' });
        }}
      >
        <color attach="background" args={['#F5F7FA']} />
        {/* Warm-neutral 4000K studio lighting */}
        <ambientLight intensity={0.72} color="#FFF6E8" />
        <hemisphereLight args={['#FFF8EE', '#EDE9E0', 0.48]} />
        <directionalLight
          position={[8, 16, 10]}
          intensity={0.88}
          color="#FFF5E4"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-near={1}
          shadow-camera-far={45}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-bias={-0.0004}
          shadow-radius={4}
        />
        <directionalLight
          position={[-6, 12, -4]}
          intensity={0.28}
          color="#FFF9F0"
        />

        <CameraRig />

        {inspectedObj ? (
          <ModelInspectorStage
            obj={inspectedObj}
            liveMode={liveMode}
            showBounds={inspectorShowBounds}
          />
        ) : (
          <>
            <RoomEnclosure
          room={room}
          cameraMode={cameraMode}
          showGrid={showGrid}
          showAxes={showAxes}
          showWalls={showWalls}
          showLabels={showLabels}
          onFloorClick={(pt) => handleDimFloorPick(pt)}
        />

        {showZones &&
          layout.zones.map((zone) => (
            <WorkspaceZoneMesh
              key={zone.id}
              zone={zone}
              selected={selection?.kind === 'zone' && selection.id === zone.id}
              readOnly={viewerMode}
              editorMode={editorMode}
              transformMode={transformMode}
              zoneVisibility={zoneVisibility}
              snapEnabled={snapEnabled}
              snapStepMm={snapStepMm}
              objectSnapEnabled={objectSnapEnabled}
              objects={layout.objects}
              room={room}
              onSelect={(id) => setSelection({ kind: 'zone', id })}
              onTransformStart={pushHistorySnapshot}
              onUpdateZone={updateZone}
              onDraggingChange={setIsDraggingTransform}
            />
          ))}

        <ZoneCreationOverlay />

        {layout.objects.map((obj) => {
          const safetyAlert = safetyReport?.overlapIds.has(obj.id)
            ? 'overlap'
            : safetyReport?.narrowAisleIds.has(obj.id)
            ? 'narrow_aisle'
            : null;
          return (
          <ParametricObject
            key={obj.id}
            obj={obj}
            selected={selection?.kind === 'object' && selection.id === obj.id}
            transformMode={transformMode}
            snapEnabled={snapEnabled}
            snapStepMm={snapStepMm}
            showStatusColors={showStatusColors}
            showLabels={showLabels}
            safetyAlert={safetyAlert}
            onSelect={(id) => {
              if (dimToolActive) {
                handleDimObjectPick(id);
              } else {
                setSelection({ kind: 'object', id });
              }
            }}
            onTransformStart={pushHistorySnapshot}
            onTransformCommit={(id, positionMm, rotationDeg) => {
              const currentObj = layout.objects.find((o) => o.id === id);
              let finalPos = positionMm;
              let parentObjectId = currentObj?.parentObjectId;

              if (currentObj?.supportsSurfacePlacement && !currentObj.axisLock?.y) {
                const surface = findSupportingTableSurface(
                  layout.objects,
                  id,
                  positionMm.x,
                  positionMm.z
                );
                if (surface) {
                  finalPos = { ...positionMm, y: surface.elevationMm };
                  parentObjectId = surface.host.id;
                } else {
                  finalPos = { ...positionMm, y: 0 };
                  parentObjectId = null;
                }
              }

              updateObject(
                id,
                { positionMm: finalPos, rotationDeg, parentObjectId },
                { pushHistory: false, persist: true }
              );
            }}
            onDraggingChange={setIsDraggingTransform}
          />
          );
        })}

        {(layout.humanInstances ?? []).map((inst) => {
          const member = members.find((m) => m.memberId === inst.memberId) ?? members[0];
          if (!member) return null;
          const targetObj = inst.targetObjectId
            ? layout.objects.find((o) => o.id === inst.targetObjectId) ?? null
            : null;
          return (
            <HumanInstanceMesh
              key={inst.instanceId}
              instance={inst}
              member={member}
              targetObj={targetObj}
              selected={selection?.kind === 'human' && selection.id === inst.instanceId}
              viewerMode={viewerMode}
              liveMode={liveMode}
              transformMode={transformMode}
              snapEnabled={snapEnabled}
              snapStepMm={snapStepMm}
              showLabels={showLabels}
              onSelect={(id) => setSelection({ kind: 'human', id })}
              onContextMenu={(id, x, y) => setHumanMenu({ id, x, y })}
              onTransformStart={pushHistorySnapshot}
              onUpdateHuman={updateHumanInstance}
              onDraggingChange={setIsDraggingTransform}
            />
          );
        })}

        {(layout.humanInstances ?? []).length === 0 && (
          <LabPeopleLayer objects={layout.objects} liveMode={liveMode} />
        )}

        <DimensionOverlays />
          </>
        )}
      </Canvas>

      {humanMenu && !viewerMode && (
        <HumanContextMenu
          instanceId={humanMenu.id}
          x={humanMenu.x}
          y={humanMenu.y}
          onClose={() => setHumanMenu(null)}
        />
      )}
    </div>
  );
}
