import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { LabLabel as Text } from './LabLabel';

interface SceneProps {
  params: Record<string, number>;
}

// 5. KINETIC PARTICLE STATES, BOYLE'S PISTON & SIMPLE DISTILLATION 3D SCENE
export const KineticStatesScene: React.FC<SceneProps> = ({ params }) => {
  const temp = params.thermalTemp ?? 25;
  const vol = params.pistonVolume ?? 70;
  const power = params.heaterPower ?? 150;
  const insul = params.insulation ?? 60;

  const particlesRef = useRef<THREE.Group>(null);
  const distillateRef = useRef<THREE.Group>(null);

  const pistonY = -0.3 + (vol / 100) * 2.1;

  const latticeCoords = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = 0; y < 3; y++) {
        for (let z = -1; z <= 1; z++) {
          arr.push([x * 0.36, -1.15 + y * 0.36, z * 0.36]);
        }
      }
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (particlesRef.current) {
      particlesRef.current.children.forEach((child, idx) => {
        const [lx, ly, lz] = latticeCoords[idx % latticeCoords.length];
        if (temp < 0) {
          // Solid: vibrate tightly around fixed crystal lattice sites
          const vib = 0.035;
          child.position.set(
            lx + Math.sin(t * 18 + idx) * vib,
            ly + Math.cos(t * 16 + idx * 2) * vib,
            lz + Math.sin(t * 15 - idx) * vib
          );
        } else if (temp < 98) {
          // Liquid: mobile close-packed cluster in lower half
          const sp = 0.8 + (temp / 100) * 1.8;
          child.position.set(
            Math.sin(t * sp + idx * 1.7) * 0.72,
            -1.2 + ((idx % 9) / 9) * 0.85 + Math.cos(t * sp * 1.3 + idx) * 0.1,
            Math.cos(t * sp * 0.9 + idx * 2.1) * 0.72
          );
        } else {
          // Gas: fast elastic trajectories filling entire volume up to pistonY!
          const sp = 2.8 + ((temp - 95) / 45) * 2.2;
          const maxH = Math.max(0.4, pistonY + 1.15);
          const py = -1.2 + Math.abs(Math.sin(t * sp + idx * 0.93)) * maxH;
          child.position.set(
            Math.sin(t * sp * 1.1 + idx * 2.4) * 0.85,
            py,
            Math.cos(t * sp * 0.95 + idx * 1.6) * 0.85
          );
        }
      });
    }

    if (distillateRef.current) {
      const boiling = temp >= 98;
      distillateRef.current.children.forEach((drop, idx) => {
        drop.visible = boiling;
        if (boiling) {
          const p = (t * 0.85 + idx * 0.33) % 1;
          drop.position.set(0.95 + p * 1.55, 0.85 - p * 1.45, 0);
        }
      });
    }
  });

  return (
    <group>
      {/* Main Glass Compression / Boiling Cylinder */}
      <group position={[-0.7, 0, 0]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[1.08, 1.08, 3.2, 28, 1, true]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>

        {/* Thermal Insulation Jacket */}
        {insul > 30 && (
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[1.14, 1.14, 1.8, 28, 1, true]} />
            <meshStandardMaterial color="#f59e0b" transparent opacity={(insul / 100) * 0.4} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Movable Top Gas Piston */}
        <mesh position={[0, pistonY, 0]}>
          <cylinderGeometry args={[1.05, 1.05, 0.22, 28]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.25} />
        </mesh>

        {/* Bottom Electric Heater Coil */}
        <mesh position={[0, -1.42, 0]}>
          <cylinderGeometry args={[1.1, 1.1, 0.2, 28]} />
          <meshStandardMaterial
            color="#334155"
            emissive="#ef4444"
            emissiveIntensity={(power / 500) * 1.8}
          />
        </mesh>

        {/* 27 Kinetic 3D Particles */}
        <group ref={particlesRef}>
          {latticeCoords.map((_, idx) => (
            <mesh key={idx}>
              <sphereGeometry args={[0.11, 12, 12]} />
              <meshStandardMaterial
                color={temp >= 98 ? '#38bdf8' : temp < 0 ? '#bae6fd' : '#0284c7'}
                emissive={temp >= 98 ? '#0ea5e9' : '#000000'}
                emissiveIntensity={0.5}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* Right Side-Arm Liebig Condenser & Pure Distillate Receiver */}
      <group position={[0.2, 0, 0]}>
        <mesh position={[1.45, 0.22, 0]} rotation={[0, 0, -0.72]}>
          <cylinderGeometry args={[0.16, 0.16, 2.2, 16]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.42} />
        </mesh>
        <mesh position={[2.35, -0.95, 0]}>
          <cylinderGeometry args={[0.52, 0.62, 1.1, 20]} />
          <meshStandardMaterial color="#06b6d4" transparent opacity={0.65} />
        </mesh>
        <group ref={distillateRef}>
          {[0, 1, 2].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.08, 10, 10]} />
              <meshBasicMaterial color="#e0f2fe" />
            </mesh>
          ))}
        </group>
        <Text position={[1.9, -1.8, 0]} fontSize={0.2} color="#67e8f9">
          Condenser Distillate
        </Text>
      </group>
    </group>
  );
};

// 6. ATOMIC SHELLS, IONIC LATTICE, MOLES & HYDROCARBON CRACKING 3D SCENE
export const AtomicBondingScene: React.FC<SceneProps> = ({ params }) => {
  const mode = Math.round(params.bondMode ?? 0);
  const z = Math.round(params.atomicNumber ?? 6);
  const nOffset = Math.round(params.neutronOffset ?? 0);
  const crackTemp = params.crackingTemp ?? 180;

  const shellsRef = useRef<THREE.Group>(null);
  const chainRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (shellsRef.current) {
      shellsRef.current.children.forEach((ring, i) => {
        ring.rotation.z = t * (1.2 - i * 0.22) * (i % 2 === 0 ? 1 : -1);
      });
    }
    if (chainRef.current) {
      chainRef.current.rotation.y = Math.sin(t * 0.5) * 0.35;
    }
  });

  if (mode === 1) {
    // 3D Giant Ionic Na+Cl- Crystal Lattice
    const nodes: { pos: [number, number, number]; isCation: boolean }[] = [];
    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let zc = -1; zc <= 1; zc++) {
          nodes.push({
            pos: [x * 0.78, y * 0.78, zc * 0.78],
            isCation: (x + y + zc) % 2 === 0,
          });
        }
      }
    }
    return (
      <group rotation={[0.35, 0.55, 0]}>
        {nodes.map((nd, idx) => (
          <mesh key={idx} position={nd.pos}>
            <sphereGeometry args={[nd.isCation ? 0.19 : 0.26, 16, 16]} />
            <meshStandardMaterial
              color={nd.isCation ? '#a855f7' : '#22c55e'}
              roughness={0.25}
              metalness={0.3}
            />
          </mesh>
        ))}
        <Text position={[0, -1.75, 0]} fontSize={0.22} color="#e2e8f0">
          Giant Ionic Lattice (Alternating Cations + & Anions -)
        </Text>
      </group>
    );
  }

  if (mode === 2) {
    // Stoichiometry & 24 dm³ Molar Gas Volume Boxes
    return (
      <group>
        {[
          { x: -2.1, color: '#38bdf8', label: '1 mol CH4 (24 dm³)' },
          { x: -0.2, color: '#ef4444', label: '2 mol O2 (48 dm³)' },
          { x: 2.0, color: '#22c55e', label: '1 mol CO2 + 2 H2O' },
        ].map((b, i) => (
          <group key={i} position={[b.x, 0, 0]}>
            <mesh>
              <boxGeometry args={[i === 1 ? 1.55 : 1.15, 1.35, 1.15]} />
              <meshStandardMaterial color={b.color} transparent opacity={0.38} />
            </mesh>
            <Text position={[0, -1.15, 0]} fontSize={0.2} color="#f1f5f9">
              {b.label}
            </Text>
          </group>
        ))}
      </group>
    );
  }

  if (mode === 3) {
    // 3D Catalytic Hydrocarbon Cracking (Decane -> Octane + Ethene C=C above 550°C)
    const cracked = crackTemp >= 550;
    return (
      <group ref={chainRef}>
        {/* Heated Al2O3 Catalyst Bed */}
        <mesh position={[0, -0.95, 0]}>
          <boxGeometry args={[4.4, 0.35, 1.4]} />
          <meshStandardMaterial
            color="#64748b"
            emissive="#f97316"
            emissiveIntensity={Math.max(0, (crackTemp - 200) / 450) * 1.5}
          />
        </mesh>

        {/* Carbon Chain Atoms */}
        {Array.from({ length: 10 }).map((_, idx) => {
          const splitShift = cracked && idx >= 8 ? 0.95 : 0;
          const cx = (idx - 4.5) * 0.44 + splitShift;
          const cy = 0.25 + (idx % 2) * 0.22 + (cracked && idx >= 8 ? 0.45 : 0);
          const isAlkene = cracked && idx >= 8;
          return (
            <mesh key={idx} position={[cx, cy, 0]}>
              <sphereGeometry args={[0.19, 16, 16]} />
              <meshStandardMaterial
                color={isAlkene ? '#22d3ee' : '#334155'}
                emissive={isAlkene ? '#0891b2' : '#000000'}
                emissiveIntensity={0.8}
              />
            </mesh>
          );
        })}
        <Text position={[0, -1.65, 0]} fontSize={0.22} color={cracked ? '#67e8f9' : '#cbd5e1'}>
          {cracked
            ? 'Cracked at >550°C: Octane (C8H18) + Unsaturated Ethene (C2H4)!'
            : 'Long-Chain Alkane (Decane C10H22) — Heat Al2O3 >= 550°C to Crack'}
        </Text>
      </group>
    );
  }

  // Default Mode 0: 3D Bohr Atom & Isotopes (Z = 1..20)
  const shells: number[] = [];
  let rem = z;
  for (const cap of [2, 8, 8, 2]) {
    if (rem <= 0) break;
    const take = Math.min(rem, cap);
    shells.push(take);
    rem -= take;
  }

  return (
    <group>
      {/* Protons + Neutrons Nucleus */}
      <group>
        {Array.from({ length: Math.min(18, z + Math.max(0, z + nOffset)) }).map((_, i) => {
          const phi = Math.acos(1 - (2 * (i + 0.5)) / 18);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const r = 0.24;
          return (
            <mesh
              key={i}
              position={[
                r * Math.sin(phi) * Math.cos(theta),
                r * Math.sin(phi) * Math.sin(theta),
                r * Math.cos(phi),
              ]}
            >
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial color={i % 2 === 0 ? '#ef4444' : '#facc15'} />
            </mesh>
          );
        })}
      </group>

      {/* Concentric Electron Shells (2, 8, 8, 2) */}
      <group ref={shellsRef}>
        {shells.map((elecCount, sIdx) => {
          const radius = 0.72 + sIdx * 0.48;
          return (
            <group key={sIdx}>
              <mesh>
                <torusGeometry args={[radius, 0.014, 8, 48]} />
                <meshBasicMaterial color="#475569" />
              </mesh>
              {Array.from({ length: elecCount }).map((_, eIdx) => {
                const ang = (eIdx / elecCount) * Math.PI * 2;
                return (
                  <mesh key={eIdx} position={[Math.cos(ang) * radius, Math.sin(ang) * radius, 0]}>
                    <sphereGeometry args={[0.075, 12, 12]} />
                    <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={1.2} />
                  </mesh>
                );
              })}
            </group>
          );
        })}
      </group>
      <Text position={[0, -2.25, 0]} fontSize={0.22} color="#bae6fd">
        Element Z={z} • Shells: ({shells.join(', ')})
      </Text>
    </group>
  );
};

// 7. REACTION KINETICS, HABER EQUILIBRIUM & SACRIFICIAL HULL CORROSION 3D SCENE
export const ReactionKineticsScene: React.FC<SceneProps> = ({ params }) => {
  const temp = params.reactTemp ?? 150;
  const press = params.pressureAtm ?? 20;
  const cat = params.surfaceSubdivision ?? 4;
  const anode = Math.round(params.anodeReactivity ?? 0);

  const moleculesRef = useRef<THREE.Group>(null);

  // Activation energy arch height drops as catalyst increases!
  const archPoints = useMemo(() => {
    const peakY = 1.65 - (cat / 10) * 1.15;
    const pts: [number, number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const x = -2.0 + u * 2.4;
      const y = -0.6 + Math.sin(u * Math.PI) * peakY - u * 0.35;
      pts.push([x, y, -0.5]);
    }
    return pts;
  }, [cat]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (moleculesRef.current) {
      const sp = 0.8 + (temp / 550) * 3.2;
      const boxScale = Math.max(0.45, 1.1 - (press / 250) * 0.55);
      moleculesRef.current.children.forEach((m, idx) => {
        m.position.set(
          -0.8 + Math.sin(t * sp + idx * 1.7) * boxScale,
          Math.cos(t * sp * 1.2 + idx * 2.3) * 0.85,
          Math.sin(t * sp * 0.9 - idx) * 0.65
        );
      });
    }
  });

  const isProtected = anode >= 2;

  return (
    <group>
      {/* Left: Activation Energy Arch & High-Pressure Catalyst Reactor */}
      <group position={[-0.4, 0.2, 0]}>
        <Line points={archPoints} color={cat >= 8 ? '#34d399' : '#fbbf24'} lineWidth={3.5} />
        <group ref={moleculesRef}>
          {Array.from({ length: 18 }).map((_, idx) => {
            const isNh3 = press >= 150 && idx % 2 === 0;
            return (
              <mesh key={idx}>
                <sphereGeometry args={[isNh3 ? 0.14 : 0.095, 12, 12]} />
                <meshStandardMaterial
                  color={isNh3 ? '#34d399' : idx % 3 === 0 ? '#60a5fa' : '#f8fafc'}
                  emissive={isNh3 ? '#10b981' : '#000000'}
                  emissiveIntensity={0.6}
                />
              </mesh>
            );
          })}
        </group>
        <Text position={[-0.8, -1.5, 0]} fontSize={0.2} color="#fde68a">
          Ea Profile & Equilibrium Gas Reactor
        </Text>
      </group>

      {/* Right: Submerged Steel Ship Hull + Sacrificial Anode Block */}
      <group position={[2.1, -0.1, 0]}>
        <mesh>
          <boxGeometry args={[1.5, 1.8, 0.22]} />
          <meshStandardMaterial
            color={isProtected ? '#94a3b8' : '#9a3412'}
            metalness={isProtected ? 0.85 : 0.2}
            roughness={isProtected ? 0.25 : 0.9}
          />
        </mesh>
        {anode > 0 && (
          <mesh position={[0, 0, 0.18]}>
            <boxGeometry args={[0.65, 0.42, 0.16]} />
            <meshStandardMaterial
              color={anode === 1 ? '#d97706' : '#e2e8f0'}
              emissive={isProtected ? '#22d3ee' : '#ef4444'}
              emissiveIntensity={0.6}
            />
          </mesh>
        )}
        <Text position={[0, -1.4, 0]} fontSize={0.19} color={isProtected ? '#67e8f9' : '#fca5a5'}>
          {isProtected ? 'Zn/Mg Anode: Steel Protected!' : 'Hull Rusting (Fe2O3·xH2O)'}
        </Text>
      </group>
    </group>
  );
};

// 8. ACID-BASE BURETTE TITRATION, FLAME SPECTRA & ELECTROLYSIS 3D SCENE
const FLAME_HEX = ['#1e293b', '#e11d48', '#facc15', '#c084fc', '#f97316', '#10b981'];

export const TitrationElectroScene: React.FC<SceneProps> = ({ params }) => {
  const mode = Math.round(params.electrolyteType ?? 0);
  const titrant = params.titrantAdded ?? 12;
  const voltage = params.cellVoltage ?? 2.0;
  const flameIon = Math.round(params.flameIon ?? 0);

  const bubblesRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bubblesRef.current) {
      const rate = Math.max(0.1, voltage * 0.25);
      bubblesRef.current.children.forEach((b, idx) => {
        const p = (t * rate + idx * 0.18) % 1;
        b.position.y = -0.9 + p * 1.75;
      });
    }
    if (flameRef.current) {
      flameRef.current.scale.set(1 + Math.sin(t * 22) * 0.08, 1 + Math.cos(t * 19) * 0.12, 1);
    }
  });

  if (mode >= 1) {
    // 3D Electrolysis / Green Hydrogen Fuel-Cell Tank
    return (
      <group>
        {/* Glass Electrolyte Tank */}
        <mesh position={[0, -0.2, 0]}>
          <boxGeometry args={[3.2, 2.2, 1.6]} />
          <meshStandardMaterial
            color={mode === 2 ? '#0284c7' : '#0891b2'}
            transparent
            opacity={0.42}
          />
        </mesh>
        {/* Anode (+) Left & Cathode (-) Right */}
        <mesh position={[-0.9, 0.25, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 2.1, 16]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        <mesh position={[0.9, 0.25, 0]}>
          <cylinderGeometry args={[mode === 2 && voltage > 2 ? 0.21 : 0.14, 0.14, 2.1, 16]} />
          <meshStandardMaterial color={mode === 2 && voltage > 2 ? '#d97706' : '#334155'} metalness={0.7} />
        </mesh>

        {/* Evolving H2 & O2/Cl2 Electrode Gas Bubbles */}
        {voltage > 0.5 && (
          <group ref={bubblesRef}>
            {Array.from({ length: 12 }).map((_, idx) => (
              <mesh
                key={idx}
                position={[idx < 8 ? 0.9 + ((idx % 3) - 1) * 0.12 : -0.9 + ((idx % 2) - 0.5) * 0.12, 0, 0.15]}
              >
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshBasicMaterial color={idx < 8 ? '#e0f2fe' : '#bef264'} />
              </mesh>
            ))}
          </group>
        )}
        <Text position={[0, -1.75, 0]} fontSize={0.21} color="#67e8f9">
          {mode === 3
            ? 'Green H2 Electrolyser & H2-O2 Fuel Cell (2:1 H2 : O2)'
            : mode === 2
            ? 'CuSO4 Electroplating (Copper Deposits on Cathode -)'
            : 'Brine Electrolysis -> H2 (Cathode) + Cl2 (Anode) + NaOH'}
        </Text>
      </group>
    );
  }

  // Mode 0: 3D Burette + Swirling Conical Flask Titration + Bunsen Flame Test
  const ph = 7.0 - 5.2 * Math.tanh((titrant - 25.0) * 0.9);
  const flaskColor = ph > 7.8 ? '#3b82f6' : ph < 6.2 ? '#f43f5e' : '#10b981';

  return (
    <group>
      {/* Left: Burette + Conical Flask */}
      <group position={[-1.1, 0, 0]}>
        {/* Vertical Glass Burette */}
        <mesh position={[0, 1.35, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 2.0, 16]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.5} />
        </mesh>
        {/* Stopcock */}
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.42, 12]} />
          <meshStandardMaterial color="#ef4444" />
        </mesh>
        {/* Conical Erlenmeyer Flask */}
        <mesh position={[0, -0.85, 0]}>
          <coneGeometry args={[0.85, 1.45, 24]} />
          <meshStandardMaterial
            color={flaskColor}
            emissive={flaskColor}
            emissiveIntensity={0.35}
            transparent
            opacity={0.78}
          />
        </mesh>
        <Text position={[0, -1.85, 0]} fontSize={0.21} color="#f1f5f9">
          Titration ({titrant.toFixed(1)} cm³ • pH {ph.toFixed(1)})
        </Text>
      </group>

      {/* Right: 3D Bunsen Burner Qualitative Flame Test */}
      <group position={[1.85, -0.5, 0]}>
        <mesh position={[0, -0.45, 0]}>
          <cylinderGeometry args={[0.18, 0.32, 1.1, 16]} />
          <meshStandardMaterial color="#475569" metalness={0.7} />
        </mesh>
        <mesh ref={flameRef} position={[0, 0.65, 0]}>
          <coneGeometry args={[0.36, 1.25, 18]} />
          <meshBasicMaterial
            color={flameIon > 0 ? FLAME_HEX[flameIon] : '#38bdf8'}
            transparent
            opacity={0.85}
          />
        </mesh>
        <Text position={[0, -1.35, 0]} fontSize={0.2} color="#e2e8f0">
          Flame Ion Test
        </Text>
      </group>
    </group>
  );
};
