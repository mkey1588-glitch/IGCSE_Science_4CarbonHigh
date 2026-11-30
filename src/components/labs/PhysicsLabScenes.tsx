import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import { LabLabel as Text } from './LabLabel';

interface SceneProps {
  params: Record<string, number>;
}

// 9. MECHANICS, STOPPING DISTANCE & CRUMPLE-ZONE IMPULSE 3D SCENE
export const MechanicsEnergyScene: React.FC<SceneProps> = ({ params }) => {
  const mass = params.vehicleMass ?? 1000;
  const speed = params.initialSpeed ?? 20;
  const mu = params.frictionCoeff ?? 0.5;
  const crumpleMs = params.crumpleTimeMs ?? 60;

  const podRef = useRef<THREE.Group>(null);
  const noseRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const cycle = (t * 0.55) % 1; // Repeating brake & impact test run
    if (podRef.current && noseRef.current) {
      const stopFactor = Math.min(1, (speed / 35) * (0.45 / mu));
      const maxX = -2.4 + Math.min(4.2, cycle * 6.0 * stopFactor);
      const hitWall = maxX >= 1.55;
      podRef.current.position.x = Math.min(1.55, maxX);

      // Deform honeycomb nosecone smoothly when hitting barrier
      const squish = hitWall ? Math.max(0.35, 1 - (crumpleMs / 300) * 0.6) : 1.0;
      noseRef.current.scale.x = squish;
    }
  });

  const podScale = 0.8 + (mass / 2000) * 0.38;

  return (
    <group>
      {/* Test Track Surface (Icy/Wet blue sheen vs High-grip dark asphalt) */}
      <mesh position={[0, -0.85, 0]}>
        <boxGeometry args={[6.8, 0.24, 1.9]} />
        <meshStandardMaterial
          color={mu < 0.35 ? '#38bdf8' : '#334155'}
          roughness={mu < 0.35 ? 0.12 : 0.9}
        />
      </mesh>

      {/* Crash Barrier at Right End */}
      <mesh position={[2.45, -0.1, 0]}>
        <boxGeometry args={[0.45, 1.35, 1.8]} />
        <meshStandardMaterial color="#f59e0b" />
      </mesh>

      {/* 3D Transit Test Pod + Honeycomb Crumple Nosecone */}
      <group ref={podRef} position={[-2.4, -0.25, 0]} scale={podScale}>
        <mesh>
          <boxGeometry args={[1.35, 0.72, 0.9]} />
          <meshStandardMaterial color="#ec4899" metalness={0.45} roughness={0.25} />
        </mesh>
        {/* Crumple Zone Nose */}
        <mesh ref={noseRef} position={[0.85, -0.08, 0]}>
          <boxGeometry args={[0.45, 0.5, 0.82]} />
          <meshStandardMaterial
            color={crumpleMs >= 180 ? '#34d399' : '#fbbf24'}
            emissive={crumpleMs >= 180 ? '#059669' : '#000000'}
            emissiveIntensity={0.4}
          />
        </mesh>
        {/* Velocity Vector Arrow */}
        <mesh position={[0, 0.65, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.14, 0.55 + (speed / 35) * 0.9, 12]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
      </group>

      <Text position={[0, -1.55, 0]} fontSize={0.21} color="#e2e8f0">
        Ft = Δ(mv) • Grip μ={mu.toFixed(2)} • Crumple Δt={crumpleMs} ms
      </Text>
    </group>
  );
};

// 10. LASER REFRACTION, TOTAL INTERNAL REFLECTION & EYE LENS OPTICS 3D SCENE
export const OpticsWaveScene: React.FC<SceneProps> = ({ params }) => {
  const iDeg = params.incidentAngle ?? 25;
  const n = params.refractiveIndex ?? 1.5;
  const lensD = params.lensPowerDioptre ?? 0;

  const { incPts, outPts, isTir } = useMemo(() => {
    const iRad = (iDeg * Math.PI) / 180;
    const len = 2.1;
    const inc: [number, number, number][] = [
      [-1.3 - Math.sin(iRad) * len, -Math.cos(iRad) * len, 0],
      [-1.3, 0, 0],
    ];
    const sinR = Math.sin(iRad) * n; // Ray inside denser medium hitting top flat interface -> air!
    if (sinR >= 1.0) {
      // Total Internal Reflection!
      return {
        incPts: inc,
        outPts: [
          [-1.3, 0, 0],
          [-1.3 + Math.sin(iRad) * len, -Math.cos(iRad) * len, 0],
        ] as [number, number, number][],
        isTir: true,
      };
    }
    const rRad = Math.asin(sinR);
    return {
      incPts: inc,
      outPts: [
        [-1.3, 0, 0],
        [-1.3 + Math.sin(rRad) * len, Math.cos(rRad) * len, 0],
      ] as [number, number, number][],
      isTir: false,
    };
  }, [iDeg, n]);

  // Right side: Myopic Eye Focal Point Shift with Spectacle Lens Power
  // Myopic eye naturally focuses at x = 2.05 instead of retina at x = 2.55; lensD around -3.0 shifts focal point to 2.55!
  const focalX = Math.min(2.9, Math.max(1.75, 2.08 - lensD * 0.145));

  return (
    <group>
      {/* Left: Semicircular Glass Prism & Laser Snell/TIR Bench */}
      <group>
        <mesh position={[-1.3, -0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.15, 1.15, 0.35, 32, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.38} roughness={0.1} />
        </mesh>
        <Line points={incPts} color="#f43f5e" lineWidth={3.5} />
        <Line points={outPts} color={isTir ? '#34d399' : '#fbbf24'} lineWidth={3.5} />
        <Text position={[-1.3, -1.9, 0]} fontSize={0.2} color="#bae6fd">
          {isTir ? 'Total Internal Reflection (i > c)!' : `Refraction (n=${n.toFixed(2)})`}
        </Text>
      </group>

      {/* Right: Corrective Lens + Human Eyeball Retina Focus */}
      <group>
        {/* Corrective Concave/Convex Lens */}
        <mesh position={[0.95, 0, 0]}>
          <cylinderGeometry
            args={[0.68, 0.68, lensD < 0 ? 0.12 : 0.24, 24]}
            // Rotate disc to face beam
          />
          <meshStandardMaterial color="#a5f3fc" transparent opacity={0.55} />
        </mesh>
        {/* Translucent Eyeball Sphere (Retina back wall at x = 2.55) */}
        <mesh position={[1.95, 0, 0]}>
          <sphereGeometry args={[0.62, 24, 24]} />
          <meshStandardMaterial color="#f8fafc" transparent opacity={0.32} />
        </mesh>
        {/* Converging Light Rays to Focal Spot */}
        <Line
          points={[
            [0.3, 0.35, 0],
            [0.95, 0.35, 0],
            [focalX, 0, 0],
          ]}
          color="#22d3ee"
          lineWidth={2.5}
        />
        <Line
          points={[
            [0.3, -0.35, 0],
            [0.95, -0.35, 0],
            [focalX, 0, 0],
          ]}
          color="#22d3ee"
          lineWidth={2.5}
        />
        <mesh position={[focalX, 0, 0]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial color={Math.abs(focalX - 2.52) < 0.18 ? '#34d399' : '#f43f5e'} />
        </mesh>
        <Text position={[1.85, -1.9, 0]} fontSize={0.2} color="#e2e8f0">
          Eye Retina Focus ({lensD.toFixed(1)} D)
        </Text>
      </group>
    </group>
  );
};

// 11. DC CIRCUITS, LDR POTENTIAL DIVIDER & GRID TRANSFORMER 3D SCENE
export const ElectromagnetismCircuitScene: React.FC<SceneProps> = ({ params }) => {
  const mode = Math.round(params.circuitMode ?? 0);
  const vIn = params.supplyVoltage ?? 12;
  const ratio = params.turnsRatio ?? 1.0;
  const lux = params.sensorLuxTemp ?? 50;

  const electronsRef = useRef<THREE.Group>(null);
  const fluxRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (electronsRef.current) {
      const sp = 0.25 + (vIn / 24) * 1.1;
      electronsRef.current.children.forEach((el, idx) => {
        const u = (t * sp + idx / 12) % 1;
        const angle = u * Math.PI * 2;
        el.position.set(Math.cos(angle) * 1.85, Math.sin(angle) * 1.05, 0);
      });
    }
    if (fluxRef.current) {
      const pulse = 0.92 + Math.sin(t * 6) * 0.08;
      fluxRef.current.scale.setScalar(pulse);
    }
  });

  if (mode === 2) {
    // 3D Laminated Soft-Iron Core Transformer & High-Voltage Grid Line
    const highLoss = ratio < 3.0;
    return (
      <group>
        {/* Soft Iron Square Core */}
        <mesh ref={fluxRef} position={[-0.7, 0, 0]}>
          <torusGeometry args={[1.05, 0.24, 16, 4]} />
          <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Primary Copper Coil (Left) */}
        <mesh position={[-1.45, 0, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 1.1, 18]} />
          <meshStandardMaterial color="#d97706" metalness={0.7} />
        </mesh>
        {/* Secondary Step-Up Copper Coil (Right - taller with higher turnsRatio!) */}
        <mesh position={[0.05, 0, 0]}>
          <cylinderGeometry args={[0.38, 0.38, 0.5 + (ratio / 10) * 1.3, 18]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.75} />
        </mesh>

        {/* Overhead Transmission Cable (glows wasteful red when low ratio, cool cyan when stepped up!) */}
        <Line
          points={[
            [0.35, 0.45, 0],
            [1.6, 0.2, 0],
            [2.75, 0.45, 0],
          ]}
          color={highLoss ? '#ef4444' : '#22d3ee'}
          lineWidth={4}
        />
        <Text position={[0.3, -1.75, 0]} fontSize={0.21} color={highLoss ? '#fca5a5' : '#67e8f9'}>
          {highLoss
            ? `Low Ratio (${ratio}x): Heavy P = I²R Cable Heating Loss!`
            : `Stepped Up (${ratio}x): Low Current -> Minimal I²R Loss!`}
        </Text>
      </group>
    );
  }

  // Modes 0 & 1: Live Electron Loop, Glowing Filament / Dusk LDR Streetlamp
  const lampOn = mode === 0 ? vIn > 3 : lux <= 25;
  const lampGlow = mode === 0 ? (vIn / 24) * 2.4 : lampOn ? 2.4 : 0.1;

  return (
    <group>
      {/* Conductive Loop */}
      <mesh scale={[1.85, 1.05, 1]}>
        <torusGeometry args={[1.0, 0.05, 12, 48]} />
        <meshStandardMaterial color="#475569" metalness={0.8} />
      </mesh>
      {/* Drifting Electrons */}
      <group ref={electronsRef}>
        {Array.from({ length: 12 }).map((_, i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.08, 10, 10]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>
        ))}
      </group>
      {/* Glowing Bulb / Streetlamp Load at Top */}
      <mesh position={[0, 1.15, 0]}>
        <sphereGeometry args={[0.42, 20, 20]} />
        <meshStandardMaterial
          color={lampOn ? '#fef08a' : '#64748b'}
          emissive="#facc15"
          emissiveIntensity={lampGlow}
        />
      </mesh>
      {/* LDR Sensor Disc in Mode 1 */}
      {mode === 1 && (
        <mesh position={[1.85, 0, 0]}>
          <cylinderGeometry args={[0.32, 0.32, 0.18, 20]} />
          <meshStandardMaterial color={lux <= 25 ? '#1e293b' : '#fde047'} />
        </mesh>
      )}
      <Text position={[0, -1.65, 0]} fontSize={0.21} color="#e2e8f0">
        {mode === 1
          ? `LDR Potential Divider (Ambient Lux ${lux}% -> Lamp ${lampOn ? 'ON' : 'OFF'})`
          : `Ohms Law & Filament Load (${vIn} V)`}
      </Text>
    </group>
  );
};

// 12. NUCLEAR RADIATION PENETRATION & COSMIC ORBITAL / SUPERNOVA 3D SCENE
export const NuclearSpaceScene: React.FC<SceneProps> = ({ params }) => {
  const src = Math.round(params.sourceType ?? 0);
  const shield = Math.round(params.shieldMaterial ?? 0);
  const orbR = params.orbitalRadiusAU ?? 1.0;
  const starMass = params.stellarMassSolar ?? 1.0;

  const planetRef = useRef<THREE.Mesh>(null);
  const cometRef = useRef<THREE.Mesh>(null);
  const raysRef = useRef<THREE.Group>(null);
  const novaRingRef = useRef<THREE.Mesh>(null);

  const stopped =
    (src === 0 && shield >= 1) || (src === 1 && shield >= 2) || (src === 2 && shield >= 3);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (planetRef.current) {
      const rScaled = 0.85 + (orbR / 8) * 1.9;
      const omega = (1.6 * Math.sqrt(starMass)) / Math.pow(Math.max(0.4, orbR), 1.2);
      planetRef.current.position.set(Math.cos(t * omega) * rScaled, 0, Math.sin(t * omega) * rScaled);
    }
    if (cometRef.current) {
      // Elliptical orbit faster near star (perihelion)
      const u = t * 0.9;
      cometRef.current.position.set(Math.cos(u) * 2.4 - 0.8, Math.sin(u) * 0.35, Math.sin(u) * 1.1);
    }
    if (novaRingRef.current) {
      const s = 1.2 + ((t * 0.6) % 1) * 1.4;
      novaRingRef.current.scale.setScalar(s);
    }
    if (raysRef.current) {
      raysRef.current.children.forEach((p, idx) => {
        const u = (t * 1.4 + idx * 0.16) % 1;
        const maxX = stopped ? 0.15 : 2.6;
        const x = -2.2 + u * (2.2 + maxX);
        // Magnetic deflection: alpha curves up slightly, beta curves down strongly, gamma straight!
        const deflect = x > -0.5 ? (src === 0 ? 0.18 : src === 1 ? -0.55 : 0) * (x + 0.5) : 0;
        p.position.set(x, deflect, 0);
      });
    }
  });

  if (src === 3) {
    // 3D Cosmic Observatory: Star Evolution + Habitable Orbit + Comet
    const isSupergiant = starMass >= 12;
    const starColor = isSupergiant ? '#ef4444' : starMass >= 4 ? '#60a5fa' : '#facc15';
    const starRadius = isSupergiant ? 0.82 : 0.45 + (starMass / 12) * 0.25;
    const rScaled = 0.85 + (orbR / 8) * 1.9;

    return (
      <group rotation={[0.42, 0, 0]}>
        {/* Central Star */}
        <mesh>
          <sphereGeometry args={[starRadius, 24, 24]} />
          <meshStandardMaterial color={starColor} emissive={starColor} emissiveIntensity={1.6} />
        </mesh>
        {/* Expanding Supernova Remnant Shell when >= 12 M☉ */}
        {isSupergiant && (
          <mesh ref={novaRingRef} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.95, 0.06, 12, 48]} />
            <meshBasicMaterial color="#c084fc" transparent opacity={0.65} />
          </mesh>
        )}
        {/* Planetary Orbit Path */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[rScaled, 0.015, 8, 64]} />
          <meshBasicMaterial color="#475569" />
        </mesh>
        <mesh ref={planetRef}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.4} />
        </mesh>
        {/* Elliptical Comet */}
        <mesh ref={cometRef}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshBasicMaterial color="#e0f2fe" />
        </mesh>
        <Text position={[0, -2.0, 0]} rotation={[-0.42, 0, 0]} fontSize={0.21} color="#fde68a">
          {isSupergiant
            ? `Red Supergiant (${starMass} M☉) -> Supernova Heavy Element Forge!`
            : `Orbital Radius r=${orbR.toFixed(1)} AU • Star ${starMass.toFixed(1)} M☉`}
        </Text>
      </group>
    );
  }

  // Nuclear Radiation Bench (α, β⁻, γ + Paper/Al/Lead Absorbers + Geiger Counter)
  const rayColor = src === 0 ? '#ef4444' : src === 1 ? '#38bdf8' : '#34d399';
  const shieldColors = ['transparent', '#f8fafc', '#94a3b8', '#334155'];

  return (
    <group>
      {/* Lead Collimator Source Box */}
      <mesh position={[-2.35, 0, 0]}>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color="#334155" metalness={0.7} />
      </mesh>

      {/* Absorber Sheet at x = 0.2 */}
      {shield > 0 && (
        <mesh position={[0.2, 0, 0]}>
          <boxGeometry args={[shield === 3 ? 0.45 : shield === 2 ? 0.16 : 0.04, 2.1, 1.5]} />
          <meshStandardMaterial color={shieldColors[shield]} roughness={0.4} metalness={shield >= 2 ? 0.7 : 0.1} />
        </mesh>
      )}

      {/* Geiger-Müller Detector Tube at Right */}
      <mesh position={[2.55, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.35, 0.35, 0.8, 18]} />
        <meshStandardMaterial
          color="#1e293b"
          emissive={stopped ? '#000000' : '#22c55e'}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Streaming α / β⁻ / γ Particles */}
      <group ref={raysRef}>
        {Array.from({ length: 8 }).map((_, idx) => (
          <mesh key={idx}>
            <sphereGeometry args={[src === 0 ? 0.12 : 0.075, 10, 10]} />
            <meshBasicMaterial color={rayColor} />
          </mesh>
        ))}
      </group>

      <Text position={[0, -1.65, 0]} fontSize={0.21} color="#e2e8f0">
        {src === 0 ? 'Alpha (4/2 He)' : src === 1 ? 'Beta-Minus (e-)' : 'Gamma Tracer (γ)'} •{' '}
        {stopped ? 'Absorbed by Shield' : 'Detected by GM Tube!'}
      </Text>
    </group>
  );
};
