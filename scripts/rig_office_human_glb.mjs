import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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

function buildRigSkeleton() {
  const bones = [];
  const idxMap = {};
  const makeBone = (name, parent, x, y, z) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    if (parent) parent.add(b);
    const idx = bones.length;
    bones.push(b);
    idxMap[name] = idx;
    return b;
  };

  // 19-bone hierarchy matching behaviorRegistry.ts
  const hips = makeBone('Hips', null, 0, 0.90, 0);
  const spine = makeBone('Spine', hips, 0, 0.12, 0);
  const chest = makeBone('Chest', spine, 0, 0.22, 0);
  const neck = makeBone('Neck', chest, 0, 0.21, 0);
  makeBone('Head', neck, 0, 0.08, 0);

  const lShoulder = makeBone('LeftShoulder', chest, 0.09, 0.14, 0);
  const lUpperArm = makeBone('LeftUpperArm', lShoulder, 0.11, 0, 0);
  const lForearm = makeBone('LeftForearm', lUpperArm, 0.055, -0.23, 0);
  makeBone('LeftHand', lForearm, 0.025, -0.20, 0);

  const rShoulder = makeBone('RightShoulder', chest, -0.09, 0.14, 0);
  const rUpperArm = makeBone('RightUpperArm', rShoulder, -0.11, 0, 0);
  const rForearm = makeBone('RightForearm', rUpperArm, -0.055, -0.23, 0);
  makeBone('RightHand', rForearm, -0.025, -0.20, 0);

  const lThigh = makeBone('LeftThigh', hips, 0.09, -0.02, 0);
  const lShin = makeBone('LeftShin', lThigh, 0, -0.40, 0);
  makeBone('LeftFoot', lShin, 0, -0.385, 0);

  const rThigh = makeBone('RightThigh', hips, -0.09, -0.02, 0);
  const rShin = makeBone('RightShin', rThigh, 0, -0.40, 0);
  makeBone('RightFoot', rShin, 0, -0.385, 0);

  return { hips, bones, idxMap };
}

function smoothBlend(y, min, max) {
  return THREE.MathUtils.clamp((y - min) / Math.max(0.001, max - min), 0, 1);
}

function computeVertexWeights(name, x, y, idxMap) {
  // Returns [b0, b1, w0, w1]
  if (
    /^(face|ear|eye|iris|pupil|brow|frame|temple|bridge|nose|lips|hair_)/i.test(name)
  ) {
    return [idxMap.Head, 0, 1, 0];
  }
  if (name === 'neck') {
    if (y < 1.44) {
      const t = smoothBlend(y, 1.41, 1.46);
      return [idxMap.Neck, idxMap.Chest, t, 1 - t];
    }
    const t = smoothBlend(y, 1.49, 1.54);
    return [idxMap.Head, idxMap.Neck, t, 1 - t];
  }

  // Left arm (+X, suffix _1)
  if (name === 'sleeve_1' || name === 'cuff_1') {
    if (y < 1.19) {
      const t = smoothBlend(y, 1.13, 1.19);
      return [idxMap.LeftUpperArm, idxMap.LeftForearm, t, 1 - t];
    }
    if (x < 0.21) {
      const t = smoothBlend(x, 0.14, 0.21);
      return [idxMap.LeftUpperArm, idxMap.Chest, t, 1 - t];
    }
    return [idxMap.LeftUpperArm, 0, 1, 0];
  }
  if (name === 'forearm_1') {
    if (y < 0.98) {
      const t = smoothBlend(y, 0.93, 0.98);
      return [idxMap.LeftForearm, idxMap.LeftHand, t, 1 - t];
    }
    return [idxMap.LeftForearm, 0, 1, 0];
  }
  if (/^(hand_1|thumb_1|finger_1_)/.test(name)) {
    return [idxMap.LeftHand, 0, 1, 0];
  }

  // Right arm (-X, suffix _-1)
  if (name === 'sleeve_-1' || name === 'cuff_-1') {
    if (y < 1.19) {
      const t = smoothBlend(y, 1.13, 1.19);
      return [idxMap.RightUpperArm, idxMap.RightForearm, t, 1 - t];
    }
    if (x > -0.21) {
      const t = smoothBlend(-x, 0.14, 0.21);
      return [idxMap.RightUpperArm, idxMap.Chest, t, 1 - t];
    }
    return [idxMap.RightUpperArm, 0, 1, 0];
  }
  if (name === 'forearm_-1') {
    if (y < 0.98) {
      const t = smoothBlend(y, 0.93, 0.98);
      return [idxMap.RightForearm, idxMap.RightHand, t, 1 - t];
    }
    return [idxMap.RightForearm, 0, 1, 0];
  }
  if (/^(hand_-1|thumb_-1|finger_-1_)/.test(name)) {
    return [idxMap.RightHand, 0, 1, 0];
  }

  // Left leg (+X, suffix _1)
  if (name === 'trouser_1') {
    if (y >= 0.48) {
      const t = smoothBlend(y, 0.44, 0.53);
      return [idxMap.LeftThigh, idxMap.LeftShin, t, 1 - t];
    }
    if (y >= 0.13) {
      const t = smoothBlend(y, 0.44, 0.53);
      return [idxMap.LeftThigh, idxMap.LeftShin, t, 1 - t];
    }
    const t = smoothBlend(y, 0.08, 0.13);
    return [idxMap.LeftShin, idxMap.LeftFoot, t, 1 - t];
  }
  if (name === 'shoe_1' || name === 'sole_1') {
    return [idxMap.LeftFoot, 0, 1, 0];
  }

  // Right leg (-X, suffix _-1)
  if (name === 'trouser_-1') {
    if (y >= 0.13) {
      const t = smoothBlend(y, 0.44, 0.53);
      return [idxMap.RightThigh, idxMap.RightShin, t, 1 - t];
    }
    const t = smoothBlend(y, 0.08, 0.13);
    return [idxMap.RightShin, idxMap.RightFoot, t, 1 - t];
  }
  if (name === 'shoe_-1' || name === 'sole_-1') {
    return [idxMap.RightFoot, 0, 1, 0];
  }

  // Hips & Belt
  if (name === 'trouser_hips' || name === 'belt' || name === 'buckle') {
    return [idxMap.Hips, 0, 1, 0];
  }

  // Upper Torso accessories & Shirt
  if (/^(collar|lanyard|badge|pocket|pen)/.test(name)) {
    if (y < 1.15) {
      const t = smoothBlend(y, 1.05, 1.18);
      return [idxMap.Chest, idxMap.Spine, t, 1 - t];
    }
    return [idxMap.Chest, 0, 1, 0];
  }

  // Default torso / buttons: blend Hips -> Spine -> Chest by Y
  if (y < 1.02) {
    const t = smoothBlend(y, 0.92, 1.02);
    return [idxMap.Spine, idxMap.Hips, t, 1 - t];
  }
  if (y < 1.22) {
    const t = smoothBlend(y, 1.10, 1.22);
    return [idxMap.Chest, idxMap.Spine, t, 1 - t];
  }
  return [idxMap.Chest, 0, 1, 0];
}

function mapMaterialName(nodeName, origMat) {
  const mat = origMat.clone();
  if (/^(shirt_torso|sleeve_|cuff_|collar|pocket)/.test(nodeName)) {
    mat.name = 'HumanShirt';
  } else if (/^trouser/.test(nodeName)) {
    mat.name = 'HumanTrousers';
  } else if (/^shoe_/.test(nodeName)) {
    mat.name = 'HumanShoes';
  }
  return mat;
}

async function main() {
  const srcPath = path.resolve('assets/characters/human_office_male_v01.glb');
  const outPath = path.resolve('assets/characters/lab_member_base.glb');

  const raw = await fs.readFile(srcPath);
  const loader = new GLTFLoader();
  const gltf = await loader.parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    ''
  );

  gltf.scene.updateMatrixWorld(true);

  const root = new THREE.Group();
  root.name = 'LabMemberBaseRoot';
  const { hips, bones, idxMap } = buildRigSkeleton();
  root.add(hips);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);

  let meshCount = 0;
  gltf.scene.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    meshCount++;

    const geo = child.geometry.clone();
    geo.applyMatrix4(child.matrixWorld);

    const pos = geo.attributes.position;
    const count = pos.count;
    const skinIndices = new Uint16Array(count * 4);
    const skinWeights = new Float32Array(count * 4);

    for (let i = 0; i < count; i++) {
      const [b0, b1, w0, w1] = computeVertexWeights(
        child.name,
        pos.getX(i),
        pos.getY(i),
        idxMap
      );
      skinIndices[i * 4] = b0;
      skinIndices[i * 4 + 1] = b1;
      skinWeights[i * 4] = w0;
      skinWeights[i * 4 + 1] = w1;
    }

    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const mat = mapMaterialName(child.name, child.material);
    const skinned = new THREE.SkinnedMesh(geo, mat);
    skinned.name = child.name;
    skinned.castShadow = true;
    skinned.receiveShadow = true;
    skinned.bind(skeleton, new THREE.Matrix4());
    root.add(skinned);
  });

  console.log(`Rigged ${meshCount} meshes onto 19-bone skeleton.`);

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      root,
      (res) => resolve(Buffer.from(res)),
      (err) => reject(err),
      { binary: true }
    );
  });

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, glbBuffer);
  console.log(`Exported rigged model to ${outPath} (${(glbBuffer.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
