import { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useLabStore } from '../../store/useLabStore';
import { mToMm, mmToM } from '../../utils/units';
import { findSupportingTableSurface } from '../../utils/surfacePlacement';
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
import { ParametricObject } from './ParametricObject';
import { DimensionOverlays } from './DimensionOverlays';
import { LabPeopleLayer } from './LabPeopleLayer';
import type { DimensionAnchor } from '../../types/lab';

function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const room = useLabStore((s) => s.room);
  const cameraMode = useLabStore((s) => s.cameraMode);
  const cameraResetTick = useLabStore((s) => s.cameraResetTick);
  const cameraFocusTarget = useLabStore((s) => s.cameraFocusTarget);
  const isDraggingTransform = useLabStore((s) => s.isDraggingTransform);

  useEffect(() => {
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
  }, [camera, cameraFocusTarget]);

  useEffect(() => {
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
  }, [camera, cameraMode, cameraResetTick, room?.dimensionsMm.widthX, room?.dimensionsMm.depthZ]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingTransform}
      enableDamping
      dampingFactor={0.08}
      maxPolarAngle={Math.PI / 2 - 0.02}
      minDistance={0.8}
      maxDistance={45}
    />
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
  const liveMode = useLabStore((s) => s.liveMode);
  const objectSnapEnabled = useLabStore((s) => s.objectSnapEnabled);
  const editorMode = useLabStore((s) => s.editorMode);
  const viewerMode = useLabStore((s) => s.viewerMode);
  const zoneCreationTool = useLabStore((s) => s.zoneCreationTool);
  const zoneVisibility = useLabStore((s) => s.zoneVisibility);

  const setSelection = useLabStore((s) => s.setSelection);
  const setEditorMode = useLabStore((s) => s.setEditorMode);
  const pushHistorySnapshot = useLabStore((s) => s.pushHistorySnapshot);
  const updateObject = useLabStore((s) => s.updateObject);
  const updateZone = useLabStore((s) => s.updateZone);
  const setIsDraggingTransform = useLabStore((s) => s.setIsDraggingTransform);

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

  return (
    <div
      className="viewport-container"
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
            {viewerMode
              ? 'Read-Only Viewer'
              : editorMode === 'zone'
              ? `Zone (${transformMode})`
              : transformMode}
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
      </div>

      <div className="viewport-overlay-bottom">
        {viewerMode
          ? 'LMB: Orbit / Select • RMB: Pan • Scroll: Zoom • Read-Only 3D Viewer'
          : 'LMB: Orbit / Select • RMB: Pan • Scroll: Zoom • Shortcuts: W (Move), E (Rotate), R (+90°), Ctrl+Z/Y (Undo/Redo), Del (Delete)'}
      </div>

      {showZones && zoneVisibility.viewMode !== 'clean' && zoneVisibility.showLegend && layout.zones.length > 0 && (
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
        onPointerMissed={() => setSelection({ kind: 'room' })}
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

        {layout.objects.map((obj) => (
          <ParametricObject
            key={obj.id}
            obj={obj}
            selected={selection?.kind === 'object' && selection.id === obj.id}
            transformMode={transformMode}
            snapEnabled={snapEnabled}
            snapStepMm={snapStepMm}
            showStatusColors={showStatusColors}
            showLabels={showLabels}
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
        ))}

        <LabPeopleLayer objects={layout.objects} liveMode={liveMode} />

        <DimensionOverlays />
      </Canvas>
    </div>
  );
}
