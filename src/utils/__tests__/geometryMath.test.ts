import { describe, expect, it } from 'vitest';
import type { LabObject, RoomConfig } from '../../types/lab';
import { getObjectObb2D, getRoomPolygonMm } from '../geometryMath';

describe('geometryMath', () => {
  it('builds rectangular room polygon from widthX and depthZ', () => {
    const room: RoomConfig = {
      id: 'room-1',
      name: 'Test Room',
      shapeType: 'rectangle',
      dimensionsMm: { widthX: 9000, depthZ: 9850, heightY: 3000 },
      wallThicknessMm: 200,
      gridSpacingMm: 500,
      verificationStatus: 'measured',
      notes: '',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    expect(getRoomPolygonMm(room)).toEqual([
      { x: 0, z: 0 },
      { x: 9000, z: 0 },
      { x: 9000, z: 9850 },
      { x: 0, z: 9850 },
    ]);
  });

  it('computes rotated 2D OBB AABB bounds accurately', () => {
    const obj: LabObject = {
      id: 'obj-1',
      name: 'Bench',
      type: 'box',
      templateId: 'test-tpl',
      category: 'workbench',
      dimensionsMm: { width: 1200, depth: 600, height: 750 },
      positionMm: { x: 3000, y: 0, z: 4000 },
      rotationDeg: { x: 0, y: 90, z: 0 },
      verificationStatus: 'measured',
      color: '#ccc',
      zoneId: null,
      locked: false,
      visible: true,
      notes: '',
      updatedAt: '2026-12-01T00:00:00.000Z',
    };
    const obb = getObjectObb2D(obj);
    expect(Math.round(obb.aabb.minX)).toBe(2700);
    expect(Math.round(obb.aabb.maxX)).toBe(3300);
    expect(Math.round(obb.aabb.minZ)).toBe(3400);
    expect(Math.round(obb.aabb.maxZ)).toBe(4600);
  });
});
