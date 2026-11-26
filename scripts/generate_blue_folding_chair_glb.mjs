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

function createRoundedRectShape(width, height, radius) {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

function buildBlueFoldingChair() {
  const root = new THREE.Group();
  root.name = 'ChairBlueFolding';

  // Realistic PBR Materials
  const blueCushionMat = new THREE.MeshStandardMaterial({
    name: 'BluePaddedVinyl',
    color: new THREE.Color('#1E5299'),
    roughness: 0.48,
    metalness: 0.04,
  });

  const backingShellMat = new THREE.MeshStandardMaterial({
    name: 'DarkBackingShell',
    color: new THREE.Color('#1E293B'),
    roughness: 0.65,
    metalness: 0.15,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    name: 'ChromeTubularSteel',
    color: new THREE.Color('#E5E9F0'),
    roughness: 0.16,
    metalness: 0.92,
  });

  const rubberMat = new THREE.MeshStandardMaterial({
    name: 'BlackRubberFeet',
    color: new THREE.Color('#18181B'),
    roughness: 0.88,
    metalness: 0.05,
  });

  // 1. Main Continuous Curved Chrome Frame (Front Legs + Backrest Arch)
  const mainCurvePoints = [
    new THREE.Vector3(-0.245, 0.018, 0.255),
    new THREE.Vector3(-0.242, 0.24, 0.16),
    new THREE.Vector3(-0.238, 0.46, 0.055),
    new THREE.Vector3(-0.232, 0.67, -0.075),
    new THREE.Vector3(-0.222, 0.845, -0.185),
    new THREE.Vector3(-0.17, 0.888, -0.212),
    new THREE.Vector3(0.0, 0.896, -0.218),
    new THREE.Vector3(0.17, 0.888, -0.212),
    new THREE.Vector3(0.222, 0.845, -0.185),
    new THREE.Vector3(0.232, 0.67, -0.075),
    new THREE.Vector3(0.238, 0.46, 0.055),
    new THREE.Vector3(0.242, 0.24, 0.16),
    new THREE.Vector3(0.245, 0.018, 0.255),
  ];
  const mainCurve = new THREE.CatmullRomCurve3(mainCurvePoints, false, 'centripetal', 0.5);
  const mainFrameGeo = new THREE.TubeGeometry(mainCurve, 64, 0.012, 14, false);
  const mainFrameMesh = new THREE.Mesh(mainFrameGeo, chromeMat);
  mainFrameMesh.name = 'MainChromeFrame';
  root.add(mainFrameMesh);

  // 2. Curved Rear Folding Leg Frame (Inverted U under seat)
  const rearCurvePoints = [
    new THREE.Vector3(-0.232, 0.018, -0.245),
    new THREE.Vector3(-0.228, 0.22, -0.13),
    new THREE.Vector3(-0.222, 0.435, 0.015),
    new THREE.Vector3(-0.195, 0.475, 0.045),
    new THREE.Vector3(0.0, 0.445, 0.05),
    new THREE.Vector3(0.195, 0.475, 0.045),
    new THREE.Vector3(0.222, 0.435, 0.015),
    new THREE.Vector3(0.228, 0.22, -0.13),
    new THREE.Vector3(0.232, 0.018, -0.245),
  ];
  const rearCurve = new THREE.CatmullRomCurve3(rearCurvePoints, false, 'centripetal', 0.5);
  const rearFrameGeo = new THREE.TubeGeometry(rearCurve, 44, 0.011, 12, false);
  const rearFrameMesh = new THREE.Mesh(rearFrameGeo, chromeMat);
  rearFrameMesh.name = 'RearChromeLegs';
  root.add(rearFrameMesh);

  // 3. Lower Front & Rear Cross-Brace Stretchers
  const addBrace = (name, p1, p2, radius = 0.009) => {
    const curve = new THREE.LineCurve3(p1, p2);
    const geo = new THREE.TubeGeometry(curve, 6, radius, 10, false);
    const mesh = new THREE.Mesh(geo, chromeMat);
    mesh.name = name;
    root.add(mesh);
  };
  addBrace(
    'FrontStretcher',
    new THREE.Vector3(-0.242, 0.165, 0.195),
    new THREE.Vector3(0.242, 0.165, 0.195)
  );
  addBrace(
    'RearStretcher',
    new THREE.Vector3(-0.228, 0.18, -0.155),
    new THREE.Vector3(0.228, 0.18, -0.155)
  );

  // Under-seat side rails & folding hinge rivets
  for (const side of [-1, 1]) {
    addBrace(
      side < 0 ? 'SeatRailLeft' : 'SeatRailRight',
      new THREE.Vector3(side * 0.21, 0.435, 0.19),
      new THREE.Vector3(side * 0.21, 0.425, -0.16),
      0.0085
    );
    const rivetGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.018, 12);
    rivetGeo.rotateZ(Math.PI / 2);
    const rivet = new THREE.Mesh(rivetGeo, chromeMat);
    rivet.position.set(side * 0.236, 0.455, 0.048);
    rivet.name = side < 0 ? 'HingeLeft' : 'HingeRight';
    root.add(rivet);
  }

  // 4. Black Rubber Feet Caps (4 floor contacts resting on Y = 0)
  const footPositions = [
    [-0.245, 0.015, 0.255, 0.36],
    [0.245, 0.015, 0.255, 0.36],
    [-0.232, 0.015, -0.245, -0.45],
    [0.232, 0.015, -0.245, -0.45],
  ];
  footPositions.forEach(([fx, fy, fz, tiltX], idx) => {
    const footGeo = new THREE.CylinderGeometry(0.014, 0.0165, 0.032, 14);
    const foot = new THREE.Mesh(footGeo, rubberMat);
    foot.position.set(fx, fy, fz);
    foot.rotation.x = tiltX;
    foot.name = `RubberFoot_${idx + 1}`;
    root.add(foot);
  });

  // 5. Rounded Blue Padded Seat Cushion
  const seatShape = createRoundedRectShape(0.415, 0.405, 0.055);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 5,
    curveSegments: 14,
  });
  seatGeo.rotateX(Math.PI / 2);
  seatGeo.center();
  const seatMesh = new THREE.Mesh(seatGeo, blueCushionMat);
  seatMesh.position.set(0, 0.468, 0.035);
  seatMesh.rotation.x = -0.045; // slight ergonomic tilt back
  seatMesh.name = 'BluePaddedSeat';
  root.add(seatMesh);

  // Under-seat slim support pan
  const panShape = createRoundedRectShape(0.40, 0.385, 0.045);
  const panGeo = new THREE.ExtrudeGeometry(panShape, {
    depth: 0.012,
    bevelEnabled: false,
    curveSegments: 10,
  });
  panGeo.rotateX(Math.PI / 2);
  panGeo.center();
  const panMesh = new THREE.Mesh(panGeo, backingShellMat);
  panMesh.position.set(0, 0.436, 0.035);
  panMesh.rotation.x = -0.045;
  panMesh.name = 'SeatUnderPan';
  root.add(panMesh);

  // 6. Rounded Blue Padded Backrest Cushion
  const backShape = createRoundedRectShape(0.415, 0.215, 0.052);
  const backGeo = new THREE.ExtrudeGeometry(backShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.016,
    bevelSegments: 5,
    curveSegments: 14,
  });
  backGeo.center();
  const backMesh = new THREE.Mesh(backGeo, blueCushionMat);
  backMesh.position.set(0, 0.748, -0.125);
  backMesh.rotation.x = -0.51; // follows curved backrest frame slope
  backMesh.name = 'BluePaddedBackrest';
  root.add(backMesh);

  // Backrest rear shell
  const backShellShape = createRoundedRectShape(0.395, 0.195, 0.044);
  const backShellGeo = new THREE.ExtrudeGeometry(backShellShape, {
    depth: 0.01,
    bevelEnabled: false,
    curveSegments: 10,
  });
  backShellGeo.center();
  const backShellMesh = new THREE.Mesh(backShellGeo, backingShellMat);
  backShellMesh.position.set(0, 0.742, -0.146);
  backShellMesh.rotation.x = -0.51;
  backShellMesh.name = 'BackrestShell';
  root.add(backShellMesh);

  // Ensure smooth normals on every mesh
  root.traverse((child) => {
    if (child.isMesh && child.geometry) {
      child.geometry.computeVertexNormals();
    }
  });

  // 7. Normalize bounding box to EXACT 0.60 x 0.90 x 0.60 m (60 x 60 x 90 cm)
  //    and place pivot at center of footprint at floor level (0, 0, 0)
  root.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(root);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const scaleX = 0.6 / rawSize.x;
  const scaleY = 0.9 / rawSize.y;
  const scaleZ = 0.6 / rawSize.z;

  const wrapper = new THREE.Group();
  wrapper.name = 'ChairBlueFoldingRoot';

  root.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);
  const scaler = new THREE.Group();
  scaler.scale.set(scaleX, scaleY, scaleZ);
  scaler.add(root);
  wrapper.add(scaler);

  wrapper.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(wrapper);
  const finalSize = new THREE.Vector3();
  const finalCenter = new THREE.Vector3();
  finalBox.getSize(finalSize);
  finalBox.getCenter(finalCenter);

  let triangleCount = 0;
  wrapper.traverse((child) => {
    if (child.isMesh && child.geometry) {
      const geo = child.geometry;
      if (geo.index) triangleCount += geo.index.count / 3;
      else if (geo.attributes.position) triangleCount += geo.attributes.position.count / 3;
    }
  });

  console.log(
    `Normalized bbox (m): X=${finalSize.x.toFixed(4)}, Y=${finalSize.y.toFixed(4)}, Z=${finalSize.z.toFixed(4)}`
  );
  console.log(
    `Pivot check: minY=${finalBox.min.y.toFixed(5)}, centerX=${finalCenter.x.toFixed(5)}, centerZ=${finalCenter.z.toFixed(5)}`
  );
  console.log(`Total triangles: ${Math.round(triangleCount)}`);

  return wrapper;
}

async function main() {
  const scene = new THREE.Scene();
  scene.add(buildBlueFoldingChair());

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

  const outPath = path.resolve('assets/furniture/chair_blue_folding.glb');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, glbBuffer);
  console.log(`Saved GLB: ${outPath} (${(glbBuffer.byteLength / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
