import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import { IslandTerrainMesh, OceanAndSky } from './OceanAndSky';
import { DistrictBuildings } from './DistrictBuildings';
import { PlayerController } from './PlayerController';

export const IslandCanvas: React.FC = () => {
  return (
    <div className="fixed inset-0 z-0 h-screen w-screen">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 52, near: 0.2, far: 300, position: [0, 8, 28] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <OceanAndSky />
          <IslandTerrainMesh />
          <DistrictBuildings />
          <PlayerController />
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={0.45}
              luminanceThreshold={0.78}
              luminanceSmoothing={0.25}
              mipmapBlur
            />
          </EffectComposer>
        </Suspense>
      </Canvas>
    </div>
  );
};
