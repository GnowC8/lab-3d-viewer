import { useEffect, useState } from 'react';
import { Html, Line } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useLabStore } from '../../store/useLabStore';
import type { Point2DMm } from '../../types/lab';
import { mToMm, mmToM } from '../../utils/units';
import {
  computePolygonAreaM2,
  isPolygonSelfIntersecting,
  snapPointToGridAndObjectsMm,
} from '../../utils/zoneGeometry';

export function ZoneCreationOverlay() {
  const zoneCreationTool = useLabStore((s) => s.zoneCreationTool);
  const setZoneCreationTool = useLabStore((s) => s.setZoneCreationTool);
  const addRectangleZone = useLabStore((s) => s.addRectangleZone);
  const addPolygonZone = useLabStore((s) => s.addPolygonZone);

  const snapEnabled = useLabStore((s) => s.snapEnabled);
  const snapStepMm = useLabStore((s) => s.snapStepMm);
  const objectSnapEnabled = useLabStore((s) => s.objectSnapEnabled);
  const layout = useLabStore((s) => s.layout);
  const room = useLabStore((s) => s.room);

  const [rectStart, setRectStart] = useState<Point2DMm | null>(null);
  const [rectCurrent, setRectCurrent] = useState<Point2DMm | null>(null);
  const [polyPoints, setPolyPoints] = useState<Point2DMm[]>([]);
  const [cursorPt, setCursorPt] = useState<Point2DMm | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const snapFloorPoint = (rawX: number, rawZ: number): Point2DMm => {
    return snapPointToGridAndObjectsMm(
      { x: mToMm(rawX), z: mToMm(rawZ) },
      {
        snapEnabled,
        snapStepMm,
        objectSnapEnabled,
        objects: layout?.objects ?? [],
        room,
      }
    );
  };

  const finishPolygon = () => {
    if (polyPoints.length < 3) {
      setErrorMsg('Polygon requires at least 3 points');
      return;
    }
    if (isPolygonSelfIntersecting(polyPoints)) {
      setErrorMsg('Invalid polygon: edges cannot self-intersect');
      return;
    }
    addPolygonZone(polyPoints);
    setPolyPoints([]);
    setCursorPt(null);
    setErrorMsg(null);
  };

  useEffect(() => {
    if (zoneCreationTool === 'none') {
      setRectStart(null);
      setRectCurrent(null);
      setPolyPoints([]);
      setCursorPt(null);
      setErrorMsg(null);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRectStart(null);
        setRectCurrent(null);
        setPolyPoints([]);
        setCursorPt(null);
        setErrorMsg(null);
        setZoneCreationTool('none');
      } else if (e.key === 'Enter' && zoneCreationTool === 'polygon') {
        finishPolygon();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoneCreationTool, polyPoints]);

  if (zoneCreationTool === 'none') return null;

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const pt = snapFloorPoint(e.point.x, e.point.z);
    setErrorMsg(null);

    if (zoneCreationTool === 'rectangle') {
      setRectStart(pt);
      setRectCurrent(pt);
    } else if (zoneCreationTool === 'polygon') {
      // Avoid duplicate consecutive vertex
      const last = polyPoints[polyPoints.length - 1];
      if (last && Math.hypot(last.x - pt.x, last.z - pt.z) < 50) return;
      setPolyPoints((prev) => [...prev, pt]);
    }
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const pt = snapFloorPoint(e.point.x, e.point.z);
    setCursorPt(pt);
    if (zoneCreationTool === 'rectangle' && rectStart) {
      setRectCurrent(pt);
    }
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (zoneCreationTool !== 'rectangle' || !rectStart) return;
    e.stopPropagation();
    const end = snapFloorPoint(e.point.x, e.point.z);
    const widthMm = Math.abs(end.x - rectStart.x);
    const depthMm = Math.abs(end.z - rectStart.z);
    if (widthMm >= 300 && depthMm >= 300) {
      addRectangleZone({
        centerXMm: (rectStart.x + end.x) / 2,
        centerZMm: (rectStart.z + end.z) / 2,
        widthMm,
        depthMm,
      });
    }
    setRectStart(null);
    setRectCurrent(null);
  };

  const handleDoubleClick = (e: ThreeEvent<MouseEvent>) => {
    if (zoneCreationTool !== 'polygon') return;
    e.stopPropagation();
    finishPolygon();
  };

  // Rectangle preview metrics
  const rectW = rectStart && rectCurrent ? Math.abs(rectCurrent.x - rectStart.x) : 0;
  const rectD = rectStart && rectCurrent ? Math.abs(rectCurrent.z - rectStart.z) : 0;
  const rectCx = rectStart && rectCurrent ? (rectStart.x + rectCurrent.x) / 2 : 0;
  const rectCz = rectStart && rectCurrent ? (rectStart.z + rectCurrent.z) / 2 : 0;

  // Polygon preview points
  const polyPreviewPts: [number, number, number][] = polyPoints.map((p) => [
    mmToM(p.x),
    0.02,
    mmToM(p.z),
  ]);
  if (cursorPt && polyPoints.length > 0) {
    polyPreviewPts.push([mmToM(cursorPt.x), 0.02, mmToM(cursorPt.z)]);
  }

  return (
    <group>
      {/* Full-floor capture plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[5, 0.015, 5]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
      >
        <planeGeometry args={[120, 120]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Snap cursor marker */}
      {cursorPt && (
        <mesh position={[mmToM(cursorPt.x), 0.025, mmToM(cursorPt.z)]}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color="#0284c7" />
        </mesh>
      )}

      {/* Rectangle Zone Preview */}
      {zoneCreationTool === 'rectangle' && rectStart && rectCurrent && rectW > 10 && rectD > 10 && (
        <group>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            position={[mmToM(rectCx), 0.018, mmToM(rectCz)]}
          >
            <planeGeometry args={[mmToM(rectW), mmToM(rectD)]} />
            <meshBasicMaterial color="#0ea5e9" transparent opacity={0.25} depthWrite={false} />
          </mesh>
          <Line
            points={[
              [mmToM(rectStart.x), 0.022, mmToM(rectStart.z)],
              [mmToM(rectCurrent.x), 0.022, mmToM(rectStart.z)],
              [mmToM(rectCurrent.x), 0.022, mmToM(rectCurrent.z)],
              [mmToM(rectStart.x), 0.022, mmToM(rectCurrent.z)],
              [mmToM(rectStart.x), 0.022, mmToM(rectStart.z)],
            ]}
            color="#0284c7"
            lineWidth={2}
            dashed
            dashSize={0.16}
            gapSize={0.08}
          />
          <Html position={[mmToM(rectCx), 0.25, mmToM(rectCz)]} center style={{ pointerEvents: 'none' }}>
            <div
              style={{
                background: 'rgba(15, 23, 42, 0.9)',
                color: '#f8fafc',
                padding: '3px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontFamily: 'monospace',
                whiteSpace: 'nowrap',
              }}
            >
              {Math.round(rectW)} × {Math.round(rectD)} mm ({((rectW * rectD) / 1_000_000).toFixed(2)} m²)
            </div>
          </Html>
        </group>
      )}

      {/* Polygon Zone Preview */}
      {zoneCreationTool === 'polygon' && polyPoints.length > 0 && (
        <group>
          {polyPreviewPts.length >= 2 && (
            <Line points={polyPreviewPts} color="#0284c7" lineWidth={2.2} dashed dashSize={0.16} gapSize={0.08} />
          )}
          {polyPoints.length >= 3 && (
            <Line
              points={[
                [mmToM(polyPoints[polyPoints.length - 1].x), 0.02, mmToM(polyPoints[polyPoints.length - 1].z)],
                [mmToM(polyPoints[0].x), 0.02, mmToM(polyPoints[0].z)],
              ]}
              color="#94a3b8"
              lineWidth={1.5}
              dashed
              dashSize={0.12}
              gapSize={0.12}
            />
          )}
          {polyPoints.map((p, idx) => (
            <mesh key={idx} position={[mmToM(p.x), 0.026, mmToM(p.z)]}>
              <sphereGeometry args={[0.05, 12, 12]} />
              <meshBasicMaterial color={idx === 0 ? '#16a34a' : '#0284c7'} />
            </mesh>
          ))}
          {cursorPt && (
            <Html
              position={[mmToM(cursorPt.x), 0.25, mmToM(cursorPt.z)]}
              center
              style={{ pointerEvents: 'none' }}
            >
              <div
                style={{
                  background: errorMsg ? '#dc2626' : 'rgba(15, 23, 42, 0.9)',
                  color: '#f8fafc',
                  padding: '3px 8px',
                  borderRadius: 4,
                  fontSize: 10.5,
                  fontFamily: 'monospace',
                  whiteSpace: 'nowrap',
                }}
              >
                {errorMsg
                  ? errorMsg
                  : `${polyPoints.length} pts${
                      polyPoints.length >= 3
                        ? ` • ${computePolygonAreaM2(polyPoints).toFixed(2)} m² • Enter/DblClick to finish`
                        : ' • Click to add points'
                    }`}
              </div>
            </Html>
          )}
        </group>
      )}
    </group>
  );
}
