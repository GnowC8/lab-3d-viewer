import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import { getCachedDeskMaterial } from '../ParametricObject';

export function OilFreeAirCompressorBody({
  w,
  h,
  d,
  tankColor,
}: {
  w: number;
  h: number;
  d: number;
  tankColor: string;
}) {
  const tankRed = tankColor && tankColor !== '#64748b' ? tankColor : '#D9342A';
  const tankR = Math.min(d * 0.37, h * 0.195);
  const wheelR = Math.min(0.056, h * 0.095);
  const wheelW = 0.032;
  const tankY = wheelR + tankR * 0.78;
  const tankLen = Math.max(0.18, w * 0.56);
  const tankCenterX = -w * 0.07;

  const motorY = tankY + tankR + Math.min(0.105, h * 0.175);
  const motorZ = -d * 0.03;

  // U-shaped red pull handle curve at +X end
  const handleGeo = useMemo(() => {
    const startX = tankCenterX + tankLen * 0.36;
    const endX = w * 0.47;
    const halfZ = d * 0.30;
    const yBase = tankY + tankR * 0.25;
    const yTip = tankY + tankR * 0.52;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(startX, yBase, -halfZ * 0.85),
      new THREE.Vector3(startX + (endX - startX) * 0.45, yBase + 0.015, -halfZ),
      new THREE.Vector3(endX, yTip, -halfZ * 0.72),
      new THREE.Vector3(endX + 0.012, yTip + 0.005, 0),
      new THREE.Vector3(endX, yTip, halfZ * 0.72),
      new THREE.Vector3(startX + (endX - startX) * 0.45, yBase + 0.015, halfZ),
      new THREE.Vector3(startX, yBase, halfZ * 0.85),
    ]);
    return new THREE.TubeGeometry(curve, 36, 0.011, 10, false);
  }, [w, d, tankLen, tankCenterX, tankY, tankR]);

  // Braided stainless steel discharge hose from right cylinder head down to tank check-valve
  const hoseGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tankCenterX + 0.155, motorY - 0.02, motorZ + 0.085),
      new THREE.Vector3(tankCenterX + 0.165, motorY - 0.08, motorZ + 0.115),
      new THREE.Vector3(tankCenterX + 0.105, tankY + tankR + 0.025, motorZ + 0.11),
      new THREE.Vector3(tankCenterX + 0.045, tankY + tankR * 0.78, tankR * 0.78),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.0075, 10, false);
  }, [tankCenterX, motorY, motorZ, tankY, tankR]);

  // Black rubber air lines near pressure switch
  const switchLineGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tankCenterX + tankLen * 0.42, motorY - 0.09, d * 0.22),
      new THREE.Vector3(tankCenterX + tankLen * 0.48, tankY + 0.04, d * 0.26),
      new THREE.Vector3(tankCenterX + tankLen * 0.34, tankY - 0.02, d * 0.18),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.0055, 8, false);
  }, [tankCenterX, tankLen, motorY, tankY, d]);

  useEffect(() => {
    return () => {
      handleGeo.dispose();
      hoseGeo.dispose();
      switchLineGeo.dispose();
    };
  }, [handleGeo, hoseGeo, switchLineGeo]);

  const aluMatProps = { color: '#CFD5DC', roughness: 0.38, metalness: 0.62 };
  const darkHeadProps = { color: '#1F242A', roughness: 0.55, metalness: 0.25 };
  const rubberProps = { color: '#181A1E', roughness: 0.85, metalness: 0.05 };
  const chromeProps = { color: '#E2E8F0', roughness: 0.22, metalness: 0.88 };
  const brassProps = { color: '#C9A24B', roughness: 0.34, metalness: 0.78 };

  const filterTopY = Math.min(h - 0.032, motorY + 0.155);

  return (
    <group>
      {/* Horizontal Cylindrical Red Air Tank */}
      <group position={[tankCenterX, tankY, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[tankR, tankR, tankLen, 28]} />
          <meshStandardMaterial color={tankRed} roughness={0.36} metalness={0.28} />
        </mesh>
        <mesh position={[-tankLen / 2, 0, 0]} scale={[0.72, 1, 1]} castShadow receiveShadow>
          <sphereGeometry args={[tankR, 24, 18]} />
          <meshStandardMaterial color={tankRed} roughness={0.36} metalness={0.28} />
        </mesh>
        <mesh position={[tankLen / 2, 0, 0]} scale={[0.72, 1, 1]} castShadow receiveShadow>
          <sphereGeometry args={[tankR, 24, 18]} />
          <meshStandardMaterial color={tankRed} roughness={0.36} metalness={0.28} />
        </mesh>
        {/* Tank seam rings */}
        {[-tankLen * 0.48, tankLen * 0.48].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[tankR * 0.995, 0.004, 8, 28]} />
            <meshStandardMaterial color={tankRed} roughness={0.4} metalness={0.3} />
          </mesh>
        ))}
      </group>

      {/* Rear Wheels (-X end) */}
      {[-1, 1].map((side) => {
        const wz = side * Math.min(d * 0.5 - wheelW * 0.6, tankR + wheelW * 0.72);
        const wx = tankCenterX - tankLen * 0.38;
        return (
          <group key={`wheel-${side}`} position={[wx, wheelR, wz]}>
            {/* Bracket */}
            <mesh position={[0, tankY - wheelR - tankR * 0.45, -side * 0.025]} castShadow>
              <boxGeometry args={[0.035, 0.06, 0.045]} />
              <meshStandardMaterial color={tankRed} roughness={0.42} metalness={0.3} />
            </mesh>
            {/* Rubber Tire */}
            <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[wheelR, wheelR, wheelW, 24]} />
              <meshStandardMaterial {...rubberProps} />
            </mesh>
            {/* Wheel Rim */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[wheelR * 0.56, wheelR * 0.56, wheelW + 0.003, 18]} />
              <meshStandardMaterial color="#2D333B" roughness={0.5} metalness={0.35} />
            </mesh>
            {/* Hub Bolt */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.011, 0.011, wheelW + 0.008, 12]} />
              <meshStandardMaterial {...chromeProps} />
            </mesh>
          </group>
        );
      })}

      {/* Front Rubber Support Feet (+X end) */}
      {[-1, 1].map((side) => (
        <group key={`foot-${side}`} position={[tankCenterX + tankLen * 0.35, 0, side * tankR * 0.58]}>
          <mesh position={[0, (tankY - tankR * 0.72) * 0.5, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.024, Math.max(0.02, tankY - tankR * 0.72), 14]} />
            <meshStandardMaterial {...rubberProps} />
          </mesh>
          <mesh position={[0, 0.009, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.026, 0.028, 0.018, 16]} />
            <meshStandardMaterial {...rubberProps} />
          </mesh>
        </group>
      ))}

      {/* U-Shaped Red Pull Handle */}
      <mesh geometry={handleGeo} castShadow receiveShadow>
        <meshStandardMaterial color={tankRed} roughness={0.35} metalness={0.32} />
      </mesh>

      {/* Compressor Mounting Brackets + Rubber Vibration Pads */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <group
            key={`pad-${sx}-${sz}`}
            position={[tankCenterX + sx * 0.11, tankY + tankR * 0.94, motorZ + sz * 0.055]}
          >
            <mesh position={[0, -0.01, 0]} castShadow>
              <boxGeometry args={[0.036, 0.024, 0.028]} />
              <meshStandardMaterial color={tankRed} roughness={0.4} metalness={0.3} />
            </mesh>
            <mesh position={[0, 0.012, 0]} castShadow>
              <cylinderGeometry args={[0.014, 0.015, 0.022, 12]} />
              <meshStandardMaterial {...rubberProps} />
            </mesh>
          </group>
        ))
      )}

      {/* Twin-Cylinder Oil-Free Motor & Pump Head */}
      <group position={[tankCenterX, motorY, motorZ]}>
        {/* Central Aluminum Motor Body */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.072, 0.072, 0.15, 24]} />
          <meshStandardMaterial {...aluMatProps} />
        </mesh>
        {/* Motor Radial Cooling Ribs */}
        {Array.from({ length: 10 }, (_, i) => {
          const ang = (i / 10) * Math.PI * 2;
          return (
            <mesh
              key={`mrib-${i}`}
              position={[0, Math.cos(ang) * 0.072, Math.sin(ang) * 0.072]}
              rotation={[ang, 0, 0]}
            >
              <boxGeometry args={[0.135, 0.008, 0.004]} />
              <meshStandardMaterial color="#BDC4CC" roughness={0.42} metalness={0.58} />
            </mesh>
          );
        })}

        {/* Left & Right Cylinder Castings + Black Finned Heads */}
        {[-1, 1].map((side) => {
          const cx = side * 0.118;
          return (
            <group key={`cyl-${side}`} position={[cx, 0.012, 0.012]}>
              {/* Aluminum Crankcase / Cylinder Block */}
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.095, 0.132, 0.135]} />
                <meshStandardMaterial color="#D5DBE2" roughness={0.42} metalness={0.52} />
              </mesh>
              {/* Side bolt/port detail */}
              <mesh position={[side * 0.049, 0.02, 0.025]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.008, 0.008, 0.008, 10]} />
                <meshStandardMaterial color="#27272A" roughness={0.6} />
              </mesh>

              {/* Black Finned Cylinder Head (sloped/angled slightly forward like photo) */}
              <group position={[0, 0.032, 0.078]} rotation={[-0.22, 0, 0]}>
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.092, 0.115, 0.042]} />
                  <meshStandardMaterial {...darkHeadProps} />
                </mesh>
                {/* 7 Parallel Cooling Fins */}
                {Array.from({ length: 7 }, (_, fi) => {
                  const fx = -0.036 + fi * 0.012;
                  return (
                    <mesh key={`fin-${fi}`} position={[fx, 0, 0.026]} castShadow>
                      <boxGeometry args={[0.0045, 0.118, 0.034]} />
                      <meshStandardMaterial color="#181B20" roughness={0.5} metalness={0.3} />
                    </mesh>
                  );
                })}
                {/* Corner Stainless Bolts */}
                {[-0.034, 0.034].map((bx) =>
                  [-0.044, 0.044].map((by) => (
                    <mesh
                      key={`bolt-${bx}-${by}`}
                      position={[bx, by, 0.043]}
                      rotation={[Math.PI / 2, 0, 0]}
                    >
                      <cylinderGeometry args={[0.004, 0.004, 0.006, 8]} />
                      <meshStandardMaterial {...chromeProps} />
                    </mesh>
                  ))
                )}
              </group>
            </group>
          );
        })}

        {/* Twin Chrome Connecting Rods/Tubes between both black heads */}
        {[-0.016, 0.022].map((ty, idx) => (
          <mesh
            key={`tie-${idx}`}
            position={[0, 0.044 + ty, 0.098]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.0085, 0.0085, 0.165, 14]} />
            <meshStandardMaterial {...chromeProps} />
          </mesh>
        ))}

        {/* Cylindrical Black Air Intake Filter on Left Head (reaches H = 600mm) */}
        <group position={[-0.145, Math.max(0.095, filterTopY - motorY - 0.01), 0.065]}>
          <mesh position={[0, -0.035, 0]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 0.055, 12]} />
            <meshStandardMaterial {...rubberProps} />
          </mesh>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[0.036, 0.034, 0.062, 22]} />
            <meshStandardMaterial {...darkHeadProps} />
          </mesh>
          <mesh position={[0, 0.032, 0]}>
            <cylinderGeometry args={[0.031, 0.036, 0.01, 22]} />
            <meshStandardMaterial color="#14171A" roughness={0.65} />
          </mesh>
        </group>

        {/* Brass Check-Valve Elbow on Tank */}
        <mesh position={[0.055, -0.052, 0.075]} rotation={[0.4, 0, 0]} castShadow>
          <cylinderGeometry args={[0.013, 0.015, 0.042, 12]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
      </group>

      {/* Braided Stainless Discharge Hose */}
      <mesh geometry={hoseGeo} castShadow>
        <meshStandardMaterial color="#CBD5E1" roughness={0.28} metalness={0.82} />
      </mesh>

      {/* Pressure Switch Box, Red Knob, Gauge & Quick Coupler (+X front side) */}
      <group position={[tankCenterX + tankLen * 0.43, tankY + tankR * 0.42, d * 0.25]}>
        {/* Black Switch Housing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.078, 0.088, 0.068]} />
          <meshStandardMaterial color="#181B20" roughness={0.55} metalness={0.18} />
        </mesh>
        {/* Red On/Off Push-Pull Knob */}
        <mesh position={[0, 0.008, 0.04]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.013, 0.013, 0.016, 16]} />
          <meshStandardMaterial color="#EF4444" roughness={0.35} />
        </mesh>
        {/* Brass Manifold Block */}
        <mesh position={[0.025, -0.058, 0.005]} castShadow>
          <boxGeometry args={[0.038, 0.036, 0.034]} />
          <meshStandardMaterial {...brassProps} />
        </mesh>
        {/* Pressure Gauge */}
        <group position={[0.048, -0.032, 0.024]} rotation={[0, 0.35, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.016, 20]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.009]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.002, 20]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} />
          </mesh>
        </group>
        {/* Quick Coupler + Red Valve Lever */}
        <mesh position={[0.03, -0.088, 0.018]} rotation={[0, 0, 0.25]} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.038, 12]} />
          <meshStandardMaterial {...chromeProps} />
        </mesh>
        <mesh position={[0.045, -0.075, 0.026]} rotation={[0, 0, -0.3]}>
          <boxGeometry args={[0.032, 0.006, 0.008]} />
          <meshStandardMaterial color="#DC2626" roughness={0.35} />
        </mesh>
      </group>

      {/* Black Air Hose */}
      <mesh geometry={switchLineGeo} castShadow>
        <meshStandardMaterial {...rubberProps} />
      </mesh>
    </group>
  );
}

export function AirCompressorBody({
  w,
  h,
  d,
  tankColor,
}: {
  w: number;
  h: number;
  d: number;
  tankColor: string;
}) {
  const tankMat = useMemo(
    () => getCachedDeskMaterial(tankColor || '#C86452', false, 0.42, 0.25),
    [tankColor]
  );
  const darkMetalMat = useMemo(
    () => getCachedDeskMaterial('#24292E', false, 0.55, 0.45),
    []
  );
  const pumpMat = useMemo(
    () => getCachedDeskMaterial('#8E969E', false, 0.42, 0.68),
    []
  );
  const motorMat = useMemo(
    () => getCachedDeskMaterial('#64748B', false, 0.45, 0.55),
    []
  );
  const hoseMat = useMemo(
    () => getCachedDeskMaterial('#EAB308', false, 0.48, 0.05),
    []
  );
  const redCapMat = useMemo(
    () => getCachedDeskMaterial('#DC2626', false, 0.4, 0.1),
    []
  );

  // Horizontal tank & wheel dimensions scaled within [w, h, d]
  const wheelR = Math.min(0.085, h * 0.12);
  const tankR = Math.min(d * 0.38, h * 0.23);
  const tankLen = Math.max(0.3, w * 0.68);
  const tankCenterX = w * 0.06;
  const tankCenterY = wheelR + tankR * 0.92;
  const tankTopY = tankCenterY + tankR;

  const pumpH = Math.max(0.14, h - tankTopY - 0.04);
  const plateY = tankTopY + 0.014;

  // Curved rear push-handle on -X side
  const handleGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tankCenterX - tankLen * 0.42, tankCenterY + tankR * 0.4, 0),
      new THREE.Vector3(-w * 0.38, tankCenterY + tankR * 0.85, 0),
      new THREE.Vector3(-w * 0.46, tankTopY + pumpH * 0.45, 0),
      new THREE.Vector3(-w * 0.48, tankTopY + pumpH * 0.55, 0),
    ]);
    return new THREE.TubeGeometry(curve, 18, 0.014, 10, false);
  }, [w, tankCenterX, tankLen, tankCenterY, tankR, tankTopY, pumpH]);

  return (
    <group>
      {/* Two Rear Rubber Wheels (-X side, resting at Y = 0) */}
      {[-d * 0.36, d * 0.36].map((wz, idx) => (
        <group key={`wheel-${idx}`} position={[tankCenterX - tankLen * 0.34, wheelR, wz]}>
          <mesh material={darkMetalMat} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[wheelR, wheelR, 0.036, 18]} />
          </mesh>
          <mesh material={tankMat} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[wheelR * 0.45, wheelR * 0.45, 0.04, 12]} />
          </mesh>
        </group>
      ))}

      {/* Front Support Foot (+X side, resting at Y = 0) */}
      <mesh
        material={darkMetalMat}
        position={[tankCenterX + tankLen * 0.34, wheelR * 0.65, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.06, wheelR * 1.3, d * 0.42]} />
      </mesh>

      {/* Horizontal Cylindrical Air Tank (#C86452) with Domed End Caps */}
      <mesh
        material={tankMat}
        position={[tankCenterX, tankCenterY, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[tankR, tankR, tankLen, 24]} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`cap-${side}`}
          material={tankMat}
          position={[tankCenterX + side * (tankLen / 2), tankCenterY, 0]}
          scale={[0.55, 1, 1]}
          castShadow
        >
          <sphereGeometry args={[tankR, 20, 14]} />
        </mesh>
      ))}

      {/* Curved Push-Handle & Black Grip (-X) */}
      <mesh geometry={handleGeo} material={tankMat} castShadow />
      <mesh
        material={darkMetalMat}
        position={[-w * 0.48, tankTopY + pumpH * 0.55, 0]}
        rotation={[Math.PI / 2, 0, 0]}
      >
        <cylinderGeometry args={[0.02, 0.02, d * 0.45, 12]} />
      </mesh>

      {/* Coiled Yellow Air Hose hanging on -X side */}
      {[-0.025, 0, 0.025].map((off, idx) => (
        <mesh
          key={`hose-${idx}`}
          material={hoseMat}
          position={[tankCenterX - tankLen * 0.44 + off * 0.7, tankCenterY + 0.05, -d * 0.24]}
          rotation={[0, Math.PI / 6, 0]}
          castShadow
        >
          <torusGeometry args={[0.13, 0.011, 8, 22]} />
        </mesh>
      ))}

      {/* Top Mounting Plate */}
      <mesh material={darkMetalMat} position={[tankCenterX - tankLen * 0.08, plateY, 0]} castShadow>
        <boxGeometry args={[tankLen * 0.62, 0.022, tankR * 1.4]} />
      </mesh>

      {/* Ribbed Grey Compressor Pump Head (left on mounting plate) */}
      <group position={[tankCenterX - tankLen * 0.22, plateY + pumpH * 0.45, 0]}>
        <mesh material={pumpMat} castShadow receiveShadow>
          <boxGeometry args={[tankLen * 0.22, pumpH * 0.78, tankR * 1.05]} />
          <Edges color="#475569" threshold={15} />
        </mesh>
        {/* Cooling fins / cylinder head cap */}
        <mesh material={pumpMat} position={[0, pumpH * 0.44, 0]} castShadow>
          <boxGeometry args={[tankLen * 0.24, pumpH * 0.18, tankR * 1.12]} />
          <Edges color="#475569" threshold={15} />
        </mesh>
        {/* Air intake filter */}
        <mesh material={darkMetalMat} position={[-tankLen * 0.05, pumpH * 0.52, -tankR * 0.62]}>
          <cylinderGeometry args={[0.042, 0.042, 0.07, 14]} />
        </mesh>
      </group>

      {/* Electric Drive Motor (right on mounting plate) */}
      <mesh
        material={motorMat}
        position={[tankCenterX + tankLen * 0.08, plateY + pumpH * 0.36, 0]}
        rotation={[0, 0, Math.PI / 2]}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[pumpH * 0.28, pumpH * 0.28, tankLen * 0.28, 18]} />
      </mesh>

      {/* Dark Belt-Guard Cage on Front Side (+Z) */}
      <mesh
        material={darkMetalMat}
        position={[tankCenterX - tankLen * 0.08, plateY + pumpH * 0.4, tankR * 0.85]}
        castShadow
      >
        <boxGeometry args={[tankLen * 0.56, pumpH * 0.78, 0.055]} />
        <Edges color="#111315" threshold={15} />
      </mesh>

      {/* Pressure Regulator & Red Cap (+X end of tank) */}
      <group position={[tankCenterX + tankLen * 0.34, tankTopY, 0]}>
        <mesh material={motorMat} position={[0, 0.065, 0]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.13, 12]} />
        </mesh>
        <mesh material={redCapMat} position={[0, 0.135, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.025, 12]} />
        </mesh>
        {/* Pressure Gauge */}
        <mesh
          material={pumpMat}
          position={[0.038, 0.095, 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <cylinderGeometry args={[0.024, 0.024, 0.018, 14]} />
        </mesh>
      </group>
    </group>
  );
}

