import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { getIslandHeight } from './terrainMath';
import { DISTRICT_QUESTS, FIELD_HOTSPOTS } from '../../data/quests/districtQuests';
import { useGameStore } from '../../store/gameStore';
import type { DistrictId } from '../../types/game';

const TREE_COORDS: [number, number, number][] = [
  [-4, 18, 1.1], [6, 20, 0.95], [-16, 12, 1.15], [5, 3, 1.0], [-2, -8, 1.2],
  [9, -4, 1.05], [-26, -6, 1.1], [-8, -25, 0.9], [14, -24, 1.15], [27, 2, 1.0],
  [-28, 8, 0.95], [8, 25, 1.0], [-14, -6, 1.2], [11, -18, 0.9], [-24, -26, 1.05],
];

const LAMP_COORDS: [number, number][] = [
  [-15, 16], [-6, 10], [4, 12], [10, 8], [-12, -6], [10, -8], [0, -16],
];

export const DistrictBuildings: React.FC = () => {
  const viewMode = useGameStore((s) => s.viewMode);
  const completedDistricts = useGameStore((s) => s.completedDistrictQuests);
  const scannerLens = useGameStore((s) => s.scannerLens);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const nearbyDistrictId = useGameStore((s) => s.nearbyDistrictId);
  const openDistrictQuest = useGameStore((s) => s.openDistrictQuest);
  const openTopicLab = useGameStore((s) => s.openTopicLab);
  const isIslandActive = viewMode === 'island';

  const windRotor1 = useRef<THREE.Group>(null);
  const windRotor2 = useRef<THREE.Group>(null);
  const tramRef = useRef<THREE.Group>(null);
  const domeRef = useRef<THREE.Group>(null);
  const steamRef = useRef<THREE.Group>(null);
  const beaconRingRefs = useRef<(THREE.Mesh | null)[]>([]);

  const isDuskOrNight = timeOfDay < 6.5 || timeOfDay > 18.2;
  const harbourFixed = completedDistricts.includes('harbour');
  const bakeryFixed = completedDistricts.includes('bakery');
  const greenhouseFixed = completedDistricts.includes('greenhouse');
  const microgridFixed = completedDistricts.includes('microgrid');

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const spinSpeed = microgridFixed ? 2.6 : 0.9;
    if (windRotor1.current) windRotor1.current.rotation.z = t * spinSpeed;
    if (windRotor2.current) windRotor2.current.rotation.z = t * spinSpeed + 1.1;

    // Electric Ridge Tram shuttling smoothly along viaduct
    if (tramRef.current) {
      const s = Math.sin(t * 0.45);
      tramRef.current.position.x = s * 7.5;
    }

    // Observatory dome gentle tracking
    if (domeRef.current) {
      domeRef.current.rotation.y = Math.sin(t * 0.25) * 0.6;
    }

    // Rising bakery steam puffs
    if (steamRef.current) {
      steamRef.current.children.forEach((child, idx) => {
        const phase = (t * 0.7 + idx * 0.33) % 1;
        child.position.y = phase * 3.2;
        const sc = 0.3 + phase * 0.75;
        child.scale.setScalar(sc);
      });
    }

    // Pulsing quest rings
    beaconRingRefs.current.forEach((mesh, i) => {
      if (mesh) {
        mesh.rotation.z = t * 0.9 + i;
        const pulse = 1 + Math.sin(t * 2.5 + i) * 0.08;
        mesh.scale.setScalar(pulse);
      }
    });
  });

  // Overhead glowing Synapse Arcs connecting districts when Synapse Scanner Lens is active
  const synapseArcs = useMemo(() => {
    const pairs: [number, number, string][] = [
      [0, 1, '#22d3ee'], // Harbour <-> Bakery
      [0, 3, '#34d399'], // Harbour <-> Greenhouse
      [1, 2, '#fbbf24'], // Bakery <-> Clinic
      [2, 5, '#f472b6'], // Clinic <-> Observatory
      [3, 4, '#a78bfa'], // Greenhouse <-> Microgrid
      [4, 0, '#38bdf8'], // Microgrid <-> Harbour
    ];
    return pairs.map(([a, b, color]) => {
      const pA = new THREE.Vector3(...DISTRICT_QUESTS[a].worldPosition);
      const pB = new THREE.Vector3(...DISTRICT_QUESTS[b].worldPosition);
      const mid = pA.clone().lerp(pB, 0.5);
      mid.y += 11;
      const curve = new THREE.QuadraticBezierCurve3(
        pA.clone().add(new THREE.Vector3(0, 3, 0)),
        mid,
        pB.clone().add(new THREE.Vector3(0, 3, 0))
      );
      return { points: curve.getPoints(28), color };
    });
  }, []);

  const handleDistrictClick = (districtId: DistrictId, questId: string) => {
    openDistrictQuest(districtId, questId);
  };

  return (
    <group>
      {/* 1. HARBOUR & DESALINATION WORKS (-22, 1.4, 24) */}
      <group position={[-22, getIslandHeight(-22, 24), 24]}>
        {/* Concrete Quay & Wooden Pier */}
        <mesh position={[0, 0.1, 4]} receiveShadow castShadow>
          <boxGeometry args={[12, 0.8, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.8} />
        </mesh>
        {/* Solar-Thermal Desalination Condenser Tower */}
        <mesh position={[-3.5, 2.8, 1]} castShadow>
          <cylinderGeometry args={[1.4, 1.7, 5.2, 20]} />
          <meshStandardMaterial
            color={harbourFixed ? '#38bdf8' : '#64748b'}
            metalness={0.55}
            roughness={0.2}
            emissive={harbourFixed ? '#0284c7' : '#000000'}
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh position={[-3.5, 5.7, 1]}>
          <sphereGeometry args={[1.4, 20, 16]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.72} roughness={0.1} />
        </mesh>
        {/* Freshwater Holding Tank */}
        <mesh position={[1.2, 1.6, 0.5]} castShadow>
          <cylinderGeometry args={[1.6, 1.6, 2.8, 20]} />
          <meshStandardMaterial color={harbourFixed ? '#06b6d4' : '#78350f'} roughness={0.4} />
        </mesh>
        {/* Moored Cargo Vessel in Bay */}
        <group position={[-5.5, -0.75, 10.5]} rotation={[0, 0.25, 0]}>
          <mesh castShadow>
            <boxGeometry args={[8.5, 1.8, 3.2]} />
            <meshStandardMaterial color={harbourFixed ? '#dc2626' : '#7c2d12'} roughness={0.6} />
          </mesh>
          <mesh position={[2.2, 1.6, 0]} castShadow>
            <boxGeometry args={[2.4, 1.8, 2.6]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          {/* Bright Zinc Sacrificial Anode Blocks when fixed */}
          {[-2.5, 0, 2.5].map((bx, idx) => (
            <mesh key={idx} position={[bx, -0.35, 1.65]}>
              <boxGeometry args={[0.7, 0.28, 0.12]} />
              <meshStandardMaterial
                color={harbourFixed ? '#e2e8f0' : '#9a3412'}
                metalness={harbourFixed ? 0.9 : 0.2}
                emissive={harbourFixed ? '#38bdf8' : '#000000'}
                emissiveIntensity={0.3}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* 2. ARTISAN BAKERY & STREET KITCHEN (-10, 2.3, 4) */}
      <group position={[-10, getIslandHeight(-10, 4), 4]}>
        <mesh position={[0, 1.9, -2]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 3.8, 5.6]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.75} />
        </mesh>
        {/* Terracotta pitched roof */}
        <mesh position={[0, 4.5, -2]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[5.6, 2.2, 4]} />
          <meshStandardMaterial color="#c2410c" roughness={0.7} />
        </mesh>
        {/* Glowing Deck Oven Window */}
        <mesh position={[0, 1.4, 0.82]}>
          <planeGeometry args={[2.8, 1.5]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive={bakeryFixed ? '#f59e0b' : '#dc2626'}
            emissiveIntensity={bakeryFixed ? 1.4 : 0.6}
          />
        </mesh>
        {/* Brick Chimney + Animated Fermentation/Baking Steam */}
        <mesh position={[-2.4, 5.1, -3]} castShadow>
          <boxGeometry args={[0.9, 2.6, 0.9]} />
          <meshStandardMaterial color="#9a3412" />
        </mesh>
        <group ref={steamRef} position={[-2.4, 6.5, -3]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.45, 12, 12]} />
              <meshStandardMaterial color="#f8fafc" transparent opacity={0.45} />
            </mesh>
          ))}
        </group>
      </group>

      {/* 3. ST. JUDE COASTAL CLINIC (16, 2.6, 12) */}
      <group position={[16, getIslandHeight(16, 12), 12]}>
        <mesh position={[0, 2.3, -2.5]} castShadow receiveShadow>
          <boxGeometry args={[8.6, 4.6, 6.2]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
        </mesh>
        <mesh position={[3.2, 1.6, 1.2]} castShadow>
          <boxGeometry args={[3.6, 3.2, 4.0]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.2} metalness={0.2} />
        </mesh>
        {/* Illuminated Medical Cross */}
        <group position={[-1.5, 3.3, 0.65]}>
          <mesh>
            <boxGeometry args={[1.3, 0.4, 0.12]} />
            <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={1.5} />
          </mesh>
          <mesh>
            <boxGeometry args={[0.4, 1.3, 0.12]} />
            <meshStandardMaterial color="#f43f5e" emissive="#f43f5e" emissiveIntensity={1.5} />
          </mesh>
        </group>
      </group>

      {/* 4. EDEN TERRACES GREENHOUSE & FARM POND (-18, 3.4, -18) */}
      <group position={[-18, getIslandHeight(-18, -18), -18]}>
        {/* Vaulted Glasshouse Dome */}
        <mesh position={[-2.5, 0.2, -2]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[3.6, 3.6, 8.5, 20, 1, false, 0, Math.PI]} />
          <meshStandardMaterial
            color="#a7f3d0"
            transparent
            opacity={0.55}
            roughness={0.1}
            metalness={0.2}
          />
        </mesh>
        {/* Magenta (660nm Red + 450nm Blue) Chlorophyll Grow Glow inside */}
        <mesh position={[-2.5, 1.1, -2]}>
          <boxGeometry args={[7.2, 0.4, 5.2]} />
          <meshStandardMaterial
            color={greenhouseFixed ? '#22c55e' : '#eab308'}
            emissive={greenhouseFixed ? '#d946ef' : '#ca8a04'}
            emissiveIntensity={greenhouseFixed ? 0.95 : 0.35}
          />
        </mesh>
        {/* Farm Trout Pond (Changes from Eutrophic Algal Scum Green to Crystal Cyan when solved!) */}
        <mesh position={[5.8, 0.08, -2.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[3.6, 28]} />
          <meshStandardMaterial
            color={greenhouseFixed ? '#06b6d4' : '#4d7c0f'}
            emissive={greenhouseFixed ? '#0891b2' : '#365314'}
            emissiveIntensity={0.4}
            roughness={0.15}
          />
        </mesh>
      </group>

      {/* 5. HELIOS TIDAL & SOLAR MICROGRID (22, 3.0, -14) */}
      <group position={[22, getIslandHeight(22, -14), -14]}>
        {/* Wind Turbine 1 */}
        <group position={[-3.5, 0, -4]}>
          <mesh position={[0, 4.8, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.45, 9.6, 14]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <group ref={windRotor1} position={[0, 9.5, 0.45]}>
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
              <mesh key={idx} rotation={[0, 0, ang]} position={[-Math.sin(ang) * 1.9, Math.cos(ang) * 1.9, 0]}>
                <boxGeometry args={[0.28, 3.8, 0.08]} />
                <meshStandardMaterial color="#e2e8f0" />
              </mesh>
            ))}
          </group>
        </group>
        {/* Wind Turbine 2 */}
        <group position={[3.8, 0, -5.5]}>
          <mesh position={[0, 4.2, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.4, 8.4, 14]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <group ref={windRotor2} position={[0, 8.3, 0.4]}>
            {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, idx) => (
              <mesh key={idx} rotation={[0, 0, ang]} position={[-Math.sin(ang) * 1.6, Math.cos(ang) * 1.6, 0]}>
                <boxGeometry args={[0.25, 3.2, 0.08]} />
                <meshStandardMaterial color="#e2e8f0" />
              </mesh>
            ))}
          </group>
        </group>
        {/* Solar PV Array */}
        <mesh position={[0, 1.1, 1.5]} rotation={[0.45, 0, 0]} castShadow>
          <boxGeometry args={[5.5, 0.15, 2.8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.8} roughness={0.18} />
        </mesh>
        {/* Green Hydrogen Spherical Storage & Transformer Substation */}
        <mesh position={[-3.2, 1.4, 1.8]} castShadow>
          <sphereGeometry args={[1.35, 20, 20]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive={microgridFixed ? '#a855f7' : '#000000'}
            emissiveIntensity={0.35}
          />
        </mesh>
        <mesh position={[3.2, 1.3, 1.2]} castShadow>
          <boxGeometry args={[2.6, 2.6, 2.2]} />
          <meshStandardMaterial color="#334155" metalness={0.6} />
        </mesh>
      </group>

      {/* 6. APEX TRANSIT & OBSERVATORY RIDGE (2, 6.6, -28) */}
      <group position={[2, getIslandHeight(2, -28), -28]}>
        {/* Astronomical Observatory Base & Rotating Silver Dome */}
        <mesh position={[2.5, 2.2, -3.2]} castShadow>
          <cylinderGeometry args={[3.4, 3.7, 4.4, 24]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
        </mesh>
        <group ref={domeRef} position={[2.5, 4.4, -3.2]}>
          <mesh castShadow>
            <sphereGeometry args={[3.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.2} />
          </mesh>
          {/* Telescope Barrel */}
          <mesh position={[0, 1.8, 2.2]} rotation={[0.75, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.55, 3.6, 16]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} />
          </mesh>
        </group>

        {/* Elevated Viaduct + Animated Composite Electric Tram */}
        <mesh position={[-2, 0.35, 3.6]} receiveShadow>
          <boxGeometry args={[19, 0.35, 2.2]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        <group ref={tramRef} position={[0, 1.15, 3.6]}>
          <mesh castShadow>
            <boxGeometry args={[3.8, 1.25, 1.45]} />
            <meshStandardMaterial color="#ec4899" metalness={0.4} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.15, 0.74]}>
            <planeGeometry args={[3.0, 0.55]} />
            <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={0.8} />
          </mesh>
        </group>
      </group>

      {/* Stylized Pines & Coastal Trees */}
      {TREE_COORDS.map(([tx, tz, sc], idx) => {
        const ty = getIslandHeight(tx, tz);
        return (
          <group key={idx} position={[tx, ty, tz]} scale={sc}>
            <mesh position={[0, 0.9, 0]} castShadow>
              <cylinderGeometry args={[0.18, 0.26, 1.8, 8]} />
              <meshStandardMaterial color="#78350f" />
            </mesh>
            <mesh position={[0, 2.3, 0]} castShadow>
              <coneGeometry args={[1.15, 2.4, 9]} />
              <meshStandardMaterial color="#15803d" roughness={0.8} />
            </mesh>
            <mesh position={[0, 3.4, 0]} castShadow>
              <coneGeometry args={[0.85, 1.9, 9]} />
              <meshStandardMaterial color="#16a34a" roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* Automatic LDR Streetlamps along Island Paths (glow bright when dusk/night!) */}
      {LAMP_COORDS.map(([lx, lz], idx) => {
        const ly = getIslandHeight(lx, lz);
        return (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh position={[0, 1.6, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.1, 3.2, 8]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
            <mesh position={[0, 3.3, 0]}>
              <sphereGeometry args={[0.26, 12, 12]} />
              <meshStandardMaterial
                color={isDuskOrNight ? '#fef08a' : '#cbd5e1'}
                emissive={isDuskOrNight ? '#facc15' : '#000000'}
                emissiveIntensity={isDuskOrNight ? 2.2 : 0}
              />
            </mesh>
          </group>
        );
      })}

      {/* Interactive District Quest Beacons & Specialist NPCs */}
      {DISTRICT_QUESTS.map((quest, idx) => {
        const [qx, , qz] = quest.worldPosition;
        const qy = getIslandHeight(qx, qz);
        const isDone = completedDistricts.includes(quest.districtId);
        const isNear = nearbyDistrictId === quest.districtId;
        const ringColor = isDone ? '#34d399' : quest.accentColor;

        return (
          <group
            key={quest.id}
            position={[qx, qy, qz]}
            onClick={(e) => {
              e.stopPropagation();
              handleDistrictClick(quest.districtId, quest.id);
            }}
          >
            {/* Glowing Ground Hologram Ring */}
            <mesh
              ref={(el) => {
                beaconRingRefs.current[idx] = el;
              }}
              position={[0, 0.08, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <ringGeometry args={[1.6, 2.05, 32]} />
              <meshBasicMaterial color={ringColor} side={THREE.DoubleSide} transparent opacity={0.85} />
            </mesh>

            {/* NPC Specialist Avatar */}
            <group position={[0, 0, 0]}>
              <mesh position={[0, 0.85, 0]} castShadow>
                <capsuleGeometry args={[0.32, 0.85, 8, 16]} />
                <meshStandardMaterial color={quest.npcAvatarColor} roughness={0.4} />
              </mesh>
              <mesh position={[0, 1.68, 0]} castShadow>
                <sphereGeometry args={[0.28, 16, 16]} />
                <meshStandardMaterial color="#fde68a" />
              </mesh>
            </group>

            {/* Floating World-Space District Quest Badge (rendered only when exploring island so Title/Modal Tab order stays clean) */}
            {isIslandActive && (
              <Html position={[0, 3.1, 0]} center zIndexRange={[10, 0]}>
                <button
                  type="button"
                  onClick={() => handleDistrictClick(quest.districtId, quest.id)}
                  className={`group cursor-pointer select-none whitespace-nowrap rounded-xl border px-2.5 py-1 text-left backdrop-blur-md transition-all duration-200 ${
                    isNear
                      ? 'scale-105 border-cyan-300 bg-slate-900/95 shadow-lg shadow-cyan-500/30'
                      : 'border-white/20 bg-slate-950/80 hover:scale-105 hover:border-cyan-400/70'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                        isDone ? 'bg-emerald-500 text-slate-950' : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {isDone ? '✓' : '!'}
                    </span>
                    <div>
                      <div className="text-[11px] font-bold tracking-wide text-white">{quest.title}</div>
                      <div className="text-[9px] text-slate-300">
                        {quest.npcName} {isNear ? '• [F]' : ''}
                      </div>
                    </div>
                  </div>
                </button>
              </Html>
            )}
          </group>
        );
      })}

      {/* Tri-Lens Field Scanner World-Space Everyday Science Annotations */}
      {isIslandActive &&
        scannerLens !== 'off' &&
        FIELD_HOTSPOTS.filter(
          (hs) => scannerLens === 'synapse' || hs.discipline === scannerLens
        ).map((hs) => {
          const hy = Math.max(0.8, getIslandHeight(hs.position[0], hs.position[2]));
          const badgeColor =
            hs.discipline === 'biology'
              ? 'border-emerald-400/80 bg-emerald-950/90 text-emerald-100'
              : hs.discipline === 'chemistry'
              ? 'border-amber-400/80 bg-amber-950/90 text-amber-100'
              : 'border-violet-400/80 bg-violet-950/90 text-violet-100';

          return (
            <group key={hs.id} position={[hs.position[0], hy, hs.position[2]]}>
              <mesh position={[0, 1.2, 0]}>
                <octahedronGeometry args={[0.35, 0]} />
                <meshStandardMaterial
                  color={
                    hs.discipline === 'biology'
                      ? '#34d399'
                      : hs.discipline === 'chemistry'
                      ? '#fbbf24'
                      : '#a78bfa'
                  }
                  emissive={
                    hs.discipline === 'biology'
                      ? '#10b981'
                      : hs.discipline === 'chemistry'
                      ? '#f59e0b'
                      : '#8b5cf6'
                  }
                  emissiveIntensity={1.6}
                />
              </mesh>
              <Html position={[0, 2.3, 0]} center zIndexRange={[10, 0]}>
                <button
                  type="button"
                  onClick={() => openTopicLab(hs.topicId, 'island')}
                  className={`w-48 cursor-pointer rounded-xl border p-2 text-left shadow-xl backdrop-blur-md transition hover:scale-105 ${badgeColor}`}
                >
                  <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider opacity-90">
                    <span>{hs.discipline} • {hs.topicId}</span>
                    <span className="underline">3D Lab →</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-white">{hs.label}</div>
                  <div className="mt-0.5 line-clamp-2 text-[9px] leading-snug opacity-90">{hs.sciencePrinciple}</div>
                </button>
              </Html>
            </group>
          );
        })}

      {/* Overhead Glowing Synapse Arcs across the Sky when Synapse Lens is Active */}
      {scannerLens === 'synapse' &&
        synapseArcs.map((arc, i) => (
          <Line
            key={i}
            points={arc.points}
            color={arc.color}
            lineWidth={2.6}
            transparent
            opacity={0.85}
          />
        ))}
    </group>
  );
};
