import { useMemo, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import type { DimensionAnchor, LabObject, PersistentDimension, Vector3Mm } from '../../types/lab';
import { useLabStore } from '../../store/useLabStore';
import { mmToM } from '../../utils/units';
import {
  computeSmartDistances,
  getObjectObb2D,
  validatePlacementBoundsAndCollision,
  type SmartDistanceItem,
} from '../../utils/geometryMath';

function resolveAnchorPoint(
  anchor: DimensionAnchor,
  objects: LabObject[]
): Vector3Mm {
  if (anchor.kind === 'object' && anchor.objectId) {
    const obj = objects.find((o) => o.id === anchor.objectId);
    if (obj) {
      const obb = getObjectObb2D(obj);
      const lx = anchor.pointMm.x;
      const ly = anchor.pointMm.y;
      const lz = anchor.pointMm.z;
      return {
        x: Math.round(obb.centerX + lx * obb.ux + lz * obb.vx),
        y: Math.round(obj.positionMm.y + ly),
        z: Math.round(obb.centerZ + lx * obb.uz + lz * obb.vz),
      };
    }
  }
  return anchor.pointMm;
}

function DimensionLine3D({
  startMm,
  endMm,
  color,
  label,
  isDashed = false,
  onClickLabel,
  actionSlot,
}: {
  startMm: Vector3Mm;
  endMm: Vector3Mm;
  color: string;
  label: string;
  isDashed?: boolean;
  onClickLabel?: () => void;
  actionSlot?: React.ReactNode;
}) {
  const sx = mmToM(startMm.x);
  const sy = mmToM(startMm.y);
  const sz = mmToM(startMm.z);
  const ex = mmToM(endMm.x);
  const ey = mmToM(endMm.y);
  const ez = mmToM(endMm.z);

  const dx = ex - sx;
  const dy = ey - sy;
  const dz = ez - sz;
  const len = Math.hypot(dx, dy, dz);
  if (len < 0.005) return null;

  // Perpendicular tick vector in XZ plane (or +X if purely vertical)
  const horizLen = Math.hypot(dx, dz);
  const px = horizLen > 0.001 ? (-dz / horizLen) * 0.09 : 0.09;
  const pz = horizLen > 0.001 ? (dx / horizLen) * 0.09 : 0;

  const mid: [number, number, number] = [(sx + ex) / 2, (sy + ey) / 2 + 0.03, (sz + ez) / 2];

  return (
    <group>
      <Line
        points={[
          [sx, sy, sz],
          [ex, ey, ez],
        ]}
        color={color}
        lineWidth={1.8}
        dashed={isDashed}
        dashSize={0.08}
        gapSize={0.05}
      />
      {/* Extension / End ticks */}
      <Line
        points={[
          [sx - px, sy, sz - pz],
          [sx + px, sy, sz + pz],
        ]}
        color={color}
        lineWidth={1.5}
      />
      <Line
        points={[
          [ex - px, ey, ez - pz],
          [ex + px, ey, ez + pz],
        ]}
        color={color}
        lineWidth={1.5}
      />
      <Html position={mid} center style={{ pointerEvents: onClickLabel || actionSlot ? 'auto' : 'none' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: 'rgba(255, 255, 255, 0.96)',
            border: `1px solid ${color}`,
            color,
            padding: '1px 6px',
            borderRadius: 4,
            fontSize: 10,
            fontFamily: 'monospace',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            boxShadow: '0 1px 4px rgba(15, 23, 42, 0.14)',
            cursor: onClickLabel ? 'pointer' : 'default',
          }}
          onClick={(e) => {
            if (onClickLabel) {
              e.stopPropagation();
              onClickLabel();
            }
          }}
          title={onClickLabel ? 'Click to edit distance (mm)' : undefined}
        >
          <span>{label}</span>
          {actionSlot}
        </div>
      </Html>
    </group>
  );
}

export function DimensionOverlays() {
  const room = useLabStore((s) => s.room);
  const layout = useLabStore((s) => s.layout);
  const selection = useLabStore((s) => s.selection);
  const smartDistanceEnabled = useLabStore((s) => s.smartDistanceEnabled);
  const smartAlignmentEnabled = useLabStore((s) => s.smartAlignmentEnabled);
  const showDimensions = useLabStore((s) => s.showDimensions);
  const liveDragPreview = useLabStore((s) => s.liveDragPreview);
  const dimPendingAnchor = useLabStore((s) => s.dimPendingAnchor);

  const updateObject = useLabStore((s) => s.updateObject);
  const deleteDimension = useLabStore((s) => s.deleteDimension);

  const [editingItem, setEditingItem] = useState<SmartDistanceItem | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // Merge liveDragPreview into virtual object list so all measurements update smoothly at 60fps during drag
  const effectiveObjects = useMemo(() => {
    if (!layout) return [];
    if (!liveDragPreview) return layout.objects;
    return layout.objects.map((o) =>
      o.id === liveDragPreview.id
        ? { ...o, positionMm: liveDragPreview.positionMm, rotationDeg: liveDragPreview.rotationDeg }
        : o
    );
  }, [layout, liveDragPreview]);

  const selectedObj = useMemo(() => {
    if (!selection || selection.kind !== 'object') return null;
    return effectiveObjects.find((o) => o.id === selection.id) ?? null;
  }, [selection, effectiveObjects]);

  const smartDistances = useMemo(() => {
    if (!smartDistanceEnabled || !selectedObj || !room) return [];
    return computeSmartDistances(selectedObj, effectiveObjects, room);
  }, [smartDistanceEnabled, selectedObj, effectiveObjects, room]);

  if (!room || !layout) return null;

  const handleConfirmEditableDistance = (item: SmartDistanceItem) => {
    if (!selectedObj) return;
    const desiredMm = Number(editValue);
    if (!Number.isFinite(desiredMm) || desiredMm < 0) {
      setEditError('Enter >= 0 mm');
      return;
    }

    if (
      (item.axis === 'x' && selectedObj.axisLock?.x) ||
      (item.axis === 'z' && selectedObj.axisLock?.z)
    ) {
      setEditError(`Axis ${item.axis.toUpperCase()} is locked`);
      return;
    }

    // Move ONLY selectedObj along item.axis so distance becomes desiredMm
    const delta = (item.distanceMm - desiredMm) * item.sign;
    const nextX = item.axis === 'x' ? Math.round(selectedObj.positionMm.x + delta) : selectedObj.positionMm.x;
    const nextZ = item.axis === 'z' ? Math.round(selectedObj.positionMm.z + delta) : selectedObj.positionMm.z;

    const check = validatePlacementBoundsAndCollision(
      selectedObj,
      nextX,
      nextZ,
      layout.objects,
      room
    );
    if (!check.ok) {
      setEditError(check.reason || 'Invalid placement');
      return;
    }

    updateObject(selectedObj.id, {
      positionMm: {
        ...selectedObj.positionMm,
        x: nextX,
        z: nextZ,
      },
    });
    setEditingItem(null);
    setEditError(null);
  };

  return (
    <group>
      {/* 1. Smart Alignment Guides (during drag) */}
      {smartAlignmentEnabled &&
        liveDragPreview?.guides.map((g, idx) => (
          <Line
            key={`align-${idx}`}
            points={[
              [mmToM(g.startMm.x), mmToM(g.startMm.y), mmToM(g.startMm.z)],
              [mmToM(g.endMm.x), mmToM(g.endMm.y), mmToM(g.endMm.z)],
            ]}
            color="#0EA5E9"
            lineWidth={1.6}
            dashed
            dashSize={0.12}
            gapSize={0.08}
          />
        ))}

      {/* 2. Smart Distance (4 cardinal clearances + Editable Distance input) */}
      {smartDistances.map((item) => {
        const isEditing = editingItem?.id === item.id;
        const color = item.isCollision ? '#DC2626' : '#0284C7';
        const mid: [number, number, number] = [
          mmToM((item.startMm.x + item.endMm.x) / 2),
          mmToM((item.startMm.y + item.endMm.y) / 2) + 0.05,
          mmToM((item.startMm.z + item.endMm.z) / 2),
        ];

        return (
          <group key={item.id}>
            <DimensionLine3D
              startMm={item.startMm}
              endMm={item.endMm}
              color={color}
              label={`${item.distanceMm} mm`}
              onClickLabel={
                selectedObj && !selectedObj.locked
                  ? () => {
                      setEditingItem(item);
                      setEditValue(String(item.distanceMm));
                      setEditError(null);
                    }
                  : undefined
              }
            />
            {isEditing && (
              <Html position={mid} center style={{ zIndex: 50 }}>
                <div
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid #0284C7',
                    borderRadius: 6,
                    padding: '6px 8px',
                    boxShadow: '0 6px 18px rgba(15, 23, 42, 0.2)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    minWidth: 150,
                  }}
                >
                  <div style={{ fontSize: 10, color: '#475569', fontWeight: 600 }}>
                    Set {item.axis.toUpperCase()} clearance (mm)
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      type="number"
                      autoFocus
                      value={editValue}
                      onChange={(e) => {
                        setEditValue(e.target.value);
                        setEditError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleConfirmEditableDistance(item);
                        if (e.key === 'Escape') {
                          setEditingItem(null);
                          setEditError(null);
                        }
                      }}
                      style={{
                        width: 78,
                        padding: '2px 5px',
                        fontSize: 11,
                        fontFamily: 'monospace',
                        border: '1px solid #CBD5E1',
                        borderRadius: 4,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleConfirmEditableDistance(item)}
                      style={{
                        padding: '2px 7px',
                        fontSize: 11,
                        background: '#0284C7',
                        color: '#FFF',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                      }}
                    >
                      OK
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setEditError(null);
                      }}
                      style={{
                        padding: '2px 6px',
                        fontSize: 11,
                        background: '#E2E8F0',
                        color: '#334155',
                        border: 'none',
                        borderRadius: 4,
                        cursor: 'pointer',
                      }}
                    >
                      ×
                    </button>
                  </div>
                  {editError && (
                    <div style={{ fontSize: 10, color: '#DC2626', fontWeight: 500 }}>{editError}</div>
                  )}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* 3. Persistent & Temporary Manual Dimensions */}
      {showDimensions &&
        (layout.dimensions || []).map((dim: PersistentDimension) => {
          const pA = resolveAnchorPoint(dim.anchorA, effectiveObjects);
          const pB = resolveAnchorPoint(dim.anchorB, effectiveObjects);
          const distMm =
            dim.mode === 'linear'
              ? Math.abs(pB.x - pA.x) >= Math.abs(pB.z - pA.z)
                ? Math.round(Math.abs(pB.x - pA.x))
                : Math.round(Math.abs(pB.z - pA.z))
              : Math.round(Math.hypot(pB.x - pA.x, pB.y - pA.y, pB.z - pA.z));

          const endLine: Vector3Mm =
            dim.mode === 'linear'
              ? Math.abs(pB.x - pA.x) >= Math.abs(pB.z - pA.z)
                ? { x: pB.x, y: pA.y, z: pA.z }
                : { x: pA.x, y: pA.y, z: pB.z }
              : pB;

          const color = dim.persistent ? '#334155' : '#0284C7';

          return (
            <DimensionLine3D
              key={dim.id}
              startMm={pA}
              endMm={endLine}
              color={color}
              label={`${dim.label ? `${dim.label}: ` : ''}${distMm} mm`}
              actionSlot={
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteDimension(dim.id);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#94A3B8',
                    cursor: 'pointer',
                    fontSize: 11,
                    padding: '0 2px',
                    lineHeight: 1,
                  }}
                  title="Delete dimension"
                >
                  ×
                </button>
              }
            />
          );
        })}

      {/* 4. Pending first anchor indicator when DIM tool is active */}
      {dimPendingAnchor && (
        <mesh
          position={[
            mmToM(dimPendingAnchor.pointMm.x),
            mmToM(dimPendingAnchor.pointMm.y) + 0.02,
            mmToM(dimPendingAnchor.pointMm.z),
          ]}
        >
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshBasicMaterial color="#0284C7" />
        </mesh>
      )}
    </group>
  );
}
