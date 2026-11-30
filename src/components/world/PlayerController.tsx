import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { getIslandHeight } from './terrainMath';
import { DISTRICT_QUESTS } from '../../data/quests/districtQuests';
import { playerTransformRef, useGameStore } from '../../store/gameStore';

export const PlayerController: React.FC = () => {
  const { camera, gl } = useThree();
  const avatarGroupRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const yawRef = useRef<number>(Math.PI); // Camera horizontal orbit angle
  const pitchRef = useRef<number>(0.36);  // Camera vertical pitch
  const zoomDistRef = useRef<number>(9.5);
  const velocityYRef = useRef<number>(0);
  const groundedRef = useRef<boolean>(true);
  const draggingRef = useRef<boolean>(false);

  const viewMode = useGameStore((s) => s.viewMode);
  const cameraFirstPerson = useGameStore((s) => s.cameraFirstPerson);
  const teleportTarget = useGameStore((s) => s.teleportTarget);
  const clearTeleport = useGameStore((s) => s.clearTeleport);
  const setNearbyDistrict = useGameStore((s) => s.setNearbyDistrict);
  const openDistrictQuest = useGameStore((s) => s.openDistrictQuest);

  // Handle Fast-Travel District Teleport
  useEffect(() => {
    if (teleportTarget) {
      const [tx, , tz] = teleportTarget;
      const ty = Math.max(0.5, getIslandHeight(tx, tz + 3.8));
      playerTransformRef.position = [tx, ty, tz + 3.8];
      yawRef.current = Math.PI;
      velocityYRef.current = 0;
      clearTeleport();
    }
  }, [teleportTarget, clearTeleport]);

  // Keyboard + Pointer Orbit Controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }

      const isInteractiveControl =
        target instanceof HTMLButtonElement || target instanceof HTMLAnchorElement;
      const code = e.code;

      // Preserve standard Enter/Space activation on focused HUD buttons without triggering jump or quest capture
      if (isInteractiveControl && (code === 'Space' || code === 'Enter')) {
        return;
      }

      keysRef.current[code] = true;

      if (code === 'KeyF' && useGameStore.getState().viewMode === 'island') {
        const nearId = useGameStore.getState().nearbyDistrictId;
        if (nearId) {
          const q = DISTRICT_QUESTS.find((d) => d.districtId === nearId);
          if (q) openDistrictQuest(nearId, q.id);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 0 || e.button === 2) {
        draggingRef.current = true;
      }
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      yawRef.current -= e.movementX * 0.0055;
      pitchRef.current = Math.max(0.06, Math.min(1.15, pitchRef.current + e.movementY * 0.0045));
    };
    const onWheel = (e: WheelEvent) => {
      zoomDistRef.current = Math.max(3.2, Math.min(24, zoomDistRef.current + e.deltaY * 0.01));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('wheel', onWheel, { passive: true });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl, openDistrictQuest]);

  useFrame(({ clock }, rawDelta) => {
    if (viewMode !== 'island') return;
    const dt = Math.min(rawDelta, 0.05);
    const keys = keysRef.current;

    // Q / E keyboard camera orbit support for trackpad comfort
    if (keys['KeyQ']) yawRef.current += 1.8 * dt;
    if (keys['KeyE']) yawRef.current -= 1.8 * dt;

    let forwardInput = 0;
    let rightInput = 0;
    if (keys['KeyW'] || keys['ArrowUp']) forwardInput += 1;
    if (keys['KeyS'] || keys['ArrowDown']) forwardInput -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) rightInput += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) rightInput -= 1;

    const isSprinting = keys['ShiftLeft'] || keys['ShiftRight'];
    const moveSpeed = isSprinting ? 14.5 : 8.8;

    let [px, py, pz] = playerTransformRef.position;

    if (forwardInput !== 0 || rightInput !== 0) {
      const len = Math.hypot(forwardInput, rightInput);
      const nf = forwardInput / len;
      const nr = rightInput / len;

      // Camera forward projected onto XZ plane
      const camForwardX = -Math.sin(yawRef.current);
      const camForwardZ = -Math.cos(yawRef.current);
      const camRightX = Math.cos(yawRef.current);
      const camRightZ = -Math.sin(yawRef.current);

      const moveX = camForwardX * nf + camRightX * nr;
      const moveZ = camForwardZ * nf + camRightZ * nr;

      const nextX = px + moveX * moveSpeed * dt;
      const nextZ = pz + moveZ * moveSpeed * dt;

      // Keep scientist inside island + shallow wading perimeter
      const nextGround = getIslandHeight(nextX, nextZ);
      if (nextGround > -0.35 && Math.hypot(nextX, nextZ) < 43) {
        px = nextX;
        pz = nextZ;
      }

      playerTransformRef.rotationY = Math.atan2(moveX, moveZ);
      playerTransformRef.speed = moveSpeed;
    } else {
      playerTransformRef.speed = 0;
    }

    // Jump & Gravity (g = 9.8 m/s² x2 game feel)
    const groundY = Math.max(0.15, getIslandHeight(px, pz));
    if (keys['Space'] && groundedRef.current) {
      velocityYRef.current = 8.2;
      groundedRef.current = false;
    }

    velocityYRef.current -= 19.6 * dt;
    py += velocityYRef.current * dt;
    if (py <= groundY) {
      py = groundY;
      velocityYRef.current = 0;
      groundedRef.current = true;
    }

    playerTransformRef.position = [px, py, pz];

    // Update 3D Avatar transform & leg stride
    if (avatarGroupRef.current) {
      avatarGroupRef.current.position.set(px, py, pz);
      avatarGroupRef.current.rotation.y = playerTransformRef.rotationY;
      avatarGroupRef.current.visible = !cameraFirstPerson;
    }
    const t = clock.getElapsedTime();
    const stride = playerTransformRef.speed > 0.1 ? Math.sin(t * (isSprinting ? 14 : 9)) * 0.55 : 0;
    if (leftLegRef.current) leftLegRef.current.rotation.x = stride;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -stride;

    // Smooth Camera Follow (First-Person vs Third-Person Orbit)
    if (cameraFirstPerson) {
      camera.position.set(px, py + 1.75, pz);
      const lookX = px - Math.sin(yawRef.current) * Math.cos(pitchRef.current - 0.35) * 10;
      const lookY = py + 1.75 - Math.sin(pitchRef.current - 0.35) * 8;
      const lookZ = pz - Math.cos(yawRef.current) * Math.cos(pitchRef.current - 0.35) * 10;
      camera.lookAt(lookX, lookY, lookZ);
    } else {
      const dist = zoomDistRef.current;
      const targetCamX = px + Math.sin(yawRef.current) * Math.cos(pitchRef.current) * dist;
      const targetCamZ = pz + Math.cos(yawRef.current) * Math.cos(pitchRef.current) * dist;
      const minGroundCamY = getIslandHeight(targetCamX, targetCamZ) + 1.2;
      const targetCamY = Math.max(minGroundCamY, py + 1.6 + Math.sin(pitchRef.current) * dist);

      camera.position.lerp(new THREE.Vector3(targetCamX, targetCamY, targetCamZ), 0.16);
      camera.lookAt(px, py + 1.45, pz);
    }

    // Check District Quest Proximity
    let closestDistrict: (typeof DISTRICT_QUESTS)[number]['districtId'] | null = null;
    let bestDist = 6.2;
    for (const q of DISTRICT_QUESTS) {
      const d = Math.hypot(px - q.worldPosition[0], pz - q.worldPosition[2]);
      if (d < bestDist) {
        bestDist = d;
        closestDistrict = q.districtId;
      }
    }
    setNearbyDistrict(closestDistrict);
  });

  return (
    <group ref={avatarGroupRef} position={[0, 2.2, 18]}>
      {/* Legs */}
      <mesh ref={leftLegRef} position={[-0.16, 0.42, 0]} castShadow>
        <capsuleGeometry args={[0.11, 0.5, 6, 10]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh ref={rightLegRef} position={[0.16, 0.42, 0]} castShadow>
        <capsuleGeometry args={[0.11, 0.5, 6, 10]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      {/* Crisp White Scientist Lab Coat Torso */}
      <mesh position={[0, 1.08, 0]} castShadow>
        <capsuleGeometry args={[0.28, 0.62, 8, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      {/* Glowing Cyan Tri-Lens Field Pack on Back */}
      <mesh position={[0, 1.12, -0.26]} castShadow>
        <boxGeometry args={[0.36, 0.46, 0.2]} />
        <meshStandardMaterial color="#0f172a" metalness={0.7} />
      </mesh>
      <mesh position={[0, 1.15, -0.37]}>
        <circleGeometry args={[0.11, 16]} />
        <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} />
      </mesh>
      {/* Head + Visor */}
      <mesh position={[0, 1.72, 0]} castShadow>
        <sphereGeometry args={[0.25, 16, 16]} />
        <meshStandardMaterial color="#fde68a" />
      </mesh>
      <mesh position={[0, 1.74, 0.21]}>
        <boxGeometry args={[0.32, 0.11, 0.1]} />
        <meshStandardMaterial color="#06b6d4" emissive="#22d3ee" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
};
