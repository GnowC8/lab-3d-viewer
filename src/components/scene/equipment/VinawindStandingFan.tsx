import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getCachedDeskMaterial } from '../ParametricObject';

let cachedVinawindLogoTex: THREE.CanvasTexture | null = null;

function getVinawindLogoTexture(): THREE.CanvasTexture | null {
  if (!cachedVinawindLogoTex && typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#181B1F';
      ctx.fillRect(0, 0, 256, 256);

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(128, 128, 114, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VINAWIND', 128, 128);
    }
    cachedVinawindLogoTex = new THREE.CanvasTexture(canvas);
    cachedVinawindLogoTex.colorSpace = THREE.SRGBColorSpace;
  }
  return cachedVinawindLogoTex;
}

export function VinawindStandingFanBody({
  w,
  h,
  d,
  bladeColor,
  bodyColor,
  liveMode = false,
}: {
  w: number;
  h: number;
  d: number;
  bladeColor?: string;
  bodyColor?: string;
  liveMode?: boolean;
}) {
  const oscHeadRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.Group>(null);
  const wiresInstRef = useRef<THREE.InstancedMesh>(null);

  const blackPlasticMat = useMemo(
    () => getCachedDeskMaterial(bodyColor || '#181B1F', false, 0.36, 0.08),
    [bodyColor]
  );
  const guardSteelMat = useMemo(
    () => getCachedDeskMaterial('#14171A', false, 0.42, 0.55),
    []
  );
  const inoxMat = useMemo(
    () => getCachedDeskMaterial('#D1D5DB', false, 0.18, 0.88),
    []
  );
  const bladeMat = useMemo(
    () => getCachedDeskMaterial(bladeColor || '#E84A27', false, 0.32, 0.05),
    [bladeColor]
  );
  const buttonMat = useMemo(
    () => getCachedDeskMaterial('#CBD5E1', false, 0.35, 0.15),
    []
  );
  const logoMat = useMemo(() => {
    const tex = getVinawindLogoTexture();
    return new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      map: tex,
      roughness: 0.35,
      metalness: 0.1,
    });
  }, []);

  // Dimensions scaled cleanly to fit [w, h, d] = [0.45, 1.30, 0.40] m
  const guardR = Math.min(w, h * 0.38) * 0.48; // ~0.216 m radius (432 mm diameter)
  const guardDomeDepth = Math.min(d * 0.22, 0.068);
  const baseR = Math.min(w, d) * 0.47; // ~0.188 m radius
  const baseH = 0.048;

  const headCenterY = Math.max(guardR + 0.35, h - guardR - 0.02);
  const lowerColH = (headCenterY - baseH) * 0.54;
  const upperInoxH = headCenterY - baseH - lowerColH - 0.06;

  // Curved aerodynamic fan blade geometry (ExtrudeGeometry with rounded paddle profile)
  const bladeGeo = useMemo(() => {
    const rOuter = guardR * 0.84;
    const rInner = guardR * 0.17;
    const shape = new THREE.Shape();
    shape.moveTo(-0.018, rInner);
    shape.quadraticCurveTo(-0.065, rOuter * 0.45, -0.055, rOuter * 0.85);
    shape.quadraticCurveTo(0, rOuter * 1.04, 0.058, rOuter * 0.84);
    shape.quadraticCurveTo(0.068, rOuter * 0.42, 0.02, rInner);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.004,
      bevelEnabled: true,
      bevelThickness: 0.0015,
      bevelSize: 0.0015,
      bevelSegments: 2,
      curveSegments: 12,
    });
    geo.computeVertexNormals();
    return geo;
  }, [guardR]);

  // Curved outer rim profile for base (LatheGeometry)
  const baseRimGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(baseR * 0.78, 0),
      new THREE.Vector2(baseR, 0),
      new THREE.Vector2(baseR * 0.99, baseH * 0.55),
      new THREE.Vector2(baseR * 0.86, baseH),
      new THREE.Vector2(baseR * 0.76, baseH * 0.88),
      new THREE.Vector2(baseR * 0.76, 0),
    ];
    const geo = new THREE.LatheGeometry(pts, 32);
    geo.computeVertexNormals();
    return geo;
  }, [baseR, baseH]);

  // InstancedMesh: 108 front + 108 rear curved radial steel wires = 216 wires in 1 draw call
  // Each wire curves inward from the center dome (Z = ±guardDomeDepth) to the outer rim (Z = 0).
  const wireCountPerSide = 108;
  const totalWires = wireCountPerSide * 2;
  const wireLen = Math.hypot(guardR, guardDomeDepth);
  const singleWireGeo = useMemo(
    () => new THREE.CylinderGeometry(0.0014, 0.0014, wireLen, 5),
    [wireLen]
  );

  useEffect(() => {
    const inst = wiresInstRef.current;
    if (!inst) return;
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    let idx = 0;

    for (const side of [-1, 1]) {
      const zCenter = side * guardDomeDepth;
      for (let i = 0; i < wireCountPerSide; i++) {
        const angle = (i / wireCountPerSide) * Math.PI * 2;
        const start = new THREE.Vector3(0, 0, zCenter);
        const end = new THREE.Vector3(Math.cos(angle) * guardR, Math.sin(angle) * guardR, 0);
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const dir = end.clone().sub(start).normalize();

        dummy.position.copy(mid);
        dummy.quaternion.setFromUnitVectors(up, dir);
        dummy.updateMatrix();
        inst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    inst.instanceMatrix.needsUpdate = true;
  }, [guardR, guardDomeDepth]);

  // Live Demo animation: continuous blade spin + ±45° head oscillation
  useFrame((state, delta) => {
    if (!liveMode) {
      if (oscHeadRef.current && oscHeadRef.current.rotation.y !== 0) {
        oscHeadRef.current.rotation.y = 0;
      }
      return;
    }
    if (bladesRef.current) {
      bladesRef.current.rotation.z -= delta * 26;
    }
    if (oscHeadRef.current) {
      oscHeadRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.85) * (Math.PI / 4);
    }
  });

  const concentricRings = [0.34, 0.56, 0.78, 0.98];

  return (
    <group>
      {/* 1. FanBase — Low wide circular rim with open radial ribs */}
      <group name="FanBase">
        <mesh geometry={baseRimGeo} material={blackPlasticMat} castShadow receiveShadow />
        {/* Center Hub */}
        <mesh material={blackPlasticMat} position={[0, baseH * 0.65, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.042, 0.052, baseH * 1.25, 20]} />
        </mesh>
        {/* 6 Radial Ribs connecting center hub to outer rim (with open spaces between ribs) */}
        {Array.from({ length: 6 }, (_, i) => {
          const angle = (i / 6) * Math.PI * 2;
          const ribLen = baseR * 0.74;
          return (
            <mesh
              key={`rib-${i}`}
              material={blackPlasticMat}
              position={[Math.cos(angle) * (ribLen / 2 + 0.02), baseH * 0.35, Math.sin(angle) * (ribLen / 2 + 0.02)]}
              rotation={[0, -angle, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[ribLen, baseH * 0.55, 0.018]} />
            </mesh>
          );
        })}
      </group>

      {/* 2. SupportingColumn + ControlPanel */}
      <group name="SupportingColumn">
        {/* Lower Black Column */}
        <mesh material={blackPlasticMat} position={[0, baseH + lowerColH / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.022, 0.028, lowerColH, 16]} />
        </mesh>
        {/* Black Height-Adjustment Lock Collar */}
        <mesh material={blackPlasticMat} position={[0, baseH + lowerColH, 0]} castShadow>
          <cylinderGeometry args={[0.029, 0.029, 0.036, 18]} />
        </mesh>
        {/* Bright Stainless-Steel Telescoping Tube */}
        <mesh material={inoxMat} position={[0, baseH + lowerColH + upperInoxH / 2, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, upperInoxH + 0.04, 16]} />
        </mesh>

        {/* ControlPanel right below fan head */}
        <group name="ControlPanel" position={[0, headCenterY - 0.145, 0.018]}>
          <mesh material={blackPlasticMat} castShadow>
            <boxGeometry args={[0.052, 0.145, 0.044]} />
          </mesh>
          {[0.036, 0.012, -0.012, -0.036].map((by, idx) => (
            <mesh key={`btn-${idx}`} material={buttonMat} position={[0, by, 0.022]}>
              <boxGeometry args={[0.024, 0.014, 0.01]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 3. OscillationHead (±45° yaw in Live Mode) */}
      <group name="OscillationHead" ref={oscHeadRef} position={[0, headCenterY, 0]}>
        {/* Tilt-Adjustment Neck Joint */}
        <mesh material={blackPlasticMat} position={[0, -0.055, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.045, 14]} />
        </mesh>

        {/* MotorHousing */}
        <group name="MotorHousing" position={[0, 0, -0.085]}>
          <mesh material={blackPlasticMat} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.052, 0.058, 0.135, 22]} />
          </mesh>
          {/* Rounded Rear Dome */}
          <mesh material={blackPlasticMat} position={[0, 0, -0.068]} scale={[1, 1, 0.7]} castShadow>
            <sphereGeometry args={[0.052, 18, 12]} />
          </mesh>
          {/* Top Oscillation Clutch Knob */}
          <mesh material={blackPlasticMat} position={[0, 0.062, -0.02]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.026, 12]} />
          </mesh>
          {/* Rear Ventilation Slots */}
          {[-0.022, 0, 0.022].map((vx, idx) => (
            <mesh key={`vent-${idx}`} material={guardSteelMat} position={[vx, 0.01, -0.102]}>
              <boxGeometry args={[0.008, 0.045, 0.008]} />
            </mesh>
          ))}
        </group>

        {/* FanBlades (3 red-orange aerodynamic blades rotating around Z) */}
        <group name="FanBlades" ref={bladesRef} position={[0, 0, 0.025]}>
          <mesh material={blackPlasticMat} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.036, 0.042, 18]} />
          </mesh>
          {[0, 1, 2].map((idx) => (
            <group key={`blade-${idx}`} rotation={[0, 0, (idx * Math.PI * 2) / 3]}>
              <mesh
                geometry={bladeGeo}
                material={bladeMat}
                rotation={[0, 0.36, 0]} // aerodynamic pitch twist
                castShadow
              />
            </group>
          ))}
        </group>

        {/* FanGuard — Curved front & rear cages (InstancedMesh + concentric rings + Vinawind badge) */}
        <group name="FanGuard" position={[0, 0, 0.025]}>
          {/* 216 Instanced Radial Steel Wires (1 draw call) */}
          <instancedMesh
            ref={wiresInstRef}
            args={[singleWireGeo, guardSteelMat, totalWires]}
            castShadow
          />

          {/* Outer Rim & Concentric Guard Rings (Front & Rear Curved Profiles) */}
          <mesh material={guardSteelMat} position={[0, 0, 0]} castShadow>
            <torusGeometry args={[guardR, 0.0045, 8, 40]} />
          </mesh>
          {[-1, 1].map((side) =>
            concentricRings.map((ratio, rIdx) => (
              <mesh
                key={`ring-${side}-${rIdx}`}
                material={guardSteelMat}
                position={[0, 0, side * guardDomeDepth * (1 - ratio * 0.45)]}
              >
                <torusGeometry args={[guardR * ratio, 0.0022, 6, 32]} />
              </mesh>
            ))
          )}

          {/* Front Center Disc with Horizontal Yellow Vinawind Logo */}
          <mesh
            material={blackPlasticMat}
            position={[0, 0, guardDomeDepth + 0.002]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <cylinderGeometry args={[0.044, 0.044, 0.008, 24]} />
          </mesh>
          <mesh material={logoMat} position={[0, 0, guardDomeDepth + 0.007]}>
            <circleGeometry args={[0.042, 24]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

