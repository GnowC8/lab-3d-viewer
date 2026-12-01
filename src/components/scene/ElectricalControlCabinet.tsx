import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Edges } from '@react-three/drei';

function createCabinetMat(color: string, roughness = 0.55, metalness = 0.2, extra?: Partial<THREE.MeshStandardMaterialParameters>) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    ...extra,
  });
}

function useCabinetMaterials(shellColor: string) {
  return useMemo(() => {
    return {
      shell: createCabinetMat(shellColor || '#E4E5E0', 0.64, 0.16),
      backplate: createCabinetMat('#C8CDD3', 0.45, 0.45),
      duct: createCabinetMat('#8A929B', 0.6, 0.12),
      steel: createCabinetMat('#BFC5CC', 0.32, 0.78),
      dark: createCabinetMat('#1F242B', 0.58, 0.25),
      white: createCabinetMat('#F1F5F9', 0.42, 0.05),
      blue: createCabinetMat('#1D63B8', 0.4, 0.12),
      red: createCabinetMat('#DC2626', 0.45, 0.05),
      yellow: createCabinetMat('#EAB308', 0.45, 0.08),
      greenYellow: createCabinetMat('#84CC16', 0.48, 0.05),
      pcbGreen: createCabinetMat('#15803D', 0.42, 0.15),
      plcGray: createCabinetMat('#94A3B8', 0.48, 0.18),
      relayClear: createCabinetMat('#E0F2FE', 0.18, 0.1, {
        transparent: true,
        opacity: 0.52,
      }),
    };
  }, [shellColor]);
}

type CabinetMats = ReturnType<typeof useCabinetMaterials>;

/** 1) Cabinet Body: 4 feet, outer shell, top vents, floor knockouts & bottom cable bundle */
function CabinetBody({ w, h, d, mats }: { w: number; h: number; d: number; mats: CabinetMats }) {
  const footH = 0.025;
  const bodyH = h - footH;
  const wallT = 0.016;
  const innerW = w - wallT * 2;
  const innerD = d - wallT;

  return (
    <group>
      {/* 4 Adjustable Feet */}
      {[
        [-w * 0.42, -d * 0.36],
        [w * 0.42, -d * 0.36],
        [-w * 0.42, d * 0.36],
        [w * 0.42, d * 0.36],
      ].map(([fx, fz], idx) => (
        <mesh key={`foot-${idx}`} material={mats.dark} position={[fx, footH / 2, fz]} castShadow>
          <cylinderGeometry args={[0.016, 0.018, footH, 12]} />
        </mesh>
      ))}

      {/* Back Panel */}
      <mesh material={mats.shell} position={[0, footH + bodyH / 2, -d / 2 + wallT / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, bodyH, wallT]} />
        <Edges color="#94A3B8" threshold={18} />
      </mesh>

      {/* Left & Right Side Panels */}
      {[-w / 2 + wallT / 2, w / 2 - wallT / 2].map((sx, idx) => (
        <mesh key={`side-${idx}`} material={mats.shell} position={[sx, footH + bodyH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[wallT, bodyH, d]} />
          <Edges color="#94A3B8" threshold={18} />
        </mesh>
      ))}

      {/* Top Panel + Center Ventilation Hole Pattern */}
      <mesh material={mats.shell} position={[0, h - wallT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[innerW, wallT, d]} />
        <Edges color="#94A3B8" threshold={18} />
      </mesh>
      {[-0.036, -0.012, 0.012, 0.036].map((vx, i) =>
        [-0.024, 0, 0.024].map((vz, j) => (
          <mesh key={`tvent-${i}-${j}`} material={mats.dark} position={[vx, h + 0.001, vz]}>
            <boxGeometry args={[0.012, 0.002, 0.012]} />
          </mesh>
        ))
      )}

      {/* Bottom Floor Panel + Knockout Marks + Bottom Cable Bundle */}
      <mesh material={mats.shell} position={[0, footH + wallT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[innerW, wallT, d]} />
        <Edges color="#94A3B8" threshold={18} />
      </mesh>
      {[-0.18, -0.09, 0, 0.09, 0.18].map((kx, idx) => (
        <mesh key={`ko-${idx}`} material={mats.duct} position={[kx, footH + wallT + 0.001, 0.02]}>
          <cylinderGeometry args={[0.016, 0.016, 0.002, 16]} />
        </mesh>
      ))}
      {/* Larger Cable Bundle Entering from Bottom */}
      <mesh material={mats.dark} position={[0.04, footH + 0.045, -0.02]} castShadow>
        <cylinderGeometry args={[0.018, 0.02, 0.09, 12]} />
      </mesh>

      {/* Internal Mounting Backplate */}
      <mesh material={mats.backplate} position={[0, footH + bodyH / 2, -d / 2 + wallT + 0.006]} receiveShadow>
        <boxGeometry args={[innerW - 0.024, bodyH - 0.04, 0.008]} />
      </mesh>
      <mesh position={[0, 0, -innerD * 0.001]} visible={false}>
        <boxGeometry args={[0.01, 0.01, 0.01]} />
      </mesh>
    </group>
  );
}

/** 3) Door-mounted modules: horizontal rail, 4 black controllers, 2 round connectors, flexible conduit */
function DoorMountedModules({ w, bodyH, mats }: { w: number; bodyH: number; mats: CabinetMats }) {
  const railY = bodyH * 0.45;
  const modW = 0.065;
  const modH = 0.14;
  const modD = 0.032;

  return (
    <group position={[w / 2, 0, -0.018]}>
      {/* Horizontal Mounting Rail on Inner Door */}
      <mesh material={mats.steel} position={[0, railY, 0]} castShadow>
        <boxGeometry args={[w * 0.78, 0.028, 0.01]} />
      </mesh>

      {/* 4 Vertical Black Driver/Controller Modules */}
      {[-0.165, -0.055, 0.055, 0.165].map((mx, idx) => (
        <group key={`dmod-${idx}`} position={[mx, railY, -modD / 2 - 0.005]}>
          <mesh material={mats.dark} castShadow>
            <boxGeometry args={[modW, modH, modD]} />
            <Edges color="#475569" threshold={15} />
          </mesh>
          {/* Vent slots */}
          {[-0.035, -0.015, 0.005].map((vy, vIdx) => (
            <mesh key={vIdx} material={mats.duct} position={[0, vy, -modD / 2 - 0.001]}>
              <boxGeometry args={[modW * 0.65, 0.006, 0.002]} />
            </mesh>
          ))}
          {/* Multicolor wires exiting bottom */}
          {[
            [-0.018, mats.red],
            [-0.006, mats.blue],
            [0.006, mats.yellow],
            [0.018, mats.dark],
          ].map(([wx, wMat], wIdx) => (
            <mesh
              key={wIdx}
              material={wMat as THREE.Material}
              position={[wx as number, -modH / 2 - 0.025, 0]}
            >
              <cylinderGeometry args={[0.0025, 0.0025, 0.05, 6]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* 2 Round Panel Connectors near Upper Inner Door */}
      {[-0.1, 0.1].map((cx, idx) => (
        <group key={`dconn-${idx}`} position={[cx, bodyH * 0.76, -0.015]}>
          <mesh material={mats.dark} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.022, 16]} />
          </mesh>
          <mesh material={mats.steel} position={[0, 0, -0.012]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.006, 16]} />
          </mesh>
        </group>
      ))}

      {/* Flexible Black Cable Conduit from Door to Cabinet Body */}
      <mesh material={mats.dark} position={[-w * 0.34, bodyH * 0.36, -0.045]} rotation={[0.4, 0.5, 0.25]}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 10]} />
      </mesh>
    </group>
  );
}

/** 2) Front Door hinged on LEFT side (closed by default; click to swing ~100 deg outward) */
function CabinetDoor({ w, h, d, mats }: { w: number; h: number; d: number; mats: CabinetMats }) {
  const [isOpen, setIsOpen] = useState(false);
  const hingeRef = useRef<THREE.Group>(null);
  const footH = 0.025;
  const bodyH = h - footH;
  const doorT = 0.018;
  const openAngle = (-100 * Math.PI) / 180;

  useFrame((_, delta) => {
    if (!hingeRef.current) return;
    const target = isOpen ? openAngle : 0;
    hingeRef.current.rotation.y = THREE.MathUtils.lerp(
      hingeRef.current.rotation.y,
      target,
      Math.min(1, delta * 7)
    );
  });

  return (
    <group
      ref={hingeRef}
      position={[-w / 2 + 0.008, footH, d / 2 - 0.005]}
      onClick={(e) => {
        e.stopPropagation();
        setIsOpen((prev) => !prev);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Door Leaf */}
      <mesh material={mats.shell} position={[w / 2 - 0.008, bodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.016, bodyH - 0.012, doorT]} />
        <Edges color="#94A3B8" threshold={18} />
      </mesh>
      {/* Simple Metal Latch / Lock near Lower Door */}
      <mesh material={mats.steel} position={[w - 0.045, bodyH * 0.24, doorT / 2 + 0.006]}>
        <boxGeometry args={[0.024, 0.055, 0.012]} />
      </mesh>
      <mesh material={mats.dark} position={[w - 0.045, bodyH * 0.24, -doorT / 2 - 0.006]}>
        <boxGeometry args={[0.032, 0.02, 0.012]} />
      </mesh>

      <DoorMountedModules w={w} bodyH={bodyH} mats={mats} />
    </group>
  );
}

/** 4) Internal DIN Rails & Gray Slotted Wire Ducts across 3 levels */
function DinRailsAndDucts({ w, zBack, mats }: { w: number; zBack: number; mats: CabinetMats }) {
  const railW = w * 0.86;
  const levelYs = [0.62, 0.43, 0.23];
  const ductYs = [0.70, 0.52, 0.33, 0.13];

  return (
    <group>
      {levelYs.map((ry, idx) => (
        <mesh key={`din-${idx}`} material={mats.steel} position={[0, ry, zBack + 0.006]}>
          <boxGeometry args={[railW, 0.032, 0.008]} />
        </mesh>
      ))}
      {ductYs.map((dy, idx) => (
        <mesh key={`hduct-${idx}`} material={mats.duct} position={[0, dy, zBack + 0.02]} castShadow>
          <boxGeometry args={[railW, 0.028, 0.032]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
      ))}
      {/* Vertical Side Wire Ducts */}
      {[-railW / 2 + 0.014, railW / 2 - 0.014].map((vx, idx) => (
        <mesh key={`vduct-${idx}`} material={mats.duct} position={[vx, 0.415, zBack + 0.02]} castShadow>
          <boxGeometry args={[0.026, 0.58, 0.032]} />
        </mesh>
      ))}
      {/* Clean Organized Wires */}
      {[
        [-0.14, 0.48, mats.red],
        [-0.11, 0.48, mats.blue],
        [0.08, 0.38, mats.yellow],
        [0.14, 0.38, mats.greenYellow],
        [0.18, 0.28, mats.dark],
      ].map(([wx, wy, wMat], idx) => (
        <mesh
          key={`wire-${idx}`}
          material={wMat as THREE.Material}
          position={[wx as number, wy as number, zBack + 0.015]}
        >
          <cylinderGeometry args={[0.003, 0.003, 0.14, 6]} />
        </mesh>
      ))}
    </group>
  );
}

/** 5) Top & Middle Switching Power Supplies */
function PowerSupplies({ zBack, mats }: { zBack: number; mats: CabinetMats }) {
  return (
    <group>
      {/* Top Left: Large Metal Switching Power Supply with Perforated Mesh */}
      <group position={[-0.15, 0.62, zBack + 0.035]}>
        <mesh material={mats.steel} castShadow>
          <boxGeometry args={[0.17, 0.1, 0.055]} />
          <Edges color="#64748B" threshold={15} />
        </mesh>
        <mesh material={mats.dark} position={[0, 0.008, 0.028]}>
          <boxGeometry args={[0.14, 0.065, 0.002]} />
        </mesh>
      </group>

      {/* Top Right: 2 Terminal / Distribution Blocks with Red & Blue Wires */}
      {[0.08, 0.18].map((tx, idx) => (
        <group key={`tblock-${idx}`} position={[tx, 0.62, zBack + 0.024]}>
          <mesh material={mats.dark} castShadow>
            <boxGeometry args={[0.075, 0.048, 0.032]} />
          </mesh>
          <mesh material={mats.red} position={[-0.015, 0.032, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.035, 6]} />
          </mesh>
          <mesh material={mats.blue} position={[0.015, 0.032, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.035, 6]} />
          </mesh>
        </group>
      ))}

      {/* Middle Left: Smaller Switching Power Supply */}
      <mesh material={mats.steel} position={[-0.17, 0.43, zBack + 0.032]} castShadow>
        <boxGeometry args={[0.11, 0.085, 0.048]} />
        <Edges color="#64748B" threshold={15} />
      </mesh>

      {/* Middle Center: Black Terminal Strip */}
      <mesh material={mats.dark} position={[-0.02, 0.43, zBack + 0.022]} castShadow>
        <boxGeometry args={[0.11, 0.042, 0.028]} />
      </mesh>
    </group>
  );
}

/** 6) Middle Right: Row of 4 White Miniature Circuit Breakers (MCB) */
function BreakerGroup({ zBack, mats }: { zBack: number; mats: CabinetMats }) {
  return (
    <group position={[0.145, 0.43, zBack + 0.034]}>
      {[-0.045, -0.015, 0.015, 0.045].map((bx, idx) => (
        <group key={`mcb-${idx}`} position={[bx, 0, 0]}>
          <mesh material={mats.white} castShadow>
            <boxGeometry args={[0.026, 0.076, 0.048]} />
            <Edges color="#94A3B8" threshold={15} />
          </mesh>
          <mesh material={mats.blue} position={[0, 0.005, 0.026]}>
            <boxGeometry args={[0.016, 0.012, 0.008]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 7) Bottom Center: 3 Transparent Relays + Green PCB */
function RelayGroup({ zBack, mats }: { zBack: number; mats: CabinetMats }) {
  return (
    <group>
      {[-0.04, 0.0, 0.04].map((rx, idx) => (
        <group key={`relay-${idx}`} position={[rx, 0.23, zBack + 0.032]}>
          <mesh material={mats.dark} position={[0, 0, -0.012]}>
            <boxGeometry args={[0.028, 0.055, 0.02]} />
          </mesh>
          <mesh material={mats.relayClear} position={[0, 0, 0.012]}>
            <boxGeometry args={[0.026, 0.042, 0.028]} />
            <Edges color="#7DD3FC" threshold={15} />
          </mesh>
        </group>
      ))}

      {/* Center-Right: Small Green PCB / Interface Board */}
      <group position={[0.085, 0.23, zBack + 0.018]}>
        <mesh material={mats.pcbGreen} castShadow>
          <boxGeometry args={[0.055, 0.068, 0.006]} />
          <Edges color="#14532D" threshold={15} />
        </mesh>
        <mesh material={mats.dark} position={[0, 0.01, 0.006]}>
          <boxGeometry args={[0.022, 0.022, 0.008]} />
        </mesh>
      </group>
    </group>
  );
}

/** 8) Bottom Right: Compact Gray PLC */
function CompactPlc({ zBack, mats }: { zBack: number; mats: CabinetMats }) {
  return (
    <group position={[0.185, 0.23, zBack + 0.036]}>
      <mesh material={mats.plcGray} castShadow>
        <boxGeometry args={[0.095, 0.088, 0.056]} />
        <Edges color="#475569" threshold={15} />
      </mesh>
      <mesh material={mats.dark} position={[0, 0.012, 0.029]}>
        <boxGeometry args={[0.065, 0.028, 0.003]} />
      </mesh>
      <mesh material={mats.greenYellow} position={[-0.032, -0.022, 0.029]}>
        <boxGeometry args={[0.008, 0.008, 0.003]} />
      </mesh>
    </group>
  );
}

/** 9) Bottom Left: Large Motor Driver with Vertical Aluminum Heatsink & Front Fan */
function HeatsinkDriver({ zBack, mats }: { zBack: number; mats: CabinetMats }) {
  return (
    <group position={[-0.165, 0.23, zBack + 0.048]}>
      {/* Driver body */}
      <mesh material={mats.dark} position={[0, 0, 0.015]} castShadow>
        <boxGeometry args={[0.11, 0.125, 0.058]} />
        <Edges color="#475569" threshold={15} />
      </mesh>
      {/* Vertical Aluminum Heatsink Fins */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={`fin-${i}`} material={mats.steel} position={[-0.045 + i * 0.015, 0, -0.024]} castShadow>
          <boxGeometry args={[0.006, 0.12, 0.026]} />
        </mesh>
      ))}
      {/* Small Front Fan */}
      <mesh material={mats.duct} position={[0, 0.015, 0.046]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.006, 16]} />
      </mesh>
    </group>
  );
}

/** 10) Right Outer Side: 2 Blue Sockets, 3 Metallic Connectors, 1 Square Yellowish Switch */
function SideSocketsPanel({ w, mats }: { w: number; mats: CabinetMats }) {
  const xRight = w / 2 + 0.012;
  return (
    <group position={[xRight, 0, 0]}>
      {/* 2 Blue Industrial Panel Sockets */}
      {[0.24, 0.34].map((sy, idx) => (
        <group key={`bsock-${idx}`} position={[0, sy, 0.02]}>
          <mesh material={mats.blue} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.026, 0.026, 0.028, 16]} />
          </mesh>
          <mesh material={mats.white} position={[0.015, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.016, 0.016, 0.006, 16]} />
          </mesh>
        </group>
      ))}

      {/* 3 Small Round Metallic Buttons/Connectors */}
      {[0.43, 0.49, 0.55].map((my, idx) => (
        <mesh key={`mbtn-${idx}`} material={mats.steel} position={[-0.004, my, 0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.018, 14]} />
        </mesh>
      ))}

      {/* 1 Small Square Yellowish Button/Switch */}
      <mesh material={mats.yellow} position={[-0.004, 0.62, 0.02]} castShadow>
        <boxGeometry args={[0.018, 0.028, 0.028]} />
        <Edges color="#A16207" threshold={15} />
      </mesh>
    </group>
  );
}

export function ElectricalControlCabinetBody({
  w,
  h,
  d,
  shellColor,
}: {
  w: number;
  h: number;
  d: number;
  shellColor: string;
}) {
  const mats = useCabinetMaterials(shellColor);
  // Canonical dimensions: 0.60 x 0.75 x 0.25 m
  const baseW = 0.6;
  const baseH = 0.75;
  const baseD = 0.25;
  const zBack = -baseD / 2 + 0.028;

  return (
    <group scale={[w / baseW, h / baseH, d / baseD]}>
      <CabinetBody w={baseW} h={baseH} d={baseD} mats={mats} />
      <CabinetDoor w={baseW} h={baseH} d={baseD} mats={mats} />
      <DinRailsAndDucts w={baseW} zBack={zBack} mats={mats} />
      <PowerSupplies zBack={zBack} mats={mats} />
      <BreakerGroup zBack={zBack} mats={mats} />
      <RelayGroup zBack={zBack} mats={mats} />
      <CompactPlc zBack={zBack} mats={mats} />
      <HeatsinkDriver zBack={zBack} mats={mats} />
      <SideSocketsPanel w={baseW} mats={mats} />
    </group>
  );
}
