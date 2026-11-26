import type { LabObject, Point2DMm, RoomConfig, SnapPointKind, Vector3Mm } from '../types/lab';
import { degToRad } from './units';

export interface Obb2D {
  id: string;
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
  /** Unit vectors of object's local +X and +Z axes in world XZ */
  ux: number;
  uz: number;
  vx: number;
  vz: number;
  corners: [number, number][];
  aabb: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
}

export interface SnapCandidate {
  kind: SnapPointKind;
  pointMm: Vector3Mm;
  objectId?: string;
  localOffsetMm?: Vector3Mm;
}

export interface SmartDistanceItem {
  id: string;
  direction: 'left' | 'right' | 'back' | 'front';
  axis: 'x' | 'z';
  sign: 1 | -1;
  startMm: Vector3Mm;
  endMm: Vector3Mm;
  distanceMm: number;
  isCollision: boolean;
  targetKind: 'object' | 'wall';
  targetId?: string;
  targetName: string;
}

export interface AlignmentGuide {
  kind: 'edge' | 'center' | 'spacing' | 'wall';
  axis: 'x' | 'z';
  coordMm: number;
  startMm: Vector3Mm;
  endMm: Vector3Mm;
  label?: string;
}

export function getRoomPolygonMm(room: RoomConfig): Point2DMm[] {
  if (room.shapeType === 'polygon' && room.footprintPolygonMm && room.footprintPolygonMm.length >= 3) {
    return room.footprintPolygonMm;
  }
  return [
    { x: 0, z: 0 },
    { x: room.dimensionsMm.widthX, z: 0 },
    { x: room.dimensionsMm.widthX, z: room.dimensionsMm.depthZ },
    { x: 0, z: room.dimensionsMm.depthZ },
  ];
}

export function getObjectObb2D(obj: LabObject): Obb2D {
  const rad = degToRad(obj.rotationDeg.y || 0);
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // Three.js Y-rotation: local +X -> (cos, -sin), local +Z -> (sin, cos)
  const ux = cos;
  const uz = -sin;
  const vx = sin;
  const vz = cos;

  const hw = obj.dimensionsMm.width / 2;
  const hd = obj.dimensionsMm.depth / 2;
  const cx = obj.positionMm.x;
  const cz = obj.positionMm.z;

  const corners: [number, number][] = [
    [cx - hw * ux - hd * vx, cz - hw * uz - hd * vz],
    [cx + hw * ux - hd * vx, cz + hw * uz - hd * vz],
    [cx + hw * ux + hd * vx, cz + hw * uz + hd * vz],
    [cx - hw * ux + hd * vx, cz - hw * uz + hd * vz],
  ];

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const [x, z] of corners) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }

  return {
    id: obj.id,
    centerX: cx,
    centerZ: cz,
    halfW: hw,
    halfD: hd,
    ux,
    uz,
    vx,
    vz,
    corners,
    aabb: { minX, maxX, minZ, maxZ },
  };
}

export function isPointInPolygon2D(x: number, z: number, poly: Point2DMm[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const zi = poly[i].z;
    const xj = poly[j].x;
    const zj = poly[j].z;
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Raycast from (ox, oz) along unit direction (dx, dz) against room polygon edges.
 * Returns nearest positive distance in mm.
 */
export function raycastRoomWallMm(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  poly: Point2DMm[]
): number | null {
  let bestT: number | null = null;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const sx = b.x - a.x;
    const sz = b.z - a.z;
    const denom = dx * sz - dz * sx;
    if (Math.abs(denom) < 1e-6) continue;
    const qpx = a.x - ox;
    const qpz = a.z - oz;
    const t = (qpx * sz - qpz * sx) / denom;
    const u = (qpx * dz - qpz * dx) / denom;
    if (t >= -1 && u >= -0.001 && u <= 1.001) {
      const clampedT = Math.max(0, t);
      if (bestT === null || clampedT < bestT) bestT = clampedT;
    }
  }
  return bestT;
}

/**
 * Separating Axis Theorem (SAT) overlap check between two 2D OBBs.
 */
export function obbsOverlap2D(a: Obb2D, b: Obb2D): boolean {
  if (
    a.aabb.maxX <= b.aabb.minX + 1 ||
    a.aabb.minX >= b.aabb.maxX - 1 ||
    a.aabb.maxZ <= b.aabb.minZ + 1 ||
    a.aabb.minZ >= b.aabb.maxZ - 1
  ) {
    return false;
  }

  const axes: [number, number][] = [
    [a.ux, a.uz],
    [a.vx, a.vz],
    [b.ux, b.uz],
    [b.vx, b.vz],
  ];

  const dx = b.centerX - a.centerX;
  const dz = b.centerZ - a.centerZ;

  for (const [ax, az] of axes) {
    const dist = Math.abs(dx * ax + dz * az);
    const ra =
      a.halfW * Math.abs(a.ux * ax + a.uz * az) +
      a.halfD * Math.abs(a.vx * ax + a.vz * az);
    const rb =
      b.halfW * Math.abs(b.ux * ax + b.uz * az) +
      b.halfD * Math.abs(b.vx * ax + b.vz * az);
    if (dist >= ra + rb - 1) return false;
  }
  return true;
}

/**
 * Compute 4-direction Smart Distance (edge-to-edge) from selected object to nearest neighbor objects or polygon walls.
 */
export function computeSmartDistances(
  sel: LabObject,
  allObjects: LabObject[],
  room: RoomConfig
): SmartDistanceItem[] {
  const poly = getRoomPolygonMm(room);
  const selObb = getObjectObb2D(sel);
  const y = sel.positionMm.y + 30; // slightly above floor / base for crisp readability
  const results: SmartDistanceItem[] = [];

  const others = allObjects
    .filter((o) => o.id !== sel.id && o.visible && o.parentObjectId !== sel.id && sel.parentObjectId !== o.id)
    .map((o) => ({ obj: o, obb: getObjectObb2D(o) }));

  const dirs: {
    direction: SmartDistanceItem['direction'];
    axis: 'x' | 'z';
    sign: 1 | -1;
    dx: number;
    dz: number;
  }[] = [
    { direction: 'left', axis: 'x', sign: -1, dx: -1, dz: 0 },
    { direction: 'right', axis: 'x', sign: 1, dx: 1, dz: 0 },
    { direction: 'back', axis: 'z', sign: -1, dx: 0, dz: -1 },
    { direction: 'front', axis: 'z', sign: 1, dx: 0, dz: 1 },
  ];

  for (const d of dirs) {
    const startCoord =
      d.axis === 'x'
        ? d.sign === 1
          ? selObb.aabb.maxX
          : selObb.aabb.minX
        : d.sign === 1
        ? selObb.aabb.maxZ
        : selObb.aabb.minZ;
    const orthoCenter = d.axis === 'x' ? selObb.centerZ : selObb.centerX;

    // 1. Check wall distance along center ray from object edge
    const wallDist = raycastRoomWallMm(
      d.axis === 'x' ? startCoord : orthoCenter,
      d.axis === 'z' ? startCoord : orthoCenter,
      d.dx,
      d.dz,
      poly
    );

    let bestDist = wallDist !== null ? Math.round(wallDist) : Infinity;
    let bestTargetKind: 'object' | 'wall' = 'wall';
    let bestTargetId: string | undefined;
    let bestTargetName = 'Wall';
    let isCollision = false;

    // 2. Check neighbor objects whose orthogonal projection overlaps selected object
    for (const { obj, obb } of others) {
      // Skip objects on completely different vertical elevation (e.g. ceiling/tabletop vs floor)
      const selTop = sel.positionMm.y + sel.dimensionsMm.height;
      const objTop = obj.positionMm.y + obj.dimensionsMm.height;
      if (sel.positionMm.y >= objTop - 5 || obj.positionMm.y >= selTop - 5) continue;

      const orthoOverlap =
        d.axis === 'x'
          ? selObb.aabb.maxZ > obb.aabb.minZ + 10 && selObb.aabb.minZ < obb.aabb.maxZ - 10
          : selObb.aabb.maxX > obb.aabb.minX + 10 && selObb.aabb.minX < obb.aabb.maxX - 10;

      if (!orthoOverlap) continue;

      const otherCenter = d.axis === 'x' ? obb.centerX : obb.centerZ;
      const selCenter = d.axis === 'x' ? selObb.centerX : selObb.centerZ;
      if ((otherCenter - selCenter) * d.sign <= 0) continue;

      const targetEdge =
        d.axis === 'x'
          ? d.sign === 1
            ? obb.aabb.minX
            : obb.aabb.maxX
          : d.sign === 1
          ? obb.aabb.minZ
          : obb.aabb.maxZ;

      const gap = Math.round((targetEdge - startCoord) * d.sign);
      const colliding = obbsOverlap2D(selObb, obb);

      if (colliding || (gap >= -5 && gap < bestDist)) {
        bestDist = gap;
        bestTargetKind = 'object';
        bestTargetId = obj.id;
        bestTargetName = obj.name;
        isCollision = colliding || gap < 0;
        if (isCollision) break;
      }
    }

    if (Number.isFinite(bestDist)) {
      const endCoord = startCoord + bestDist * d.sign;
      const startMm: Vector3Mm =
        d.axis === 'x' ? { x: startCoord, y, z: orthoCenter } : { x: orthoCenter, y, z: startCoord };
      const endMm: Vector3Mm =
        d.axis === 'x' ? { x: endCoord, y, z: orthoCenter } : { x: orthoCenter, y, z: endCoord };

      results.push({
        id: `sd-${d.direction}`,
        direction: d.direction,
        axis: d.axis,
        sign: d.sign,
        startMm,
        endMm,
        distanceMm: bestDist,
        isCollision,
        targetKind: bestTargetKind,
        targetId: bestTargetId,
        targetName: bestTargetName,
      });
    }
  }

  return results;
}

/**
 * Compute dynamic Object Snap & Smart Alignment guides during drag.
 */
export function computeSmartAlignmentAndSnap(
  dragged: LabObject,
  candidateX: number,
  candidateZ: number,
  allObjects: LabObject[],
  room: RoomConfig,
  options: { objectSnap: boolean; smartAlign: boolean; thresholdMm?: number }
): { x: number; z: number; guides: AlignmentGuide[] } {
  const threshold = options.thresholdMm ?? 65;
  const poly = getRoomPolygonMm(room);
  const virtualObj: LabObject = {
    ...dragged,
    positionMm: { ...dragged.positionMm, x: candidateX, z: candidateZ },
  };
  const obb = getObjectObb2D(virtualObj);
  const hw = (obb.aabb.maxX - obb.aabb.minX) / 2;
  const hd = (obb.aabb.maxZ - obb.aabb.minZ) / 2;

  let snappedX = candidateX;
  let snappedZ = candidateZ;
  let bestDx = threshold + 1;
  let bestDz = threshold + 1;
  const guides: AlignmentGuide[] = [];
  const y = dragged.positionMm.y + 18;

  const others = allObjects
    .filter((o) => o.id !== dragged.id && o.visible && o.parentObjectId !== dragged.id)
    .map((o) => ({ obj: o, obb: getObjectObb2D(o) }));

  // Check alignment against other objects' edges and centers
  for (const { obb: other } of others) {
    const xPairs: { self: number; target: number; kind: 'edge' | 'center' }[] = [
      { self: candidateX, target: other.centerX, kind: 'center' },
      { self: obb.aabb.minX, target: other.aabb.minX, kind: 'edge' },
      { self: obb.aabb.maxX, target: other.aabb.maxX, kind: 'edge' },
      { self: obb.aabb.minX, target: other.aabb.maxX, kind: 'edge' },
      { self: obb.aabb.maxX, target: other.aabb.minX, kind: 'edge' },
    ];
    for (const p of xPairs) {
      const delta = p.target - p.self;
      if (Math.abs(delta) < bestDx) {
        bestDx = Math.abs(delta);
        if (options.objectSnap && !dragged.axisLock?.x) snappedX = Math.round(candidateX + delta);
        if (options.smartAlign) {
          guides.push({
            kind: p.kind,
            axis: 'x',
            coordMm: p.target,
            startMm: { x: p.target, y, z: Math.min(obb.aabb.minZ, other.aabb.minZ) - 200 },
            endMm: { x: p.target, y, z: Math.max(obb.aabb.maxZ, other.aabb.maxZ) + 200 },
            label: p.kind === 'center' ? 'Center X' : 'Align X',
          });
        }
      }
    }

    const zPairs: { self: number; target: number; kind: 'edge' | 'center' }[] = [
      { self: candidateZ, target: other.centerZ, kind: 'center' },
      { self: obb.aabb.minZ, target: other.aabb.minZ, kind: 'edge' },
      { self: obb.aabb.maxZ, target: other.aabb.maxZ, kind: 'edge' },
      { self: obb.aabb.minZ, target: other.aabb.maxZ, kind: 'edge' },
      { self: obb.aabb.maxZ, target: other.aabb.minZ, kind: 'edge' },
    ];
    for (const p of zPairs) {
      const delta = p.target - p.self;
      if (Math.abs(delta) < bestDz) {
        bestDz = Math.abs(delta);
        if (options.objectSnap && !dragged.axisLock?.z) snappedZ = Math.round(candidateZ + delta);
        if (options.smartAlign) {
          guides.push({
            kind: p.kind,
            axis: 'z',
            coordMm: p.target,
            startMm: { x: Math.min(obb.aabb.minX, other.aabb.minX) - 200, y, z: p.target },
            endMm: { x: Math.max(obb.aabb.maxX, other.aabb.maxX) + 200, y, z: p.target },
            label: p.kind === 'center' ? 'Center Z' : 'Align Z',
          });
        }
      }
    }
  }

  // Wall alignment (snap to room polygon edges)
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if (Math.abs(a.x - b.x) < 1) {
      const wallX = a.x;
      for (const edgeX of [candidateX - hw, candidateX + hw]) {
        const delta = wallX - edgeX;
        if (Math.abs(delta) < bestDx) {
          bestDx = Math.abs(delta);
          if (options.objectSnap && !dragged.axisLock?.x) snappedX = Math.round(candidateX + delta);
          if (options.smartAlign) {
            guides.push({
              kind: 'wall',
              axis: 'x',
              coordMm: wallX,
              startMm: { x: wallX, y, z: Math.min(a.z, b.z) },
              endMm: { x: wallX, y, z: Math.max(a.z, b.z) },
              label: 'Wall X',
            });
          }
        }
      }
    } else if (Math.abs(a.z - b.z) < 1) {
      const wallZ = a.z;
      for (const edgeZ of [candidateZ - hd, candidateZ + hd]) {
        const delta = wallZ - edgeZ;
        if (Math.abs(delta) < bestDz) {
          bestDz = Math.abs(delta);
          if (options.objectSnap && !dragged.axisLock?.z) snappedZ = Math.round(candidateZ + delta);
          if (options.smartAlign) {
            guides.push({
              kind: 'wall',
              axis: 'z',
              coordMm: wallZ,
              startMm: { x: Math.min(a.x, b.x), y, z: wallZ },
              endMm: { x: Math.max(a.x, b.x), y, z: wallZ },
              label: 'Wall Z',
            });
          }
        }
      }
    }
  }

  // Keep only the tightest guide per axis to avoid clutter
  const finalGuides: AlignmentGuide[] = [];
  const xGuide = guides.filter((g) => g.axis === 'x').pop();
  const zGuide = guides.filter((g) => g.axis === 'z').pop();
  if (xGuide) finalGuides.push(xGuide);
  if (zGuide) finalGuides.push(zGuide);

  return { x: snappedX, z: snappedZ, guides: finalGuides };
}

/**
 * Validate whether an object at (candidateX, candidateZ) stays inside room polygon and avoids collisions.
 */
export function validatePlacementBoundsAndCollision(
  obj: LabObject,
  candidateX: number,
  candidateZ: number,
  allObjects: LabObject[],
  room: RoomConfig
): { ok: boolean; reason?: string } {
  const poly = getRoomPolygonMm(room);
  const candidateObj: LabObject = {
    ...obj,
    positionMm: { ...obj.positionMm, x: candidateX, z: candidateZ },
  };
  const obb = getObjectObb2D(candidateObj);

  for (const [cx, cz] of obb.corners) {
    if (!isPointInPolygon2D(cx, cz, poly)) {
      return { ok: false, reason: 'Position exceeds room polygon boundary.' };
    }
  }

  const selTop = candidateObj.positionMm.y + candidateObj.dimensionsMm.height;
  for (const other of allObjects) {
    if (
      other.id === obj.id ||
      !other.visible ||
      other.parentObjectId === obj.id ||
      obj.parentObjectId === other.id
    ) {
      continue;
    }
    const otherTop = other.positionMm.y + other.dimensionsMm.height;
    if (candidateObj.positionMm.y >= otherTop - 5 || other.positionMm.y >= selTop - 5) continue;
    const otherObb = getObjectObb2D(other);
    if (obbsOverlap2D(obb, otherObb)) {
      return { ok: false, reason: `Collision with ${other.name}.` };
    }
  }

  return { ok: true };
}

/**
 * Generate snap candidates (corners, midpoints, center) for an object in world mm.
 */
export function getObjectSnapCandidates(obj: LabObject): SnapCandidate[] {
  const obb = getObjectObb2D(obj);
  const yFloor = obj.positionMm.y;
  const yTop = obj.positionMm.y + obj.dimensionsMm.height;
  const hw = obj.dimensionsMm.width / 2;
  const hd = obj.dimensionsMm.depth / 2;

  const list: SnapCandidate[] = [
    {
      kind: 'center',
      pointMm: { x: obb.centerX, y: yFloor, z: obb.centerZ },
      objectId: obj.id,
      localOffsetMm: { x: 0, y: 0, z: 0 },
    },
  ];

  const localCorners: [number, number][] = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ];

  localCorners.forEach(([lx, lz], idx) => {
    const [wx, wz] = obb.corners[idx];
    list.push({
      kind: 'corner',
      pointMm: { x: Math.round(wx), y: yFloor, z: Math.round(wz) },
      objectId: obj.id,
      localOffsetMm: { x: lx, y: 0, z: lz },
    });
    list.push({
      kind: 'corner',
      pointMm: { x: Math.round(wx), y: yTop, z: Math.round(wz) },
      objectId: obj.id,
      localOffsetMm: { x: lx, y: obj.dimensionsMm.height, z: lz },
    });
  });

  const localMids: [number, number][] = [
    [0, -hd],
    [hw, 0],
    [0, hd],
    [-hw, 0],
  ];
  for (const [lx, lz] of localMids) {
    const wx = obb.centerX + lx * obb.ux + lz * obb.vx;
    const wz = obb.centerZ + lx * obb.uz + lz * obb.vz;
    list.push({
      kind: 'midpoint',
      pointMm: { x: Math.round(wx), y: yFloor, z: Math.round(wz) },
      objectId: obj.id,
      localOffsetMm: { x: lx, y: 0, z: lz },
    });
  }

  return list;
}
