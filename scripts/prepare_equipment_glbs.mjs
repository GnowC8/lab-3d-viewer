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

function normalizeToBox(group, targetW, targetH, targetD) {
  group.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(group);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const wrapper = new THREE.Group();
  group.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
  const scaler = new THREE.Group();
  scaler.scale.set(
    rawSize.x > 0.0001 ? targetW / rawSize.x : 1,
    rawSize.y > 0.0001 ? targetH / rawSize.y : 1,
    rawSize.z > 0.0001 ? targetD / rawSize.z : 1
  );
  scaler.add(group);
  wrapper.add(scaler);
  return wrapper;
}

async function exportGlb(scene, outFile) {
  const exporter = new GLTFExporter();
  const glbBuffer = await new Promise((resolve, reject) => {
    exporter.parse(
      scene,
      (res) => {
        if (res instanceof ArrayBuffer) resolve(Buffer.from(res));
        else reject(new Error('Expected ArrayBuffer'));
      },
      reject,
      { binary: true }
    );
  });
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(outFile, glbBuffer);

  const checkBox = new THREE.Box3().setFromObject(scene);
  const checkSize = new THREE.Vector3();
  checkBox.getSize(checkSize);
  console.log(
    `Saved ${outFile} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB) | Size: ${checkSize.x.toFixed(4)} x ${checkSize.y.toFixed(4)} x ${checkSize.z.toFixed(4)} m | minY=${checkBox.min.y.toFixed(5)}`
  );
}

async function prepareStandingFan() {
  const rawBuf = await fs.readFile('assets/equipment/fan_standing_raw.glb');
  const ab = rawBuf.buffer.slice(rawBuf.byteOffset, rawBuf.byteOffset + rawBuf.byteLength);
  const loader = new GLTFLoader();
  const gltf = await new Promise((resolve, reject) => loader.parse(ab, '', resolve, reject));

  const bladeMat = new THREE.MeshStandardMaterial({
    name: 'FanBlades',
    color: new THREE.Color('#E87924'),
    roughness: 0.42,
    metalness: 0.08,
  });

  const bodyMat = new THREE.MeshStandardMaterial({
    name: 'FanBody',
    color: new THREE.Color('#1E2226'),
    roughness: 0.52,
    metalness: 0.3,
  });

  gltf.scene.traverse((child) => {
    if (child.isMesh) {
      const isBlade =
        child.name.toLowerCase().includes('blade') ||
        (child.material && child.material.name === 'carcass');
      child.material = isBlade ? bladeMat : bodyMat;
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const normalized = normalizeToBox(gltf.scene, 0.5, 1.45, 0.5);
  const scene = new THREE.Scene();
  scene.add(normalized);
  await exportGlb(scene, 'assets/equipment/fan_standing.glb');
}

async function buildDesktopMonitor() {
  const root = new THREE.Group();
  root.name = 'DesktopMonitor';

  const bodyMat = new THREE.MeshStandardMaterial({
    name: 'MonitorBody',
    color: new THREE.Color('#1B1F24'),
    roughness: 0.48,
    metalness: 0.18,
  });

  const screenOffMat = new THREE.MeshStandardMaterial({
    name: 'MonitorScreenOff',
    color: new THREE.Color('#0B0D10'),
    roughness: 0.22,
    metalness: 0.12,
  });

  // Target overall: 540 mm (W) x 220 mm (D) x 450 mm (H)
  // Flat rectangular base: 240 x 14 x 220 mm
  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.22), bodyMat);
  baseMesh.position.set(0, 0.007, 0);
  baseMesh.name = 'MonitorBase';
  root.add(baseMesh);

  // Rectangular vertical support column: 55 x 320 x 30 mm
  const colMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.32, 0.03), bodyMat);
  colMesh.position.set(0, 0.014 + 0.16, -0.055);
  colMesh.name = 'MonitorStandColumn';
  root.add(colMesh);

  // VESA mount neck: 75 x 75 x 24 mm
  const neckMesh = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.024), bodyMat);
  neckMesh.position.set(0, 0.295, -0.032);
  neckMesh.name = 'MonitorVesaNeck';
  root.add(neckMesh);

  // 16:9 Flat-screen monitor housing: 540 x 312 x 22 mm (top at Y = 0.450 m)
  const panelH = 0.312;
  const panelCenterY = 0.45 - panelH / 2; // 0.294 m -> bottom at 0.138 m, top at 0.450 m
  const bezelMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, panelH, 0.022), bodyMat);
  bezelMesh.position.set(0, panelCenterY, -0.01);
  bezelMesh.name = 'MonitorBezel';
  root.add(bezelMesh);

  // Powered-off black display screen on +Z face
  const screenMesh = new THREE.Mesh(new THREE.BoxGeometry(0.522, 0.294, 0.004), screenOffMat);
  screenMesh.position.set(0, panelCenterY, 0.003);
  screenMesh.name = 'MonitorScreen';
  root.add(screenMesh);

  const normalized = normalizeToBox(root, 0.54, 0.45, 0.22);
  const scene = new THREE.Scene();
  scene.add(normalized);
  await exportGlb(scene, 'assets/equipment/monitor_desktop.glb');
}

await prepareStandingFan();
await buildDesktopMonitor();
