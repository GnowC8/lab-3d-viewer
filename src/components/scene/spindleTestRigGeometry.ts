import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type SpindleMaterialKey = 'steel' | 'cover' | 'dark' | 'silver' | 'blue' | 'yellow';

export const SPINDLE_COLORS: Record<SpindleMaterialKey, string> = {
  steel: '#9CA0A0',
  cover: '#C0BFB5',
  dark: '#232628',
  silver: '#BEC2C6',
  blue: '#0F71D2',
  yellow: '#EDBB0C',
};

function toYupPos(px: number, py: number, pz: number): [number, number, number] {
  return [px, pz, -py];
}

function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  // Remove uv if inconsistent across primitives (some primitives have uv, some don't)
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}

function makeBox(
  dx: number,
  dy: number,
  dz: number,
  px: number,
  py: number,
  pz: number
): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(dx, dz, dy);
  const [x, y, z] = toYupPos(px, py, pz);
  geo.translate(x, y, z);
  return normalizeForMerge(geo);
}

function makeCyl(
  r: number,
  h: number,
  px: number,
  py: number,
  pz: number,
  axis: 'x' | 'y' | 'z' = 'z',
  segments = 24
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(r, r, h, segments);
  if (axis === 'x') geo.rotateZ(Math.PI / 2);
  else if (axis === 'y') geo.rotateX(Math.PI / 2);
  const [x, y, z] = toYupPos(px, py, pz);
  geo.translate(x, y, z);
  return normalizeForMerge(geo);
}

function makeTorus(
  majorR: number,
  minorR: number,
  px: number,
  py: number,
  pz: number
): THREE.BufferGeometry {
  const geo = new THREE.TorusGeometry(majorR, minorR, 10, 24);
  const [x, y, z] = toYupPos(px, py, pz);
  geo.translate(x, y, z);
  return normalizeForMerge(geo);
}

function makeTubeSegments(
  pts: [number, number, number][],
  r: number
): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const vectors = pts.map(([px, py, pz]) => new THREE.Vector3(...toYupPos(px, py, pz)));

  for (let i = 0; i < vectors.length - 1; i++) {
    const a = vectors[i];
    const b = vectors[i + 1];
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    if (len < 1e-5) continue;
    const cyl = new THREE.CylinderGeometry(r, r, len, 10);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
    cyl.applyQuaternion(quat);
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
    cyl.translate(mid.x, mid.y, mid.z);
    out.push(normalizeForMerge(cyl));
  }

  for (let i = 1; i < vectors.length - 1; i++) {
    const sph = new THREE.SphereGeometry(r, 8, 6);
    sph.translate(vectors[i].x, vectors[i].y, vectors[i].z);
    out.push(normalizeForMerge(sph));
  }

  return out;
}

export interface SpindleRigMergedGeometries {
  steel: THREE.BufferGeometry;
  cover: THREE.BufferGeometry;
  dark: THREE.BufferGeometry;
  silver: THREE.BufferGeometry;
  blue: THREE.BufferGeometry;
  yellow: THREE.BufferGeometry;
}

let cachedGeometries: SpindleRigMergedGeometries | null = null;

/**
 * Builds and caches the exact merged geometries from build_spindle.py
 * at canonical dimensions (1.0 x 0.85 x 0.5 m, Y-up, ground pivot at (0,0,0)).
 * Reduces 120+ parts down to 6 draw calls.
 */
export function getSpindleRigMergedGeometries(): SpindleRigMergedGeometries {
  if (cachedGeometries) return cachedGeometries;

  const buckets: Record<SpindleMaterialKey, THREE.BufferGeometry[]> = {
    steel: [],
    cover: [],
    dark: [],
    silver: [],
    blue: [],
    yellow: [],
  };

  // Base plate
  buckets.steel.push(makeBox(1, 0.5, 0.045, 0, 0, 0.0475));

  // 4 feet & 4 lifting eyes
  for (const x of [-0.43, 0.43]) {
    for (const y of [-0.19, 0.19]) {
      buckets.steel.push(makeBox(0.09, 0.085, 0.025, x, y, 0.0125));
      buckets.silver.push(makeCyl(0.026, 0.012, x, y, 0.076, 'z'));
      buckets.silver.push(makeTorus(0.024, 0.006, x, y, 0.105));
    }
  }

  // Vertical support frame
  buckets.steel.push(makeBox(0.035, 0.32, 0.66, -0.32, 0, 0.4));
  for (const y of [-0.145, 0.145]) {
    buckets.steel.push(makeBox(0.36, 0.035, 0.66, -0.13, y, 0.4));
  }
  buckets.steel.push(makeBox(0.43, 0.34, 0.04, -0.13, 0, 0.67));
  buckets.steel.push(makeBox(0.43, 0.34, 0.04, -0.13, 0, 0.11));

  // Sheet metal protective cover
  buckets.cover.push(makeBox(0.57, 0.37, 0.012, -0.14, 0, 0.844));
  for (const y of [-0.179, 0.179]) {
    buckets.cover.push(makeBox(0.57, 0.012, 0.17, -0.14, y, 0.765));
  }
  buckets.cover.push(makeBox(0.012, 0.346, 0.17, -0.419, 0, 0.765));

  // Spindle assembly (static barrel & lower collar; pulley can also be static or animated)
  buckets.silver.push(makeCyl(0.072, 0.42, -0.08, 0, 0.39, 'z', 32));
  buckets.dark.push(makeCyl(0.049, 0.09, -0.08, 0, 0.15, 'z', 24));

  // Servo motor mount & body + cooling fins
  buckets.steel.push(makeBox(0.31, 0.26, 0.12, 0.29, 0, 0.13));
  buckets.dark.push(makeBox(0.18, 0.19, 0.25, 0.28, 0, 0.315));
  for (let i = 0; i < 10; i++) {
    const x = 0.199 + i * 0.018;
    for (const y of [-0.104, 0.104]) {
      buckets.dark.push(makeBox(0.008, 0.018, 0.224, x, y, 0.315));
    }
  }
  for (let i = 0; i < 8; i++) {
    buckets.dark.push(makeBox(0.018, 0.008, 0.224, 0.379, -0.078 + i * 0.022, 0.315));
  }
  buckets.dark.push(makeBox(0.22, 0.23, 0.018, 0.28, 0, 0.19));
  buckets.dark.push(makeBox(0.205, 0.215, 0.023, 0.28, 0, 0.45));
  buckets.dark.push(makeCyl(0.081, 0.045, 0.28, 0, 0.481, 'z', 24));

  // Motor connectors
  for (const z of [0.415, 0.33]) {
    buckets.dark.push(makeCyl(0.028, 0.065, 0.405, 0.04, z, 'x', 20));
    buckets.silver.push(makeCyl(0.032, 0.015, 0.435, 0.04, z, 'x', 20));
  }

  // Utility box
  buckets.dark.push(makeBox(0.19, 0.075, 0.26, 0.09, 0.19, 0.2));

  // Mounting bolts
  for (const x of [-0.32, 0.045]) {
    for (const z of [0.22, 0.52, 0.7, 0.79]) {
      buckets.silver.push(makeCyl(0.009, 0.009, x, z > 0.68 ? -0.186 : -0.165, z, 'y', 12));
    }
  }

  // Blue pneumatic tube
  buckets.blue.push(
    ...makeTubeSegments(
      [
        [0.08, 0.21, 0.32],
        [0.2, 0.225, 0.22],
        [0.41, 0.224, 0.12],
        [0.45, 0.13, 0.085],
        [0.3, -0.16, 0.085],
        [0.12, -0.2, 0.16],
      ],
      0.008
    )
  );

  // Yellow electrical cable
  buckets.yellow.push(
    ...makeTubeSegments(
      [
        [-0.36, -0.16, 0.18],
        [-0.3, -0.21, 0.09],
        [0.05, -0.22, 0.085],
        [0.35, -0.2, 0.085],
        [0.43, -0.1, 0.1],
        [0.42, 0.01, 0.31],
      ],
      0.008
    )
  );

  // Black electrical & sensor cables
  buckets.dark.push(
    ...makeTubeSegments(
      [
        [0.465, 0.04, 0.415],
        [0.46, 0.09, 0.34],
        [0.45, 0.16, 0.13],
        [0.35, 0.2, 0.085],
        [0.02, 0.2, 0.085],
        [-0.24, 0.18, 0.18],
      ],
      0.013
    ),
    ...makeTubeSegments(
      [
        [-0.3, -0.18, 0.69],
        [-0.4, -0.21, 0.5],
        [-0.42, -0.21, 0.25],
        [-0.34, -0.2, 0.1],
        [-0.12, -0.18, 0.09],
      ],
      0.005
    )
  );

  cachedGeometries = {
    steel: mergeGeometries(buckets.steel, false),
    cover: mergeGeometries(buckets.cover, false),
    dark: mergeGeometries(buckets.dark, false),
    silver: mergeGeometries(buckets.silver, false),
    blue: mergeGeometries(buckets.blue, false),
    yellow: mergeGeometries(buckets.yellow, false),
  };

  return cachedGeometries;
}
