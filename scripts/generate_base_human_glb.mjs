import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class FileReader {
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((ab) => {
        this.result = ab;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((ab) => {
        const b64 = Buffer.from(ab).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend({ target: this });
        if (this.onload) this.onload({ target: this });
      });
    }
  };
}

/**
 * Helper to create a rigid-skinned BufferGeometry bound to a single bone index
 * (with optional smooth blend to parent bone near joints).
 */
function bindGeoToBone(geo, boneIndex, parentBoneIndex = boneIndex, splitY = null) {
  const nonIdx = geo.index ? geo.toNonIndexed() : geo;
  const pos = nonIdx.attributes.position;
  const count = pos.count;
  const skinIndices = new Uint16Array(count * 4);
  const skinWeights = new Float32Array(count * 4);

  for (let i = 0; i < count; i++) {
    const y = pos.getY(i);
    let w0 = 1.0;
    let w1 = 0.0;
    if (splitY !== null && parentBoneIndex !== boneIndex) {
      const t = THREE.MathUtils.clamp((y - splitY.min) / Math.max(0.001, splitY.max - splitY.min), 0, 1);
      w0 = t;
      w1 = 1 - t;
    }
    skinIndices[i * 4] = boneIndex;
    skinIndices[i * 4 + 1] = parentBoneIndex;
    skinWeights[i * 4] = w0;
    skinWeights[i * 4 + 1] = w1;
  }

  nonIdx.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  nonIdx.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  nonIdx.computeVertexNormals();
  return nonIdx;
}

function buildBaseHuman() {
  const root = new THREE.Group();
  root.name = 'LabMemberBaseRoot';

  // 19-bone humanoid skeleton (total height = 1.700 m, ground pivot at Y = 0)
  const bones = [];
  const makeBone = (name, parent, x, y, z) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    const idx = bones.length;
    bones.push(b);
    return { bone: b, idx };
  };

  const hips = makeBone('Hips', null, 0, 0.90, 0);
  const spine = makeBone('Spine', hips.bone, 0, 0.14, 0);
  const chest = makeBone('Chest', spine.bone, 0, 0.20, 0);
  const neck = makeBone('Neck', chest.bone, 0, 0.22, 0);
  const head = makeBone('Head', neck.bone, 0, 0.09, 0);

  const lShoulder = makeBone('LeftShoulder', chest.bone, 0.09, 0.17, 0);
  const lUpperArm = makeBone('LeftUpperArm', lShoulder.bone, 0.11, 0, 0);
  const lForearm = makeBone('LeftForearm', lUpperArm.bone, 0, -0.27, 0);
  const lHand = makeBone('LeftHand', lForearm.bone, 0, -0.24, 0);

  const rShoulder = makeBone('RightShoulder', chest.bone, -0.09, 0.17, 0);
  const rUpperArm = makeBone('RightUpperArm', rShoulder.bone, -0.11, 0, 0);
  const rForearm = makeBone('RightForearm', rUpperArm.bone, 0, -0.27, 0);
  const rHand = makeBone('RightHand', rForearm.bone, 0, -0.24, 0);

  const lThigh = makeBone('LeftThigh', hips.bone, 0.095, -0.04, 0);
  const lShin = makeBone('LeftShin', lThigh.bone, 0, -0.40, 0);
  const lFoot = makeBone('LeftFoot', lShin.bone, 0, -0.40, 0);

  const rThigh = makeBone('RightThigh', hips.bone, -0.095, -0.04, 0);
  const rShin = makeBone('RightShin', rThigh.bone, 0, -0.40, 0);
  const rFoot = makeBone('RightFoot', rShin.bone, 0, -0.40, 0);

  root.add(hips.bone);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  // Materials (named cleanly so instance customization can clone only shirt/trousers/shoes)
  const skinMat = new THREE.MeshStandardMaterial({
    name: 'HumanSkin',
    color: new THREE.Color('#E8BEA0'),
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    name: 'HumanHair',
    color: new THREE.Color('#1B1D21'),
    roughness: 0.82,
    metalness: 0.04,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    name: 'HumanShirt',
    color: new THREE.Color('#FFFFFF'),
    roughness: 0.72,
    metalness: 0.02,
  });
  const trousersMat = new THREE.MeshStandardMaterial({
    name: 'HumanTrousers',
    color: new THREE.Color('#1E293B'),
    roughness: 0.76,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    name: 'HumanShoes',
    color: new THREE.Color('#18181B'),
    roughness: 0.52,
    metalness: 0.12,
  });

  const addSkinnedPart = (name, geo, mat, boneIdx, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    const g = geo.clone();
    if (rot[0] || rot[1] || rot[2]) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]);
    g.translate(pos[0], pos[1], pos[2]);
    const bound = bindGeoToBone(g, boneIdx);
    const mesh = new THREE.SkinnedMesh(bound, mat);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.bind(skeleton, new THREE.Matrix4());
    root.add(mesh);
  };

  // --- Torso (Shirt: White) ---
  // Waist / Hips shirt hem
  addSkinnedPart(
    'ShirtWaist',
    new THREE.CylinderGeometry(0.145, 0.15, 0.18, 18),
    shirtMat,
    spine.idx,
    [0, 1.0, 0]
  );
  // Chest / Shoulders (tapered natural torso)
  addSkinnedPart(
    'ShirtChest',
    new THREE.CylinderGeometry(0.175, 0.148, 0.28, 20),
    shirtMat,
    chest.idx,
    [0, 1.24, 0]
  );
  // Collar
  addSkinnedPart(
    'ShirtCollar',
    new THREE.CylinderGeometry(0.068, 0.078, 0.045, 16),
    shirtMat,
    chest.idx,
    [0, 1.40, 0]
  );

  // --- Neck & Head (Semi-realistic natural proportions) ---
  addSkinnedPart(
    'NeckMesh',
    new THREE.CylinderGeometry(0.052, 0.058, 0.11, 16),
    skinMat,
    neck.idx,
    [0, 1.47, 0]
  );
  // Cranium + Jaw (slightly elongated ellipsoid)
  const headGeo = new THREE.SphereGeometry(0.105, 22, 18);
  headGeo.scale(0.92, 1.15, 1.0);
  addSkinnedPart('HeadMesh', headGeo, skinMat, head.idx, [0, 1.585, 0.008]);

  // Subtle Nose bridge
  addSkinnedPart(
    'NoseMesh',
    new THREE.ConeGeometry(0.015, 0.042, 8),
    skinMat,
    head.idx,
    [0, 1.575, 0.105],
    [Math.PI / 2.2, 0, 0]
  );
  // Ears
  addSkinnedPart('EarLeft', new THREE.SphereGeometry(0.018, 8, 8), skinMat, head.idx, [0.095, 1.585, 0]);
  addSkinnedPart('EarRight', new THREE.SphereGeometry(0.018, 8, 8), skinMat, head.idx, [-0.095, 1.585, 0]);

  // Short Black Hair
  const hairCapGeo = new THREE.SphereGeometry(0.11, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
  hairCapGeo.scale(0.94, 1.12, 1.03);
  addSkinnedPart('HairCap', hairCapGeo, hairMat, head.idx, [0, 1.595, -0.005], [-0.18, 0, 0]);
  // Back hair taper
  addSkinnedPart(
    'HairBack',
    new THREE.CylinderGeometry(0.095, 0.072, 0.08, 14),
    hairMat,
    head.idx,
    [0, 1.56, -0.045]
  );

  // --- Arms (Short-sleeve shirt + skin forearm + hands) ---
  for (const [side, uIdx, fIdx, hIdx, sx] of [
    ['Left', lUpperArm.idx, lForearm.idx, lHand.idx, 0.20],
    ['Right', rUpperArm.idx, rForearm.idx, rHand.idx, -0.20],
  ]) {
    // Sleeve cap
    addSkinnedPart(
      `${side}Sleeve`,
      new THREE.CylinderGeometry(0.056, 0.05, 0.16, 14),
      shirtMat,
      uIdx,
      [sx, 1.33, 0]
    );
    // Lower upper-arm (skin)
    addSkinnedPart(
      `${side}UpperArmSkin`,
      new THREE.CylinderGeometry(0.044, 0.04, 0.14, 14),
      skinMat,
      uIdx,
      [sx, 1.20, 0]
    );
    // Forearm
    addSkinnedPart(
      `${side}Forearm`,
      new THREE.CylinderGeometry(0.039, 0.032, 0.24, 14),
      skinMat,
      fIdx,
      [sx, 1.02, 0]
    );
    // Hand (palm + fingers block)
    const handGeo = new THREE.BoxGeometry(0.032, 0.10, 0.068);
    addSkinnedPart(`${side}Hand`, handGeo, skinMat, hIdx, [sx, 0.85, 0.01]);
  }

  // --- Pelvis & Legs (Trousers: Black) ---
  addSkinnedPart(
    'PelvisMesh',
    new THREE.CylinderGeometry(0.148, 0.142, 0.16, 18),
    trousersMat,
    hips.idx,
    [0, 0.88, 0]
  );

  for (const [side, tIdx, sIdx, fIdx, lx] of [
    ['Left', lThigh.idx, lShin.idx, lFoot.idx, 0.095],
    ['Right', rThigh.idx, rShin.idx, rFoot.idx, -0.095],
  ]) {
    // Thigh
    addSkinnedPart(
      `${side}Thigh`,
      new THREE.CylinderGeometry(0.078, 0.062, 0.40, 16),
      trousersMat,
      tIdx,
      [lx, 0.66, 0]
    );
    // Shin
    addSkinnedPart(
      `${side}Shin`,
      new THREE.CylinderGeometry(0.06, 0.048, 0.40, 16),
      trousersMat,
      sIdx,
      [lx, 0.27, 0]
    );
    // Shoe (resting at Y = 0.000)
    const shoeGeo = new THREE.BoxGeometry(0.092, 0.068, 0.22);
    addSkinnedPart(`${side}Shoe`, shoeGeo, shoeMat, fIdx, [lx, 0.034, 0.045]);
  }

  // Fix: only keep one bone hierarchy in root (already added hips.bone)
  // Verify bounds
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  console.log(
    `Base Human BBox (m): W=${size.x.toFixed(4)}, H=${size.y.toFixed(4)}, D=${size.z.toFixed(4)}, minY=${box.min.y.toFixed(4)}`
  );

  return root;
}

async function main() {
  const scene = new THREE.Scene();
  scene.add(buildBaseHuman());

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => {
        if (result instanceof ArrayBuffer) resolve(Buffer.from(result));
        else reject(new Error('Expected binary ArrayBuffer'));
      },
      (err) => reject(err),
      { binary: true }
    );
  });

  const outPath = path.resolve('assets/characters/lab_member_base.glb');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, glbBuffer);
  console.log(`Saved GLB: ${outPath} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
