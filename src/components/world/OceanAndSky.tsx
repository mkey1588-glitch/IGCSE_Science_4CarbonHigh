import React, { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import { getIslandHeight, getTerrainColor } from './terrainMath';
import { useGameStore } from '../../store/gameStore';

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    float wave1 = sin(worldPosition.x * 0.22 + uTime * 1.35) * cos(worldPosition.z * 0.18 + uTime * 1.05) * 0.18;
    float wave2 = sin(worldPosition.x * 0.55 - uTime * 1.9 + worldPosition.z * 0.42) * 0.07;
    float elev = wave1 + wave2;
    worldPosition.y += elev;
    vElevation = elev;
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uDayFactor;
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vWorldPos;

  void main() {
    float distFromCenter = length(vWorldPos.xz);
    float shoreFoam = smoothstep(46.0, 31.0, distFromCenter);

    vec3 deepColor = mix(vec3(0.02, 0.08, 0.18), vec3(0.03, 0.26, 0.46), uDayFactor);
    vec3 shallowColor = mix(vec3(0.05, 0.20, 0.32), vec3(0.08, 0.64, 0.74), uDayFactor);
    vec3 baseWater = mix(deepColor, shallowColor, shoreFoam);

    // Crest shimmer + subtle shoreline foam ripples
    float foamLine = sin(distFromCenter * 1.6 - uTime * 2.4) * 0.5 + 0.5;
    float crest = smoothstep(0.08, 0.24, vElevation) * 0.28 + shoreFoam * pow(foamLine, 5.0) * 0.35;
    vec3 finalColor = mix(baseWater, vec3(0.88, 0.97, 1.0), clamp(crest, 0.0, 0.75));

    gl_FragColor = vec4(finalColor, 0.91);
  }
`;

export const IslandTerrainMesh: React.FC = React.memo(() => {
  const geometry = useMemo(() => {
    const size = 110;
    const segments = 128;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getIslandHeight(x, z);
      pos.setY(i, y);

      const [r, g, b] = getTerrainColor(y, z);
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial vertexColors roughness={0.86} metalness={0.04} />
    </mesh>
  );
});

export const OceanAndSky: React.FC = () => {
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const matRef = useRef<THREE.ShaderMaterial>(null);

  // Compute solar elevation angle from 0..24 hour clock (noon = highest sun)
  const sunAngle = ((timeOfDay - 6) / 24) * Math.PI * 2;
  const sunY = Math.sin(sunAngle) * 65;
  const sunX = Math.cos(sunAngle) * 75;
  const sunZ = 28;
  const dayFactor = Math.max(0.08, Math.min(1, (Math.sin(sunAngle) + 0.25) / 1.15));
  const isNight = sunY < 2;

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uDayFactor: { value: 1 },
    }),
    []
  );

  useFrame(({ clock }) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = clock.getElapsedTime();
      matRef.current.uniforms.uDayFactor.value = dayFactor;
    }
  });

  const sunColor = sunY < 10 && sunY > -6 ? '#fb923c' : isNight ? '#60a5fa' : '#fffbeb';
  const fogColor = isNight ? '#070e20' : sunY < 10 ? '#312e54' : '#bae6fd';

  return (
    <>
      <color attach="background" args={[fogColor]} />
      <fog attach="fog" args={[fogColor, 58, 155]} />

      <ambientLight intensity={0.35 + dayFactor * 0.45} color={isNight ? '#93c5fd' : '#f8fafc'} />
      <hemisphereLight
        args={[isNight ? '#1e3a8a' : '#e0f2fe', '#14532d', 0.35 + dayFactor * 0.4]}
      />
      <directionalLight
        position={[sunX, Math.max(12, Math.abs(sunY) + 8), sunZ]}
        intensity={isNight ? 0.35 : 1.55 * dayFactor + 0.3}
        color={sunColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={5}
        shadow-camera-far={160}
      />

      {!isNight ? (
        <Sky
          distance={450000}
          sunPosition={[sunX, Math.max(1.5, sunY), sunZ]}
          inclination={0.49}
          azimuth={0.25}
          turbidity={6}
          rayleigh={sunY < 12 ? 3.2 : 1.4}
        />
      ) : (
        <Stars radius={120} depth={50} count={3500} factor={4} saturation={0.4} fade speed={0.8} />
      )}

      {/* Animated GLSL Ocean Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.15, 0]}>
        <planeGeometry args={[280, 280, 96, 96]} />
        <shaderMaterial
          ref={matRef}
          vertexShader={OCEAN_VERTEX_SHADER}
          fragmentShader={OCEAN_FRAGMENT_SHADER}
          uniforms={uniforms}
          transparent
        />
      </mesh>

      {/* Deep seabed floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, 0]}>
        <planeGeometry args={[280, 280]} />
        <meshStandardMaterial color="#082f49" roughness={1} />
      </mesh>
    </>
  );
};
