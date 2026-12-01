import { describe, expect, it } from 'vitest';
import type { LabObject } from '../../types/lab';
import { evaluateLayoutSafety } from '../collisionCheck';

function makeObj(overrides: Partial<LabObject> & { id: string }): LabObject {
  return {
    name: overrides.id,
    type: 'box',
    templateId: 'test-tpl',
    category: 'equipment',
    dimensionsMm: { width: 1000, depth: 600, height: 750 },
    positionMm: { x: 2000, y: 0, z: 2000 },
    rotationDeg: { x: 0, y: 0, z: 0 },
    verificationStatus: 'measured',
    color: '#94a3b8',
    zoneId: null,
    locked: false,
    visible: true,
    notes: '',
    updatedAt: '2026-12-01T00:00:00.000Z',
    ...overrides,
  };
}

describe('evaluateLayoutSafety', () => {
  it('detects floor overlap between intersecting objects', () => {
    const a = makeObj({ id: 'a', positionMm: { x: 1000, y: 0, z: 1000 } });
    const b = makeObj({ id: 'b', positionMm: { x: 1500, y: 0, z: 1000 } });
    const report = evaluateLayoutSafety([a, b]);
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0].kind).toBe('overlap');
    expect(report.overlapIds.has('a')).toBe(true);
    expect(report.overlapIds.has('b')).toBe(true);
  });

  it('ignores vertically stacked or parent-attached equipment', () => {
    const bench = makeObj({
      id: 'bench',
      dimensionsMm: { width: 1400, depth: 800, height: 750 },
      positionMm: { x: 2000, y: 0, z: 2000 },
    });
    const cnc = makeObj({
      id: 'cnc',
      dimensionsMm: { width: 650, depth: 600, height: 750 },
      positionMm: { x: 2000, y: 750, z: 2000 },
      parentObjectId: 'bench',
    });
    const report = evaluateLayoutSafety([bench, cnc]);
    expect(report.issues).toHaveLength(0);
  });

  it('ignores flush-aligned adjacent desks (< 25 mm gap)', () => {
    const d1 = makeObj({
      id: 'd1',
      dimensionsMm: { width: 1200, depth: 600, height: 750 },
      positionMm: { x: 1000, y: 0, z: 1000 },
    });
    const d2 = makeObj({
      id: 'd2',
      dimensionsMm: { width: 1200, depth: 600, height: 750 },
      positionMm: { x: 2205, y: 0, z: 1000 },
    });
    const report = evaluateLayoutSafety([d1, d2], { minAisleMm: 600 });
    expect(report.issues).toHaveLength(0);
  });

  it('flags narrow aisle between 25 mm and minAisleMm (even when rotated)', () => {
    const a = makeObj({
      id: 'a',
      dimensionsMm: { width: 1000, depth: 600, height: 750 },
      positionMm: { x: 1000, y: 0, z: 1000 },
    });
    const b = makeObj({
      id: 'b',
      dimensionsMm: { width: 1000, depth: 600, height: 750 },
      positionMm: { x: 2100, y: 0, z: 1000 },
      rotationDeg: { x: 0, y: 90, z: 0 },
    });
    // a right edge = 1500; b rotated 90deg has half-width along X = 300 -> left edge = 1800 -> gap = 300 mm
    const report = evaluateLayoutSafety([a, b], { minAisleMm: 600 });
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0].kind).toBe('narrow_aisle');
    expect(report.issues[0].gapMm).toBe(300);
  });

  it('returns zero issues when aisle clearance meets threshold', () => {
    const a = makeObj({ id: 'a', positionMm: { x: 1000, y: 0, z: 1000 } });
    const b = makeObj({ id: 'b', positionMm: { x: 2700, y: 0, z: 1000 } });
    // gap = 700 mm >= 600 mm
    const report = evaluateLayoutSafety([a, b], { minAisleMm: 600 });
    expect(report.issues).toHaveLength(0);
  });
});
