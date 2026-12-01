import type { LabObject } from '../types/lab';
import { getObjectObb2D, type Obb2D } from './geometryMath';

export interface SafetyIssue {
  id: string;
  kind: 'overlap' | 'narrow_aisle';
  objectAId: string;
  objectAName: string;
  objectBId: string;
  objectBName: string;
  gapMm: number;
}

export interface SafetyCheckReport {
  issues: SafetyIssue[];
  overlapIds: Set<string>;
  narrowAisleIds: Set<string>;
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 1e-9 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
  const dx = px - (ax + t * vx);
  const dz = pz - (az + t * vz);
  return dx * dx + dz * dz;
}

function obbOverlapAndGapMm(a: Obb2D, b: Obb2D): { overlaps: boolean; gapMm: number } {
  const axes: [number, number][] = [
    [a.ux, a.uz],
    [a.vx, a.vz],
    [b.ux, b.uz],
    [b.vx, b.vz],
  ];
  const dx = b.centerX - a.centerX;
  const dz = b.centerZ - a.centerZ;

  let minOverlap = Infinity;
  for (const [ax, az] of axes) {
    const dist = Math.abs(dx * ax + dz * az);
    const rA = a.halfW * Math.abs(a.ux * ax + a.uz * az) + a.halfD * Math.abs(a.vx * ax + a.vz * az);
    const rB = b.halfW * Math.abs(b.ux * ax + b.uz * az) + b.halfD * Math.abs(b.vx * ax + b.vz * az);
    const ov = rA + rB - dist;
    if (ov < minOverlap) minOverlap = ov;
    if (ov <= 2) {
      // Separated on this SAT axis; compute exact 2D edge/corner distance
      let minDistSq = Infinity;
      for (let i = 0; i < 4; i++) {
        const [paX, paZ] = a.corners[i];
        const [pbX, pbZ] = b.corners[i];
        for (let j = 0; j < 4; j++) {
          const [b1x, b1z] = b.corners[j];
          const [b2x, b2z] = b.corners[(j + 1) % 4];
          minDistSq = Math.min(minDistSq, pointToSegmentDistSq(paX, paZ, b1x, b1z, b2x, b2z));

          const [a1x, a1z] = a.corners[j];
          const [a2x, a2z] = a.corners[(j + 1) % 4];
          minDistSq = Math.min(minDistSq, pointToSegmentDistSq(pbX, pbZ, a1x, a1z, a2x, a2z));
        }
      }
      return { overlaps: false, gapMm: Math.round(Math.sqrt(minDistSq)) };
    }
  }

  return { overlaps: true, gapMm: -Math.round(minOverlap) };
}

/**
 * Evaluates all visible objects for 3D overlap collisions and narrow aisles.
 * Objects stacked vertically or attached via parentObjectId are excluded from overlap,
 * and flush-aligned furniture (0..25 mm gap) is excluded from narrow-aisle warnings.
 */
export function evaluateLayoutSafety(
  objects: LabObject[],
  options: { minAisleMm?: number; flushToleranceMm?: number } = {}
): SafetyCheckReport {
  const minAisleMm = options.minAisleMm ?? 600;
  const flushToleranceMm = options.flushToleranceMm ?? 25;

  const visible = objects.filter((o) => o.visible);
  const obbs = visible.map((o) => ({ obj: o, obb: getObjectObb2D(o) }));

  const issues: SafetyIssue[] = [];
  const overlapIds = new Set<string>();
  const narrowAisleIds = new Set<string>();

  for (let i = 0; i < obbs.length; i++) {
    const { obj: a, obb: obbA } = obbs[i];
    const aBottom = a.positionMm.y;
    const aTop = a.positionMm.y + a.dimensionsMm.height;

    for (let j = i + 1; j < obbs.length; j++) {
      const { obj: b, obb: obbB } = obbs[j];
      if (a.parentObjectId === b.id || b.parentObjectId === a.id) continue;

      const bBottom = b.positionMm.y;
      const bTop = b.positionMm.y + b.dimensionsMm.height;
      const verticalOverlap = Math.min(aTop, bTop) - Math.max(aBottom, bBottom);
      if (verticalOverlap <= 10) continue;

      // Skip quick AABB pairs far apart
      if (
        obbA.aabb.maxX + minAisleMm < obbB.aabb.minX ||
        obbB.aabb.maxX + minAisleMm < obbA.aabb.minX ||
        obbA.aabb.maxZ + minAisleMm < obbB.aabb.minZ ||
        obbB.aabb.maxZ + minAisleMm < obbA.aabb.minZ
      ) {
        continue;
      }

      const { overlaps, gapMm } = obbOverlapAndGapMm(obbA, obbB);
      if (overlaps) {
        overlapIds.add(a.id);
        overlapIds.add(b.id);
        issues.push({
          id: `overlap-${a.id}-${b.id}`,
          kind: 'overlap',
          objectAId: a.id,
          objectAName: a.name,
          objectBId: b.id,
          objectBName: b.name,
          gapMm,
        });
      } else if (gapMm >= flushToleranceMm && gapMm < minAisleMm) {
        narrowAisleIds.add(a.id);
        narrowAisleIds.add(b.id);
        issues.push({
          id: `aisle-${a.id}-${b.id}`,
          kind: 'narrow_aisle',
          objectAId: a.id,
          objectAName: a.name,
          objectBId: b.id,
          objectBName: b.name,
          gapMm,
        });
      }
    }
  }

  return { issues, overlapIds, narrowAisleIds };
}
