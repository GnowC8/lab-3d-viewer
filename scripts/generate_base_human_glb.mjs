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

  // 19-bone humanoid skeleton (total height ~1.71 m, ground pivot at Y = 0)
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

  // Materials (named cleanly so instance customization can swap shirt/trousers/shoes)
  const skinMat = new THREE.MeshStandardMaterial({
    name: 'HumanSkin',
    color: new THREE.Color('#EAC2A6'),
    roughness: 0.58,
    metalness: 0.02,
  });
  const lipMat = new THREE.MeshStandardMaterial({
    name: 'HumanLips',
    color: new THREE.Color('#C98878'),
    roughness: 0.55,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    name: 'HumanHair',
    color: new THREE.Color('#1B1D24'),
    roughness: 0.78,
    metalness: 0.05,
  });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({
    name: 'HumanEyeWhite',
    color: new THREE.Color('#F8FAFC'),
    roughness: 0.25,
    metalness: 0.0,
  });
  const eyeIrisMat = new THREE.MeshStandardMaterial({
    name: 'HumanEyeIris',
    color: new THREE.Color('#14171F'),
    roughness: 0.18,
    metalness: 0.05,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    name: 'HumanShirt',
    color: new THREE.Color('#FFFFFF'),
    roughness: 0.70,
    metalness: 0.02,
  });
  const trousersMat = new THREE.MeshStandardMaterial({
    name: 'HumanTrousers',
    color: new THREE.Color('#1E293B'),
    roughness: 0.76,
    metalness: 0.04,
  });
  const beltMat = new THREE.MeshStandardMaterial({
    name: 'HumanBelt',
    color: new THREE.Color('#17171B'),
    roughness: 0.45,
    metalness: 0.15,
  });
  const buckleMat = new THREE.MeshStandardMaterial({
    name: 'HumanBuckle',
    color: new THREE.Color('#CBD5E1'),
    roughness: 0.28,
    metalness: 0.85,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    name: 'HumanShoes',
    color: new THREE.Color('#18181B'),
    roughness: 0.48,
    metalness: 0.12,
  });
  const soleMat = new THREE.MeshStandardMaterial({
    name: 'HumanShoeSole',
    color: new THREE.Color('#0F172A'),
    roughness: 0.85,
    metalness: 0.04,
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

  // --- Torso (natural oval cross-section, broad chest, tapered waist) ---
  const waistGeo = new THREE.CylinderGeometry(0.145, 0.152, 0.19, 22);
  waistGeo.scale(1.0, 1.0, 0.68);
  addSkinnedPart('ShirtWaist', waistGeo, shirtMat, spine.idx, [0, 1.01, 0]);

  const chestGeo = new THREE.CylinderGeometry(0.182, 0.145, 0.28, 24);
  chestGeo.scale(1.0, 1.0, 0.66);
  addSkinnedPart('ShirtChest', chestGeo, shirtMat, chest.idx, [0, 1.24, 0]);

  // Rounded upper shoulder yoke so shoulder-to-chest transition is smooth
  const yokeGeo = new THREE.SphereGeometry(0.182, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5);
  yokeGeo.scale(1.04, 0.42, 0.65);
  addSkinnedPart('ShirtYoke', yokeGeo, shirtMat, chest.idx, [0, 1.375, 0]);

  // Polo / Shirt collar + front placket
  const collarGeo = new THREE.TorusGeometry(0.066, 0.015, 10, 20);
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.scale(1.0, 1.0, 0.92);
  addSkinnedPart('ShirtCollar', collarGeo, shirtMat, chest.idx, [0, 1.425, 0.004]);

  const placketGeo = new THREE.BoxGeometry(0.028, 0.12, 0.012);
  addSkinnedPart('ShirtPlacket', placketGeo, shirtMat, chest.idx, [0, 1.34, 0.114], [-0.08, 0, 0]);

  // Belt & metallic buckle at waist
  const beltGeo = new THREE.CylinderGeometry(0.154, 0.154, 0.032, 22);
  beltGeo.scale(1.0, 1.0, 0.70);
  addSkinnedPart('WaistBelt', beltGeo, beltMat, hips.idx, [0, 0.925, 0]);
  addSkinnedPart('BeltBuckle', new THREE.BoxGeometry(0.042, 0.028, 0.012), buckleMat, hips.idx, [0, 0.925, 0.108]);

  // --- Neck & Expressive Head ---
  addSkinnedPart('NeckMesh', new THREE.CylinderGeometry(0.048, 0.056, 0.105, 18), skinMat, neck.idx, [0, 1.47, 0]);

  // Cranium + tapered jaw
  const headGeo = new THREE.SphereGeometry(0.102, 26, 22);
  headGeo.scale(0.88, 1.12, 0.96);
  addSkinnedPart('HeadMesh', headGeo, skinMat, head.idx, [0, 1.59, 0.008]);

  const jawGeo = new THREE.SphereGeometry(0.072, 18, 14);
  jawGeo.scale(0.86, 0.92, 0.88);
  addSkinnedPart('JawMesh', jawGeo, skinMat, head.idx, [0, 1.545, 0.016]);

  // Eyes (sclera + dark iris) & Eyebrows
  for (const ex of [0.033, -0.033]) {
    const scleraGeo = new THREE.SphereGeometry(0.012, 12, 10);
    scleraGeo.scale(1.1, 0.82, 0.65);
    addSkinnedPart(ex > 0 ? 'EyeWhiteL' : 'EyeWhiteR', scleraGeo, eyeWhiteMat, head.idx, [ex, 1.598, 0.092]);

    const irisGeo = new THREE.SphereGeometry(0.0075, 12, 10);
    irisGeo.scale(1.0, 1.0, 0.65);
    addSkinnedPart(ex > 0 ? 'EyeIrisL' : 'EyeIrisR', irisGeo, eyeIrisMat, head.idx, [ex, 1.598, 0.0975]);

    const browGeo = new THREE.BoxGeometry(0.027, 0.0055, 0.008);
    addSkinnedPart(
      ex > 0 ? 'EyebrowL' : 'EyebrowR',
      browGeo,
      hairMat,
      head.idx,
      [ex, 1.618, 0.094],
      [0, 0, ex > 0 ? -0.08 : 0.08]
    );
  }

  // Nose & subtle mouth
  const noseGeo = new THREE.ConeGeometry(0.012, 0.032, 10);
  addSkinnedPart('NoseMesh', noseGeo, skinMat, head.idx, [0, 1.576, 0.103], [Math.PI / 2.25, 0, 0]);

  const mouthGeo = new THREE.TorusGeometry(0.015, 0.0032, 8, 14, Math.PI * 0.75);
  addSkinnedPart('MouthMesh', mouthGeo, lipMat, head.idx, [0, 1.548, 0.092], [Math.PI * 0.9, 0, -Math.PI * 0.12]);

  // Ears
  for (const ex of [0.088, -0.088]) {
    const earGeo = new THREE.SphereGeometry(0.017, 10, 10);
    earGeo.scale(0.5, 1.15, 0.75);
    addSkinnedPart(ex > 0 ? 'EarLeft' : 'EarRight', earGeo, skinMat, head.idx, [ex, 1.585, -0.004]);
  }

  // Layered Hair (crown + back taper + sideburns + swept front fringe)
  const hairCapGeo = new THREE.SphereGeometry(0.107, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);
  hairCapGeo.scale(0.91, 1.10, 1.01);
  addSkinnedPart('HairCap', hairCapGeo, hairMat, head.idx, [0, 1.598, -0.003], [-0.18, 0, 0]);

  const hairBackGeo = new THREE.CylinderGeometry(0.09, 0.068, 0.085, 16);
  hairBackGeo.scale(0.92, 1.0, 0.75);
  addSkinnedPart('HairBack', hairBackGeo, hairMat, head.idx, [0, 1.555, -0.044]);

  // Front fringe tufts
  for (const [fx, fy, fz, rx, rz, sx] of [
    [-0.032, 1.662, 0.066, 0.25, 0.28, 0.042],
    [0.015, 1.668, 0.072, 0.22, -0.18, 0.046],
    [0.056, 1.652, 0.054, 0.20, -0.45, 0.034],
  ]) {
    const tuftGeo = new THREE.SphereGeometry(sx, 12, 10);
    tuftGeo.scale(1.15, 0.52, 0.85);
    addSkinnedPart('HairFringe', tuftGeo, hairMat, head.idx, [fx, fy, fz], [rx, 0, rz]);
  }

  // Sideburns
  for (const sx of [0.082, -0.082]) {
    const sbGeo = new THREE.BoxGeometry(0.014, 0.042, 0.022);
    addSkinnedPart(sx > 0 ? 'SideburnL' : 'SideburnR', sbGeo, hairMat, head.idx, [sx, 1.60, 0.015]);
  }

  // --- Arms (Shoulder deltoid cap + sleeve + elbow joint + forearm + sculpted hand) ---
  for (const [side, uIdx, fIdx, hIdx, sx, sign] of [
    ['Left', lUpperArm.idx, lForearm.idx, lHand.idx, 0.205, 1],
    ['Right', rUpperArm.idx, rForearm.idx, rHand.idx, -0.205, -1],
  ]) {
    // Rounded shoulder cap
    const shoulderCap = new THREE.SphereGeometry(0.057, 16, 12);
    shoulderCap.scale(0.95, 1.05, 0.9);
    addSkinnedPart(`${side}ShoulderCap`, shoulderCap, shirtMat, uIdx, [sx * 0.94, 1.385, 0]);

    // Short sleeve
    addSkinnedPart(`${side}Sleeve`, new THREE.CylinderGeometry(0.054, 0.048, 0.145, 16), shirtMat, uIdx, [sx, 1.32, 0]);

    // Upper arm skin + elbow joint sphere
    addSkinnedPart(`${side}UpperArmSkin`, new THREE.CylinderGeometry(0.042, 0.038, 0.15, 14), skinMat, uIdx, [sx, 1.19, 0]);
    addSkinnedPart(`${side}ElbowJoint`, new THREE.SphereGeometry(0.038, 12, 10), skinMat, fIdx, [sx, 1.115, 0]);

    // Forearm + wrist
    addSkinnedPart(`${side}Forearm`, new THREE.CylinderGeometry(0.038, 0.029, 0.24, 16), skinMat, fIdx, [sx, 1.00, 0]);

    // Sculpted Hand (palm + fingers + thumb)
    const palmGeo = new THREE.SphereGeometry(0.032, 12, 10);
    palmGeo.scale(0.48, 1.15, 0.85);
    addSkinnedPart(`${side}Palm`, palmGeo, skinMat, hIdx, [sx, 0.865, 0.005]);

    const fingersGeo = new THREE.CapsuleGeometry(0.015, 0.046, 6, 10);
    fingersGeo.scale(0.65, 1.0, 1.35);
    addSkinnedPart(`${side}Fingers`, fingersGeo, skinMat, hIdx, [sx, 0.818, 0.01], [0.1, 0, 0]);

    const thumbGeo = new THREE.CapsuleGeometry(0.0085, 0.024, 4, 8);
    addSkinnedPart(`${side}Thumb`, thumbGeo, skinMat, hIdx, [sx - sign * 0.01, 0.855, 0.032], [0.45, 0, -sign * 0.25]);
  }

  // --- Pelvis & Legs (Trousers + Knee joints + Tapered cuffs) ---
  const pelvisGeo = new THREE.CylinderGeometry(0.15, 0.148, 0.16, 22);
  pelvisGeo.scale(1.0, 1.0, 0.70);
  addSkinnedPart('PelvisMesh', pelvisGeo, trousersMat, hips.idx, [0, 0.85, 0]);

  for (const [side, tIdx, sIdx, fIdx, lx] of [
    ['Left', lThigh.idx, lShin.idx, lFoot.idx, 0.095],
    ['Right', rThigh.idx, rShin.idx, rFoot.idx, -0.095],
  ]) {
    // Hip joint cap
    addSkinnedPart(`${side}HipJoint`, new THREE.SphereGeometry(0.078, 14, 12), trousersMat, tIdx, [lx, 0.82, 0]);
    // Thigh
    addSkinnedPart(`${side}Thigh`, new THREE.CylinderGeometry(0.078, 0.060, 0.39, 18), trousersMat, tIdx, [lx, 0.64, 0]);
    // Knee joint cap
    addSkinnedPart(`${side}KneeJoint`, new THREE.SphereGeometry(0.059, 14, 12), trousersMat, sIdx, [lx, 0.45, 0]);
    // Shin
    addSkinnedPart(`${side}Shin`, new THREE.CylinderGeometry(0.059, 0.046, 0.39, 18), trousersMat, sIdx, [lx, 0.26, 0]);

    // Sculpted Shoe (dark sole resting at Y = 0.000 + rounded shoe upper)
    const soleGeo = new THREE.BoxGeometry(0.094, 0.018, 0.22);
    addSkinnedPart(`${side}ShoeSole`, soleGeo, soleMat, fIdx, [lx, 0.009, 0.042]);

    const shoeHeelGeo = new THREE.CylinderGeometry(0.044, 0.046, 0.058, 14);
    addSkinnedPart(`${side}ShoeHeel`, shoeHeelGeo, shoeMat, fIdx, [lx, 0.044, -0.022]);

    const shoeUpperGeo = new THREE.BoxGeometry(0.088, 0.046, 0.14);
    addSkinnedPart(`${side}ShoeUpper`, shoeUpperGeo, shoeMat, fIdx, [lx, 0.039, 0.035]);

    const toeCapGeo = new THREE.SphereGeometry(0.044, 14, 12);
    toeCapGeo.scale(1.0, 0.56, 1.35);
    addSkinnedPart(`${side}ShoeToe`, toeCapGeo, shoeMat, fIdx, [lx, 0.032, 0.098]);
  }

  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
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
