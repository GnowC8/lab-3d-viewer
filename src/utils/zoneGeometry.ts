import type {
  LabObject,
  Point2DMm,
  RoomConfig,
  WorkspaceZone,
  ZoneType,
} from '../types/lab';
import { degToRad, snapMm } from './units';
import { getObjectObb2D, getRoomPolygonMm } from './geometryMath';

export const ZONE_TYPE_LABELS: Record<ZoneType, string> = {
  work: 'Làm việc (Work)',
  research: 'Nghiên cứu (Research)',
  practice: 'Thực hành (Practice)',
  machining: 'Gia công (Machining)',
  storage: 'Lưu trữ (Storage)',
  safety: 'An toàn (Safety)',
  custom: 'Tùy chỉnh (Custom)',
};

export function getZoneTypeLabel(type?: ZoneType): string {
  return ZONE_TYPE_LABELS[type ?? 'work'] ?? 'Work';
}

/**
 * Returns the zone's polygon vertices in LOCAL XZ coordinates (mm) relative to zone.positionMm.
 * For rectangle zones (or legacy zones without verticesMm), generates 4 corners from dimensionsMm.
 */
export function getZoneLocalPolygonMm(zone: WorkspaceZone): Point2DMm[] {
  if (zone.shapeType === 'polygon' && zone.verticesMm && zone.verticesMm.length >= 3) {
    return zone.verticesMm;
  }
  const hw = zone.dimensionsMm.width / 2;
  const hd = zone.dimensionsMm.depth / 2;
  return [
    { x: -hw, z: -hd },
    { x: hw, z: -hd },
    { x: hw, z: hd },
    { x: -hw, z: hd },
  ];
}

/**
 * Converts a local XZ point (relative to zone.positionMm) into world XZ (mm),
 * applying zone.rotationDeg (Y-axis rotation).
 */
export function localToWorldZonePointMm(
  local: Point2DMm,
  positionMm: { x: number; z: number },
  rotationDeg = 0
): Point2DMm {
  const rad = degToRad(rotationDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: positionMm.x + local.x * cos + local.z * sin,
    z: positionMm.z - local.x * sin + local.z * cos,
  };
}

/**
 * Converts a world XZ point (mm) into local XZ coordinates relative to zone.positionMm.
 */
export function worldToLocalZonePointMm(
  world: Point2DMm,
  positionMm: { x: number; z: number },
  rotationDeg = 0
): Point2DMm {
  const dx = world.x - positionMm.x;
  const dz = world.z - positionMm.z;
  const rad = degToRad(rotationDeg);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: dx * cos - dz * sin,
    z: dx * sin + dz * cos,
  };
}

export function getZoneWorldPolygonMm(zone: WorkspaceZone): Point2DMm[] {
  const local = getZoneLocalPolygonMm(zone);
  const rot = zone.rotationDeg ?? 0;
  return local.map((pt) => localToWorldZonePointMm(pt, zone.positionMm, rot));
}

/**
 * Computes exact polygon area in square meters (m²) using the Shoelace formula.
 */
export function computePolygonAreaM2(pts: Point2DMm[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.z - b.x * a.z;
  }
  return Math.abs(sum) / 2 / 1_000_000;
}

/**
 * Computes polygon perimeter in meters (m).
 */
export function computePolygonPerimeterM(pts: Point2DMm[]): number {
  if (pts.length < 2) return 0;
  let totalMm = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    totalMm += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return totalMm / 1000;
}

export function computeZoneAreaM2(zone: WorkspaceZone): number {
  if (zone.shapeType === 'polygon' && zone.verticesMm && zone.verticesMm.length >= 3) {
    return computePolygonAreaM2(zone.verticesMm);
  }
  return (zone.dimensionsMm.width * zone.dimensionsMm.depth) / 1_000_000;
}

export function computeZonePerimeterM(zone: WorkspaceZone): number {
  return computePolygonPerimeterM(getZoneLocalPolygonMm(zone));
}

export function computePolygonBBoxMm(pts: Point2DMm[]): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  depth: number;
  centerX: number;
  centerZ: number;
} {
  if (pts.length === 0) {
    return { minX: 0, maxX: 0, minZ: 0, maxZ: 0, width: 0, depth: 0, centerX: 0, centerZ: 0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  return {
    minX,
    maxX,
    minZ,
    maxZ,
    width: Math.round(maxX - minX),
    depth: Math.round(maxZ - minZ),
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
  };
}

function segmentsIntersect(a: Point2DMm, b: Point2DMm, c: Point2DMm, d: Point2DMm): boolean {
  const ccw = (p1: Point2DMm, p2: Point2DMm, p3: Point2DMm) =>
    (p3.z - p1.z) * (p2.x - p1.x) > (p2.z - p1.z) * (p3.x - p1.x);

  // Check collinear overlap
  const onSegment = (p: Point2DMm, q: Point2DMm, r: Point2DMm) =>
    q.x <= Math.max(p.x, r.x) + 1e-6 &&
    q.x >= Math.min(p.x, r.x) - 1e-6 &&
    q.z <= Math.max(p.z, r.z) + 1e-6 &&
    q.z >= Math.min(p.z, r.z) - 1e-6;

  const orient = (p: Point2DMm, q: Point2DMm, r: Point2DMm) =>
    (q.z - p.z) * (r.x - q.x) - (q.x - p.x) * (r.z - q.z);

  const o1 = orient(a, b, c);
  const o2 = orient(a, b, d);
  const o3 = orient(c, d, a);
  const o4 = orient(c, d, b);

  if (Math.abs(o1) < 1e-6 && onSegment(a, c, b)) return true;
  if (Math.abs(o2) < 1e-6 && onSegment(a, d, b)) return true;
  if (Math.abs(o3) < 1e-6 && onSegment(c, a, d)) return true;
  if (Math.abs(o4) < 1e-6 && onSegment(c, b, d)) return true;

  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

/**
 * Checks whether a polygon (at least 3 vertices) has any self-intersecting non-adjacent edges.
 */
export function isPolygonSelfIntersecting(pts: Point2DMm[]): boolean {
  const n = pts.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue; // adjacent closing edge
      const c = pts[j];
      const d = pts[(j + 1) % n];
      if (segmentsIntersect(a, b, c, d)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Snaps a 2D floor point (mm) to room walls, object edges/corners, or grid step.
 */
export function snapPointToGridAndObjectsMm(
  pt: Point2DMm,
  options: {
    snapEnabled: boolean;
    snapStepMm: number;
    objectSnapEnabled: boolean;
    objects: LabObject[];
    room: RoomConfig | null;
  }
): Point2DMm {
  const { snapEnabled, snapStepMm, objectSnapEnabled, objects, room } = options;
  let bestX = pt.x;
  let bestZ = pt.z;
  const threshold = 140; // mm snap radius for object edges & walls
  let snappedX = false;
  let snappedZ = false;

  if (objectSnapEnabled) {
    let minDistX = threshold;
    let minDistZ = threshold;

    for (const obj of objects) {
      if (!obj.visible) continue;
      const obb = getObjectObb2D(obj);
      const xCandidates = [obb.aabb.minX, obb.centerX, obb.aabb.maxX];
      const zCandidates = [obb.aabb.minZ, obb.centerZ, obb.aabb.maxZ];
      for (const cx of xCandidates) {
        const dx = Math.abs(pt.x - cx);
        if (dx < minDistX) {
          minDistX = dx;
          bestX = cx;
          snappedX = true;
        }
      }
      for (const cz of zCandidates) {
        const dz = Math.abs(pt.z - cz);
        if (dz < minDistZ) {
          minDistZ = dz;
          bestZ = cz;
          snappedZ = true;
        }
      }
    }
  }

  if (room) {
    const wallPts = getRoomPolygonMm(room);
    for (const wp of wallPts) {
      if (!snappedX && Math.abs(pt.x - wp.x) < threshold) {
        bestX = wp.x;
        snappedX = true;
      }
      if (!snappedZ && Math.abs(pt.z - wp.z) < threshold) {
        bestZ = wp.z;
        snappedZ = true;
      }
    }
  }

  if (!snappedX) {
    bestX = snapMm(pt.x, snapStepMm, snapEnabled);
  }
  if (!snappedZ) {
    bestZ = snapMm(pt.z, snapStepMm, snapEnabled);
  }

  return {
    x: Math.round(bestX),
    z: Math.round(bestZ),
  };
}
