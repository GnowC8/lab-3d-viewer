import { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useLabStore } from '../../store/useLabStore';
import { degToRad } from '../../utils/units';
import { mmToM } from '../../utils/units';
import type { LabObject } from '../../types/lab';

const SURFACE_HOST_TYPES = new Set([
  'workbench',
  'steel_workbench',
  'table',
  'table_wooden_large',
  'desk_parametric',
]);

function findSupportingTableSurface(
  objects: LabObject[],
  excludeId: string,
  xMm: number,
  zMm: number
): { elevationMm: number; tableId: string } | null {
  let best: { elevationMm: number; tableId: string } | null = null;
  for (const host of objects) {
    if (host.id === excludeId || !host.visible) continue;
    if (!SURFACE_HOST_TYPES.has(host.type) && !host.mountingSurface) continue;

    const dx = xMm - host.positionMm.x;
    const dz = zMm - host.positionMm.z;
    const rad = degToRad(host.rotationDeg.y || 0);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    // Transform world delta into host local XZ frame
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;

    const halfW = (host.mountingSurface?.boundsMm?.width ?? host.dimensionsMm.width) / 2;
    const halfD = (host.mountingSurface?.boundsMm?.depth ?? host.dimensionsMm.depth) / 2;
    if (Math.abs(localX) <= halfW && Math.abs(localZ) <= halfD) {
      const elev = host.positionMm.y + (host.mountingSurface?.elevationMm ?? host.dimensionsMm.height);
      if (!best || elev > best.elevationMm) {
        best = { elevationMm: elev, tableId: host.id };
      }
    }
  }
  return best;
}
import { RoomEnclosure } from './RoomEnclosure';
import { WorkspaceZoneMesh } from './WorkspaceZoneMesh';
import { ParametricObject } from './ParametricObject';

function CameraRig() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const room = useLabStore((s) => s.room);
  const cameraMode = useLabStore((s) => s.cameraMode);
  const cameraResetTick = useLabStore((s) => s.cameraResetTick);
  const isDraggingTransform = useLabStore((s) => s.isDraggingTransform);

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

  const setSelection = useLabStore((s) => s.setSelection);
  const pushHistorySnapshot = useLabStore((s) => s.pushHistorySnapshot);
  const updateObject = useLabStore((s) => s.updateObject);
  const setIsDraggingTransform = useLabStore((s) => s.setIsDraggingTransform);

  const library = useLabStore((s) => s.library);
  const addObjectFromTemplate = useLabStore((s) => s.addObjectFromTemplate);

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
          <strong style={{ color: '#334155', textTransform: 'capitalize' }}>{transformMode}</strong>
        </div>
        {snapEnabled && (
          <div className="viewport-pill">
            <span>Snap:</span>
            <strong style={{ color: '#16a34a', fontFamily: 'monospace' }}>{snapStepMm} mm</strong>
          </div>
        )}
      </div>

      <div className="viewport-overlay-bottom">
        LMB: Orbit / Select • RMB: Pan • Scroll: Zoom • Shortcuts: W (Move), E (Rotate), R (+90°), Ctrl+Z/Y (Undo/Redo), Del (Delete)
      </div>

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
          onFloorClick={() => setSelection({ kind: 'room' })}
        />

        {showZones &&
          layout.zones.map((zone) => (
            <WorkspaceZoneMesh
              key={zone.id}
              zone={zone}
              selected={selection?.kind === 'zone' && selection.id === zone.id}
              onSelect={(id) => setSelection({ kind: 'zone', id })}
            />
          ))}

        {layout.objects.map((obj) => (
          <ParametricObject
            key={obj.id}
            obj={obj}
            selected={selection?.kind === 'object' && selection.id === obj.id}
            transformMode={transformMode}
            snapEnabled={snapEnabled}
            snapStepMm={snapStepMm}
            showStatusColors={showStatusColors}
            onSelect={(id) => setSelection({ kind: 'object', id })}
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
                  parentObjectId = surface.tableId;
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
      </Canvas>
    </div>
  );
}
