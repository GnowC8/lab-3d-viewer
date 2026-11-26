import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Polyfill FileReader for Node.js GLTFExporter binary mode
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
 * Creates a lightweight beveled box geometry centered at (0, 0, 0)
 * whose exact outer bounding box is (width, height, depth).
 */
function createBeveledBoxGeometry(width, height, depth, bevel = 0.0025) {
  const b = Math.min(bevel, width * 0.2, height * 0.2, depth * 0.2);
  const innerW = Math.max(0.001, width - 2 * b);
  const innerH = Math.max(0.001, height - 2 * b);
  const innerD = Math.max(0.001, depth - 2 * b);

  const hw = innerW / 2;
  const hh = innerH / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh);
  shape.lineTo(hw, -hh);
  shape.lineTo(hw, hh);
  shape.lineTo(-hw, hh);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 2,
    curveSegments: 1,
  });

  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function buildGreyPanelDesk() {
  const root = new THREE.Group();
  root.name = 'DeskGreyPanel';

  // Shared semi-matte PBR materials
  const tabletopMat = new THREE.MeshStandardMaterial({
    name: 'LightGreyLaminate',
    color: new THREE.Color('#D5D8DC'),
    roughness: 0.48,
    metalness: 0.04,
  });

  const sidePanelMat = new THREE.MeshStandardMaterial({
    name: 'DarkGreyPanel',
    color: new THREE.Color('#505B64'),
    roughness: 0.55,
    metalness: 0.06,
  });

  const modestyPanelMat = new THREE.MeshStandardMaterial({
    name: 'MediumGreyModesty',
    color: new THREE.Color('#69747E'),
    roughness: 0.55,
    metalness: 0.06,
  });

  // Dimensions in meters (125 x 76 x 75 cm overall)
  const totalW = 1.25;
  const totalD = 0.76;
  const totalH = 0.75;

  const topThick = 0.025; // 2.5 cm
  const sideThick = 0.025; // 2.5 cm
  const sideDepth = 0.66; // 66 cm (5 cm inset front & back)
  const sideHeight = totalH - topThick; // 72.5 cm
  const sideInsetX = 0.05; // 5 cm inset from left & right edges

  const modestyW = 1.1; // 110 cm (fits exactly between side panels)
  const modestyThick = 0.018; // 1.8 cm
  const modestyH = 0.35; // 35 cm

  // 1. Tabletop: 125 x 76 x 2.5 cm
  const tabletopGeo = createBeveledBoxGeometry(totalW, topThick, totalD, 0.003);
  const tabletopMesh = new THREE.Mesh(tabletopGeo, tabletopMat);
  tabletopMesh.name = 'Tabletop';
  tabletopMesh.position.set(0, totalH - topThick / 2, 0);
  root.add(tabletopMesh);

  // 2. Two solid side panels: 2.5 x 66 x 72.5 cm (shared geometry & material)
  const sidePanelGeo = createBeveledBoxGeometry(sideThick, sideHeight, sideDepth, 0.0025);
  const sideX = totalW / 2 - sideInsetX - sideThick / 2; // 0.625 - 0.05 - 0.0125 = 0.5625 m
  const sideY = sideHeight / 2; // 0.3625 m

  const leftPanel = new THREE.Mesh(sidePanelGeo, sidePanelMat);
  leftPanel.name = 'SidePanelLeft';
  leftPanel.position.set(-sideX, sideY, 0);
  root.add(leftPanel);

  const rightPanel = new THREE.Mesh(sidePanelGeo, sidePanelMat);
  rightPanel.name = 'SidePanelRight';
  rightPanel.position.set(sideX, sideY, 0);
  root.add(rightPanel);

  // 3. Modesty panel: 110 x 1.8 x 35 cm, recessed near rear of kneehole
  const modestyGeo = createBeveledBoxGeometry(modestyW, modestyH, modestyThick, 0.002);
  const modestyMesh = new THREE.Mesh(modestyGeo, modestyPanelMat);
  modestyMesh.name = 'ModestyPanel';
  const modestyY = sideHeight - modestyH / 2; // 0.725 - 0.175 = 0.55 m
  const modestyZ = -(sideDepth / 2 - 0.05 - modestyThick / 2); // 5 cm inset from rear of side panels
  modestyMesh.position.set(0, modestyY, modestyZ);
  root.add(modestyMesh);

  // Normalize / verify exact bounding box (1.25 x 0.75 x 0.76 m) and pivot at (0, 0, 0)
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  let triangleCount = 0;
  root.traverse((child) => {
    if (child.isMesh && child.geometry) {
      const geo = child.geometry;
      if (geo.index) triangleCount += geo.index.count / 3;
      else if (geo.attributes.position) triangleCount += geo.attributes.position.count / 3;
    }
  });

  console.log(
    `Bounding box (m): X=${size.x.toFixed(4)}, Y=${size.y.toFixed(4)}, Z=${size.z.toFixed(4)}`
  );
  console.log(
    `Pivot check: minY=${box.min.y.toFixed(5)}, centerX=${center.x.toFixed(5)}, centerZ=${center.z.toFixed(5)}`
  );
  console.log(`Total triangles: ${Math.round(triangleCount)}`);

  return root;
}

async function main() {
  const scene = new THREE.Scene();
  scene.add(buildGreyPanelDesk());

  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(Buffer.from(result));
        } else {
          reject(new Error('Expected binary ArrayBuffer from GLTFExporter'));
        }
      },
      (err) => reject(err),
      { binary: true }
    );
  });

  const outPath = path.resolve('assets/furniture/desk_grey_panel.glb');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, glbBuffer);
  console.log(`Saved GLB: ${outPath} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
