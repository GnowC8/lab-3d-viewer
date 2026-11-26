import type { LabObject } from '../types/lab';
import { degToRad } from './units';

export const SURFACE_HOST_TYPES = new Set([
  'workbench',
  'steel_workbench',
  'table',
  'table_wooden_large',
  'desk_parametric',
]);

export function isSurfaceHost(obj: LabObject): boolean {
  return SURFACE_HOST_TYPES.has(obj.type) || Boolean(obj.mountingSurface);
}

export function getHostSurfaceElevationMm(host: LabObject): number {
  return host.positionMm.y + (host.mountingSurface?.elevationMm ?? host.dimensionsMm.height);
}

export function findSupportingTableSurface(
  objects: LabObject[],
  excludeId: string,
  xMm: number,
  zMm: number
): { elevationMm: number; host: LabObject } | null {
  let best: { elevationMm: number; host: LabObject } | null = null;
  for (const host of objects) {
    if (host.id === excludeId || !host.visible || !isSurfaceHost(host)) continue;

    const dx = xMm - host.positionMm.x;
    const dz = zMm - host.positionMm.z;
    const rad = degToRad(host.rotationDeg.y || 0);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const localX = dx * cos - dz * sin;
    const localZ = dx * sin + dz * cos;

    const halfW = (host.mountingSurface?.boundsMm?.width ?? host.dimensionsMm.width) / 2;
    const halfD = (host.mountingSurface?.boundsMm?.depth ?? host.dimensionsMm.depth) / 2;
    if (Math.abs(localX) <= halfW && Math.abs(localZ) <= halfD) {
      const elev = getHostSurfaceElevationMm(host);
      if (!best || elev > best.elevationMm) {
        best = { elevationMm: elev, host };
      }
    }
  }
  return best;
}

/**
 * Check whether all 4 corners of child's rotated XZ footprint fit inside host's rotated XZ bounds.
 */
export function checkTableFootprintOverflow(
  child: LabObject,
  host: LabObject
): { overflows: boolean; maxOverhangMm: number } {
  const cHalfW = child.dimensionsMm.width / 2;
  const cHalfD = child.dimensionsMm.depth / 2;
  const cRad = degToRad(child.rotationDeg.y || 0);
  const cCos = Math.cos(cRad);
  const cSin = Math.sin(cRad);

  const hRad = degToRad(host.rotationDeg.y || 0);
  const hCos = Math.cos(hRad);
  const hSin = Math.sin(hRad);
  const hHalfW = (host.mountingSurface?.boundsMm?.width ?? host.dimensionsMm.width) / 2;
  const hHalfD = (host.mountingSurface?.boundsMm?.depth ?? host.dimensionsMm.depth) / 2;

  const corners = [
    [-cHalfW, -cHalfD],
    [cHalfW, -cHalfD],
    [cHalfW, cHalfD],
    [-cHalfW, cHalfD],
  ];

  let maxOverhang = 0;
  for (const [lx, lz] of corners) {
    // World XZ of child corner
    const wx = child.positionMm.x + lx * cCos + lz * cSin;
    const wz = child.positionMm.z - lx * cSin + lz * cCos;
    // Transform into host local XZ
    const dx = wx - host.positionMm.x;
    const dz = wz - host.positionMm.z;
    const hx = dx * hCos - dz * hSin;
    const hz = dx * hSin + dz * hCos;

    const ox = Math.abs(hx) - hHalfW;
    const oz = Math.abs(hz) - hHalfD;
    if (ox > maxOverhang) maxOverhang = ox;
    if (oz > maxOverhang) maxOverhang = oz;
  }

  return {
    overflows: maxOverhang > 1,
    maxOverhangMm: Math.max(0, Math.round(maxOverhang)),
  };
}
