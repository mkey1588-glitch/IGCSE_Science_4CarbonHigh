import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { LabLabel as Text } from './LabLabel';

interface SceneProps {
  params: Record<string, number>;
}

// 1. CELLULAR OSMOSIS, FOOD ASSAYS & MICROBE TAXONOMY 3D SCENE
export const CellOsmosisScene: React.FC<SceneProps> = ({ params }) => {
  const solute = params.soluteConc ?? 0.2;
  const atp = params.atpLevel ?? 60;
  const mode = Math.round(params.reagentMode ?? 0);
  const mag = params.magnification ?? 400;

  const vacuoleRef = useRef<THREE.Mesh>(null);
  const rbcRef = useRef<THREE.Mesh>(null);
  const bacteriaRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Group>(null);

  // Scale scene gently with microscope zoom
  const zoomScale = 0.78 + ((mag - 100) / 900) * 0.52;
  // Turgor factor: high when solute is low (<0.15), shrinks in hypertonic (>0.4)
  const turgor = Math.max(0.38, Math.min(1.22, 1.15 - solute * 0.95));

  const particleSeeds = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        angle: (i / 28) * Math.PI * 2,
        r: 1.6 + (i % 4) * 0.55,
        y: ((i % 7) - 3) * 0.35,
        speed: 0.7 + (i % 5) * 0.2,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (vacuoleRef.current) {
      vacuoleRef.current.scale.lerp(new THREE.Vector3(turgor, turgor, turgor), 0.1);
    }
    if (rbcRef.current) {
      const rbcScale = Math.max(0.45, Math.min(1.45, 1.25 - solute * 1.05));
      rbcRef.current.scale.lerp(new THREE.Vector3(rbcScale, rbcScale * 0.48, rbcScale), 0.1);
      rbcRef.current.rotation.z = Math.sin(t * 1.2) * 0.18;
    }
    if (bacteriaRef.current) {
      bacteriaRef.current.rotation.y = t * 0.65;
      const lysisPulse = solute <= 0.15 ? 1.25 + Math.sin(t * 8) * 0.08 : 1.0;
      bacteriaRef.current.scale.setScalar(lysisPulse);
    }
    if (particlesRef.current) {
      const dir = solute < 0.2 ? -1 : 1;
      particlesRef.current.children.forEach((p, idx) => {
        const s = particleSeeds[idx];
        const radial = s.r + Math.sin(t * s.speed * 2 + idx) * 0.45 * dir;
        p.position.set(Math.cos(s.angle + t * 0.3) * radial, s.y, Math.sin(s.angle + t * 0.3) * radial);
      });
    }
  });

  if (mode === 1) {
    // 3D Qualitative Food Test Rack (Benedicts, Iodine, Biuret, Ethanol Emulsion)
    const benedictColor = solute > 0.5 ? '#dc2626' : solute > 0.25 ? '#f97316' : '#0284c7';
    const tubes = [
      { label: "Benedict's", color: benedictColor, x: -2.1 },
      { label: 'Iodine', color: '#1e1b4b', x: -0.7 },
      { label: 'Biuret', color: '#a855f7', x: 0.7 },
      { label: 'Emulsion', color: '#f1f5f9', x: 2.1 },
    ];
    return (
      <group scale={zoomScale}>
        {tubes.map((tb) => (
          <group key={tb.label} position={[tb.x, 0, 0]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.42, 0.42, 2.8, 24, 1, true]} />
              <meshStandardMaterial color="#e2e8f0" transparent opacity={0.35} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -0.35, 0]}>
              <cylinderGeometry args={[0.38, 0.38, 1.6, 24]} />
              <meshStandardMaterial color={tb.color} emissive={tb.color} emissiveIntensity={0.35} roughness={0.2} />
            </mesh>
            <Text position={[0, -1.55, 0]} fontSize={0.24} color="#e2e8f0" anchorX="center">
              {tb.label}
            </Text>
          </group>
        ))}
      </group>
    );
  }

  if (mode === 2) {
    // 3D Prokaryotic Bacterium (Cell wall, circular DNA, plasmids) + Icosahedral Virus comparison
    return (
      <group scale={zoomScale}>
        <group ref={bacteriaRef} position={[-1.4, 0, 0]}>
          {/* Peptidoglycan Capsule */}
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.85, 1.5, 16, 24]} />
            <meshStandardMaterial
              color={solute <= 0.15 ? '#f43f5e' : '#10b981'}
              transparent
              opacity={0.48}
              roughness={0.25}
            />
          </mesh>
          {/* Circular Bacterial Chromosome + Plasmids */}
          <mesh rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[0.45, 0.05, 12, 32]} />
            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[0.55, 0.22, 0.15]}>
            <torusGeometry args={[0.16, 0.035, 10, 24]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={0.9} />
          </mesh>
          <Text position={[0, -1.45, 0]} fontSize={0.24} color="#a7f3d0">
            Prokaryote (Plasmid + Wall)
          </Text>
        </group>

        {/* Acellular Virus Capsid */}
        <group position={[1.85, 0.15, 0]}>
          <mesh>
            <icosahedronGeometry args={[0.72, 0]} />
            <meshStandardMaterial color="#ec4899" wireframe={false} metalness={0.5} roughness={0.25} />
          </mesh>
          <Text position={[0, -1.6, 0]} fontSize={0.24} color="#fbcfe8">
            Virus (Protein Coat + RNA)
          </Text>
        </group>
      </group>
    );
  }

  // Mode 0: Plant Palisade Cell vs Animal Red Blood Cell in Osmotic Bath
  return (
    <group scale={zoomScale}>
      {/* Left: Plant Cell with Rigid Cellulose Wall + Dynamic Vacuole */}
      <group position={[-1.65, 0, 0]}>
        {/* Rigid Inelastic Cellulose Cell Wall */}
        <mesh>
          <boxGeometry args={[2.3, 2.7, 1.6]} />
          <meshStandardMaterial color="#22c55e" wireframe={false} transparent opacity={0.24} />
        </mesh>
        {/* Sap Vacuole + Cytoplasm (shrinks away from wall in plasmolysis!) */}
        <mesh ref={vacuoleRef}>
          <boxGeometry args={[1.85, 2.2, 1.25]} />
          <meshStandardMaterial
            color="#06b6d4"
            emissive="#0891b2"
            emissiveIntensity={0.4 + (atp / 100) * 0.4}
            transparent
            opacity={0.78}
          />
        </mesh>
        {/* Chloroplasts */}
        {[
          [-0.65, 0.7, 0.45],
          [0.65, -0.6, 0.45],
          [-0.6, -0.7, -0.4],
          [0.6, 0.65, -0.4],
        ].map(([cx, cy, cz], i) => (
          <mesh key={i} position={[cx * turgor, cy * turgor, cz * turgor]}>
            <sphereGeometry args={[0.18, 12, 12]} />
            <meshStandardMaterial color="#15803d" emissive="#22c55e" emissiveIntensity={0.4} />
          </mesh>
        ))}
        <Text position={[0, -1.78, 0]} fontSize={0.23} color="#bbf7d0">
          {solute > 0.35 ? 'Plant Cell: Plasmolysed' : 'Plant Cell: Turgid'}
        </Text>
      </group>

      {/* Right: Animal Red Blood Cell (No cell wall!) */}
      <group position={[1.75, 0, 0]}>
        <mesh ref={rbcRef}>
          <torusGeometry args={[0.72, 0.36, 18, 32]} />
          <meshStandardMaterial color="#ef4444" roughness={0.35} emissive="#991b1b" emissiveIntensity={0.35} />
        </mesh>
        <Text position={[0, -1.78, 0]} fontSize={0.23} color="#fecaca">
          {solute < 0.1 ? 'RBC: Bursting (Haemolysis)!' : solute > 0.35 ? 'RBC: Crenated' : 'RBC: Normal Biconcave'}
        </Text>
      </group>

      {/* Water & Ion Particle Flux */}
      <group ref={particlesRef}>
        {particleSeeds.map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshBasicMaterial color={idx % 3 === 0 && atp > 55 ? '#facc15' : '#38bdf8'} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// 2. ENZYME COLLISION, DENATURATION & FERMENTATION 3D SCENE
export const EnzymeRespirationScene: React.FC<SceneProps> = ({ params }) => {
  const temp = params.temperature ?? 37;
  const ph = params.ph ?? 7;
  const subConc = params.substrateConc ?? 60;
  const o2 = params.oxygenLevel ?? 50;

  const enzymeRef = useRef<THREE.Group>(null);
  const substratesRef = useRef<THREE.Group>(null);
  const bubblesRef = useRef<THREE.Group>(null);

  const isDenatured = temp > 45 || (ph > 9.5 && ph < 13);
  const speedFactor = Math.max(0.25, temp / 25);

  const subCount = Math.max(6, Math.round((subConc / 100) * 22));
  const seeds = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        ang: (i / 24) * Math.PI * 2,
        rad: 1.4 + (i % 5) * 0.42,
        y: ((i % 6) - 2.5) * 0.42,
      })),
    []
  );

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (enzymeRef.current) {
      enzymeRef.current.rotation.y = Math.sin(t * 0.8) * 0.45;
      // Physically distort enzyme 3D shape when denatured!
      if (isDenatured) {
        enzymeRef.current.scale.set(1.38 + Math.sin(t * 7) * 0.06, 0.62, 1.25);
      } else {
        enzymeRef.current.scale.set(1, 1, 1);
      }
    }
    if (substratesRef.current) {
      substratesRef.current.children.forEach((child, idx) => {
        const s = seeds[idx % seeds.length];
        const a = s.ang + t * speedFactor * (idx % 2 === 0 ? 1 : -0.8);
        const r = s.rad + Math.sin(t * speedFactor * 2.2 + idx) * 0.55;
        child.position.set(Math.cos(a) * r - 0.6, s.y + Math.cos(t * 2 + idx) * 0.2, Math.sin(a) * r);
      });
    }
    if (bubblesRef.current) {
      const bubbleRate = isDenatured ? 0.1 : o2 <= 12 ? 1.8 : 0.9;
      bubblesRef.current.children.forEach((b, idx) => {
        const phase = (t * bubbleRate * 0.55 + idx * 0.14) % 1;
        b.position.y = -1.4 + phase * 3.0;
      });
    }
  });

  return (
    <group>
      {/* 3D Folded Enzyme Macromolecule with Sculpted C-Shaped Active Site */}
      <group ref={enzymeRef} position={[-0.6, 0, 0]}>
        <mesh rotation={[0, 0, 0.35]}>
          <torusGeometry args={[0.95, 0.42, 20, 36, Math.PI * 1.55]} />
          <meshStandardMaterial
            color={isDenatured ? '#ef4444' : '#10b981'}
            emissive={isDenatured ? '#991b1b' : '#047857'}
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
        <Text position={[0, -1.65, 0]} fontSize={0.23} color={isDenatured ? '#fca5a5' : '#a7f3d0'}>
          {isDenatured ? 'Active Site DENATURED!' : 'Folded Enzyme Active Site'}
        </Text>
      </group>

      {/* Colliding Substrate Dimers & Gold Product Monomers */}
      <group ref={substratesRef}>
        {Array.from({ length: subCount }).map((_, idx) => {
          const isProduct = !isDenatured && idx % 3 === 0;
          return (
            <mesh key={idx}>
              <dodecahedronGeometry args={[0.17, 0]} />
              <meshStandardMaterial
                color={isProduct ? '#facc15' : '#38bdf8'}
                emissive={isProduct ? '#eab308' : '#0284c7'}
                emissiveIntensity={0.5}
              />
            </mesh>
          );
        })}
      </group>

      {/* Right: Fermentation / Respiration CO2 Gas Column */}
      <group position={[2.25, 0, 0]}>
        <mesh>
          <cylinderGeometry args={[0.55, 0.55, 3.1, 20, 1, true]} />
          <meshStandardMaterial color="#cbd5e1" transparent opacity={0.28} side={THREE.DoubleSide} />
        </mesh>
        <group ref={bubblesRef}>
          {Array.from({ length: 8 }).map((_, idx) => (
            <mesh key={idx} position={[(idx % 3 - 1) * 0.18, 0, 0]}>
              <sphereGeometry args={[0.1, 10, 10]} />
              <meshStandardMaterial color="#f8fafc" emissive="#38bdf8" emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
        <Text position={[0, -1.85, 0]} fontSize={0.21} color="#bae6fd">
          {o2 <= 12 ? 'Anaerobic CO2 Stream' : 'Aerobic Gas Exchange'}
        </Text>
      </group>
    </group>
  );
};

// 3. GREENHOUSE PHOTOSYNTHESIS, WAVELENGTH & EUTROPHICATION POND SCENE
function wavelengthToHex(nm: number): string {
  if (nm < 450) return '#6366f1';
  if (nm < 495) return '#3b82f6';
  if (nm < 565) return '#22c55e';
  if (nm < 595) return '#eab308';
  if (nm < 630) return '#f97316';
  return '#ef4444';
}

export const GreenhouseEcoScene: React.FC<SceneProps> = ({ params }) => {
  const dist = params.lampDistance ?? 45;
  const wl = params.wavelengthNm ?? 650;
  const co2 = params.co2Conc ?? 0.04;
  const no3 = params.nitrateRunoff ?? 35;

  const bubblesRef = useRef<THREE.Group>(null);
  const fishRef = useRef<THREE.Mesh>(null);

  const lampY = 0.7 + (dist / 100) * 2.1;
  const lightColor = wavelengthToHex(wl);
  const absEff = 1 - 0.72 * Math.exp(-((wl - 540) ** 2) / 1800);
  const bubbleSpeed = ((100 / Math.max(15, dist)) * absEff * (0.5 + co2 * 5)) * 0.45;
  const isEutrophic = no3 > 70;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bubblesRef.current) {
      bubblesRef.current.children.forEach((b, idx) => {
        const p = (t * bubbleSpeed * 0.5 + idx * 0.16) % 1;
        b.position.y = -0.8 + p * 2.1;
      });
    }
    if (fishRef.current) {
      if (isEutrophic) {
        fishRef.current.position.set(1.9, 0.35, 0);
        fishRef.current.rotation.z = Math.PI; // Belly-up hypoxia warning!
      } else {
        fishRef.current.position.set(1.9 + Math.sin(t * 2) * 0.45, -0.35, Math.cos(t * 2) * 0.35);
        fishRef.current.rotation.z = 0;
      }
    }
  });

  return (
    <group>
      {/* Left: Hydroponic Canopy + Movable Wavelength LED Grow-Bar */}
      <group position={[-1.45, 0, 0]}>
        {/* LED Grow-Lamp Rig */}
        <mesh position={[0, lampY, 0]}>
          <boxGeometry args={[2.1, 0.18, 0.7]} />
          <meshStandardMaterial color="#1e293b" emissive={lightColor} emissiveIntensity={1.6} />
        </mesh>
        <pointLight position={[0, lampY - 0.2, 0]} color={lightColor} intensity={2.4} distance={6} />

        {/* Translucent Light Cone */}
        <mesh position={[0, lampY / 2 - 0.3, 0]}>
          <coneGeometry args={[1.35, lampY + 0.5, 20, 1, true]} />
          <meshBasicMaterial color={lightColor} transparent opacity={0.14} side={THREE.DoubleSide} />
        </mesh>

        {/* Lush Plant Stems & Broad Leaves */}
        <mesh position={[0, -1.25, 0]}>
          <boxGeometry args={[2.2, 0.45, 1.4]} />
          <meshStandardMaterial color="#334155" />
        </mesh>
        {[-0.55, 0, 0.55].map((px, i) => (
          <group key={i} position={[px, -0.8, 0]}>
            <mesh position={[0, 0.45, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 1.1, 8]} />
              <meshStandardMaterial color="#16a34a" />
            </mesh>
            <mesh position={[-0.22, 0.75, 0]} rotation={[0, 0, 0.4]}>
              <boxGeometry args={[0.48, 0.05, 0.28]} />
              <meshStandardMaterial color={no3 < 10 ? '#eab308' : '#22c55e'} />
            </mesh>
            <mesh position={[0.22, 0.9, 0]} rotation={[0, 0, -0.4]}>
              <boxGeometry args={[0.48, 0.05, 0.28]} />
              <meshStandardMaterial color={no3 < 10 ? '#eab308' : '#22c55e'} />
            </mesh>
          </group>
        ))}

        {/* Rising Photosynthetic O2 Bubbles */}
        <group ref={bubblesRef}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <mesh key={idx} position={[(idx - 2.5) * 0.25, 0, 0.2]}>
              <sphereGeometry args={[0.07, 10, 10]} />
              <meshBasicMaterial color="#bae6fd" />
            </mesh>
          ))}
        </group>
        <Text position={[0, -1.8, 0]} fontSize={0.21} color="#bbf7d0">
          Canopy ({wl} nm, d={dist} cm)
        </Text>
      </group>

      {/* Right: Aquatic Pond Mesocosm (Eutrophication Algal Scum vs Clear O2) */}
      <group position={[1.9, -0.2, 0]}>
        <mesh>
          <boxGeometry args={[2.0, 1.9, 1.5]} />
          <meshStandardMaterial
            color={isEutrophic ? '#3f6212' : '#0891b2'}
            transparent
            opacity={0.62}
            roughness={0.2}
          />
        </mesh>
        {/* Surface Algal Bloom Blanket when NO3 > 70 */}
        {isEutrophic && (
          <mesh position={[0, 0.96, 0]}>
            <boxGeometry args={[2.02, 0.14, 1.52]} />
            <meshStandardMaterial color="#65a30d" emissive="#4d7c0f" emissiveIntensity={0.6} />
          </mesh>
        )}
        {/* Indicator Trout */}
        <mesh ref={fishRef} position={[1.9, -0.35, 0]}>
          <coneGeometry args={[0.18, 0.55, 10]} />
          <meshStandardMaterial color={isEutrophic ? '#94a3b8' : '#fb923c'} />
        </mesh>
        <Text position={[0, -1.6, 0]} fontSize={0.21} color={isEutrophic ? '#bef264' : '#67e8f9'}>
          {isEutrophic ? 'Pond: Algal Bloom Hypoxia!' : 'Pond: Healthy Dissolved O2'}
        </Text>
      </group>
    </group>
  );
};

// 4. HUMAN PHYSIOLOGY & GENETICS 3D SCENE (Heart, Nephron, Synapse/Eye, DNA Helix)
export const HumanPhysiologyScene: React.FC<SceneProps> = ({ params }) => {
  const subModel = Math.round(params.subModel ?? 0);
  const load = params.exerciseLoad ?? 30;
  const signal = params.hormoneSignal ?? 40;
  const stimulus = params.ambientStimulus ?? 40;

  const heartRef = useRef<THREE.Group>(null);
  const helixRef = useRef<THREE.Group>(null);
  const vesiclesRef = useRef<THREE.Group>(null);

  const beatHz = (62 + load * 1.25 + signal * 0.2) / 60;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (heartRef.current) {
      const systole = 1 + Math.pow(Math.max(0, Math.sin(t * beatHz * Math.PI * 2)), 4) * (0.14 + load * 0.0015);
      heartRef.current.scale.setScalar(systole);
    }
    if (helixRef.current) {
      helixRef.current.rotation.y = t * (0.5 + signal * 0.012);
    }
    if (vesiclesRef.current) {
      vesiclesRef.current.children.forEach((v, idx) => {
        const p = (t * (0.6 + signal * 0.015) + idx * 0.2) % 1;
        v.position.x = -0.9 + p * 1.8;
      });
    }
  });

  if (subModel === 3) {
    // 3D Base-Paired DNA Double Helix (A-T, C-G)
    return (
      <group ref={helixRef}>
        {Array.from({ length: 14 }).map((_, i) => {
          const y = (i - 6.5) * 0.28;
          const ang = i * 0.52;
          const x1 = Math.cos(ang) * 0.95;
          const z1 = Math.sin(ang) * 0.95;
          const isMutated = stimulus > 65 && i === 7;
          return (
            <group key={i} position={[0, y, 0]}>
              <mesh position={[x1, 0, z1]}>
                <sphereGeometry args={[0.13, 12, 12]} />
                <meshStandardMaterial color="#38bdf8" />
              </mesh>
              <mesh position={[-x1, 0, -z1]}>
                <sphereGeometry args={[0.13, 12, 12]} />
                <meshStandardMaterial color="#a855f7" />
              </mesh>
              <mesh rotation={[0, -ang, Math.PI / 2]}>
                <cylinderGeometry args={[0.045, 0.045, 1.9, 8]} />
                <meshStandardMaterial
                  color={isMutated ? '#ef4444' : i % 2 === 0 ? '#22c55e' : '#facc15'}
                  emissive={isMutated ? '#dc2626' : '#000000'}
                  emissiveIntensity={0.8}
                />
              </mesh>
            </group>
          );
        })}
        <Text position={[0, -2.25, 0]} fontSize={0.22} color="#e2e8f0">
          DNA Double Helix (A-T / C-G Complementary Pairing)
        </Text>
      </group>
    );
  }

  if (subModel === 2) {
    // 3D Chemical Synaptic Cleft + Iris Pupil Reflex Ring
    const pupilRadius = Math.max(0.18, 0.72 - (stimulus / 100) * 0.5);
    return (
      <group>
        {/* Left: Synaptic Cleft */}
        <group position={[-1.4, 0.2, 0]}>
          <mesh position={[-1.15, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.65, 1.1, 18]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.3} />
          </mesh>
          <mesh position={[1.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.65, 0.65, 0.45, 18]} />
            <meshStandardMaterial color="#a855f7" roughness={0.3} />
          </mesh>
          <group ref={vesiclesRef}>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} position={[0, (i - 2) * 0.2, 0]}>
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshBasicMaterial color="#facc15" />
              </mesh>
            ))}
          </group>
          <Text position={[0, -1.45, 0]} fontSize={0.2} color="#bae6fd">
            Synaptic Neurotransmitter Diffusion
          </Text>
        </group>

        {/* Right: Pupil Iris Reflex */}
        <group position={[1.85, 0.2, 0]}>
          <mesh>
            <ringGeometry args={[pupilRadius, 0.95, 32]} />
            <meshStandardMaterial color="#0ea5e9" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[pupilRadius, 32]} />
            <meshBasicMaterial color="#020617" />
          </mesh>
          <Text position={[0, -1.45, 0]} fontSize={0.2} color="#e2e8f0">
            {stimulus > 70 ? 'Bright Light: Pupil Constricted' : 'Dim Light: Pupil Dilated'}
          </Text>
        </group>
      </group>
    );
  }

  if (subModel === 1) {
    // 3D Nephron Glomerulus + Collecting Duct Osmoregulation
    return (
      <group>
        <mesh position={[-1.2, 0.6, 0]}>
          <torusKnotGeometry args={[0.45, 0.14, 64, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.3} />
        </mesh>
        <mesh position={[0.3, -0.1, 0]}>
          <torusGeometry args={[0.95, 0.14, 16, 36, Math.PI * 1.4]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.35} />
        </mesh>
        <mesh position={[1.65, 0, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 2.6, 16]} />
          <meshStandardMaterial
            color={signal > 70 ? '#d97706' : '#fef08a'}
            emissive={signal > 70 ? '#b45309' : '#000000'}
            emissiveIntensity={0.4}
          />
        </mesh>
        <Text position={[0, -1.8, 0]} fontSize={0.22} color="#fde68a">
          Glomerular Ultrafiltration & ADH Water Reabsorption
        </Text>
      </group>
    );
  }

  // Default SubModel 0: Beating 4-Chamber Mammalian Heart & Alveolar Exchange
  return (
    <group>
      <group ref={heartRef} position={[-0.9, 0.1, 0]}>
        {/* Right Ventricle (Deoxygenated Cobalt, thinner wall) */}
        <mesh position={[-0.45, -0.2, 0]}>
          <capsuleGeometry args={[0.52, 0.75, 12, 20]} />
          <meshStandardMaterial color="#2563eb" roughness={0.35} />
        </mesh>
        {/* Left Ventricle (Oxygenated Crimson, noticeably thicker muscular wall!) */}
        <mesh position={[0.48, -0.2, 0]}>
          <capsuleGeometry args={[0.66, 0.85, 12, 20]} />
          <meshStandardMaterial color="#e11d48" roughness={0.3} emissive="#9f1239" emissiveIntensity={0.35} />
        </mesh>
        {/* Aortic Arch */}
        <mesh position={[0.25, 0.85, 0]}>
          <torusGeometry args={[0.42, 0.16, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#f43f5e" />
        </mesh>
      </group>

      {/* Inflating Alveolar Cluster */}
      <group position={[1.85, 0.2, 0]}>
        {[
          [0, 0.35, 0],
          [-0.38, -0.15, 0.2],
          [0.38, -0.15, -0.15],
        ].map(([ax, ay, az], idx) => (
          <mesh key={idx} position={[ax, ay, az]}>
            <sphereGeometry args={[0.48, 18, 18]} />
            <meshStandardMaterial color="#fda4af" transparent opacity={0.72} roughness={0.25} />
          </mesh>
        ))}
        <Text position={[0, -1.45, 0]} fontSize={0.21} color="#fecdd3">
          Double Circulation & Alveoli
        </Text>
      </group>
    </group>
  );
};
