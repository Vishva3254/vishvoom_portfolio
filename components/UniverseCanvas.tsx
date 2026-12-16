'use client';

import { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { Bloom, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import { planets } from '@/data/portfolio';
import {
  GATE_ORIGIN, GATE_START_Z, Phase, ROOM_CAMERA, ROOM_ORIGIN, keepCameraOutside, transit
} from '@/lib/transit';
import Asteroids from './Asteroids';
import ControlRoom from './ControlRoom';
import Lighting from './Lighting';
import Planet from './Planet';
import PlanetGate from './PlanetGate';
import RobotAvatar from './RobotAvatar';
import Sky from './Sky';
import SpaceDust from './SpaceDust';
import Stars from './Stars';

export default function UniverseCanvas({
  selectedPlanet,
  phase,
  onEnterRoom,
  onGateReady,
  onSelectPlanet,
  isStarted,
  isIntro,
  isChatOpen
}: {
  selectedPlanet: string | null,
  phase: Phase,
  onEnterRoom: () => void,
  onGateReady: () => void,
  onSelectPlanet: (id: string) => void,
  isStarted: boolean,
  isIntro: boolean,
  isChatOpen: boolean
}) {
  const planet = planets.find((p) => p.id === selectedPlanet);

  // Warm the browser cache with every gate, one at a time, so distant planets open promptly too.
  // FileLoader is what the models load through: it shares a request already under way for a file.
  useEffect(() => {
    // Not on phones, where it could be mobile data: there each gate is fetched as its planet gets close
    if (!isStarted || window.matchMedia('(pointer: coarse)').matches) return;
    let cancelled = false;
    (async () => {
      const loader = new THREE.FileLoader();
      loader.setResponseType('arraybuffer');
      for (const { gate } of planets) {
        if (cancelled) return;
        // Optional work: a gate that fails here is fetched again when it is opened
        await loader.loadAsync(gate.modelPath).catch(() => undefined);
      }
    })();
    return () => { cancelled = true; };
  }, [isStarted]);

  return (
    <div className="fixed inset-0 z-0 bg-black">
      <Canvas dpr={[1, 1.5]} gl={{ antialias: false, powerPreference: 'high-performance' }}>
        <PerspectiveCamera makeDefault position={[0, 20, 46]} fov={75} />
        {/* Distant things sink into the dark, which gives the galaxy depth */}
        <fog attach="fog" args={['#04070d', 90, 420]} />

        <Sky />
        <Lighting phase={phase} color={planet?.color ?? '#00f2ff'} />
        <Stars />
        <SpaceDust />
        <Asteroids />

        {planets.map((p, i) => (
          <Planet key={p.id} data={p} index={i} onSelect={onSelectPlanet} />
        ))}

        {phase === 'gate' && planet && <PlanetGate key={planet.id} planet={planet} onReady={onGateReady} />}
        {phase === 'room' && planet && <ControlRoom planet={planet} />}

        <RobotAvatar
          phase={phase}
          isStarted={isStarted}
          isIntro={isIntro}
          isChatMode={isChatOpen}
          selectedPlanet={selectedPlanet}
          onEnterRoom={onEnterRoom}
          onSelectPlanet={onSelectPlanet}
        />

        <CameraHandler phase={phase} isParked={isIntro || isChatOpen} />

        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.55} luminanceThreshold={0.95} luminanceSmoothing={0.3} radius={0.7} />
          <Vignette offset={0.25} darkness={0.55} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

const FOLLOW_OFFSET = new THREE.Vector3(0, 4, 12);
/** Further back on upright phones, where the view is narrow */
const FOLLOW_OFFSET_PORTRAIT = new THREE.Vector3(0, 6, 19);
const LOOK_AHEAD = new THREE.Vector3(0, 0, -10);
const PARKED_POSITION = new THREE.Vector3(0, 5, 46);
const PARKED_LOOK_AT = new THREE.Vector3(0, 5, 0);
const UP = new THREE.Vector3(0, 1, 0);
const ROOM_DOLLY_SECONDS = 1.2;

function CameraHandler({ phase, isParked }: { phase: Phase, isParked: boolean }) {
  const { camera, scene } = useThree();
  const lookAt = useRef(new THREE.Vector3());
  const lastPhase = useRef<Phase>('space');
  const roomClock = useRef(0);

  useFrame(({ size }, delta) => {
    const robot = scene.getObjectByName('robot');
    if (!robot) return;
    const dt = Math.min(delta, 0.1);
    // A new place starts with a cut behind the blink; everything else is a smooth glide
    const cut = lastPhase.current !== phase;
    lastPhase.current = phase;

    if (phase === 'room') {
      // Ease forward to the viewing spot; the screen is sized for where this ends
      roomClock.current = cut ? 0 : Math.min(roomClock.current + dt, ROOM_DOLLY_SECONDS);
      const remaining = Math.pow(1 - roomClock.current / ROOM_DOLLY_SECONDS, 3);
      camera.position.copy(ROOM_ORIGIN).add(ROOM_CAMERA);
      camera.position.setZ(camera.position.z + remaining * 2);
      camera.rotation.set(0, 0, 0);
      return;
    }

    if (phase === 'gate') {
      // Trail the ship through the doorway, closing in as it speeds up
      const z = robot.position.z;
      const progress = THREE.MathUtils.clamp(1 - z / GATE_START_Z, 0, 1);
      const trail = THREE.MathUtils.lerp(9, 7, progress);
      const height = THREE.MathUtils.lerp(2.6, 1.2, progress);
      const target = new THREE.Vector3(0, height, z + trail).add(GATE_ORIGIN);
      camera.position.lerp(target, cut ? 1 : 1 - Math.exp(-9 * dt));
      camera.lookAt(GATE_ORIGIN);
      return;
    }

    if (isParked) {
      camera.position.lerp(PARKED_POSITION, cut ? 1 : 1 - Math.exp(-3 * dt));
      lookAt.current.copy(PARKED_LOOK_AT);
      camera.lookAt(lookAt.current);
      return;
    }

    // Follow behind the ship, looking slightly ahead of it
    const offset = size.height > size.width ? FOLLOW_OFFSET_PORTRAIT : FOLLOW_OFFSET;
    const behind = offset.clone().applyAxisAngle(UP, transit.heading).add(robot.position);
    const ahead = LOOK_AHEAD.clone().applyAxisAngle(UP, transit.heading).add(robot.position);
    const follow = cut ? 1 : 1 - Math.exp(-5 * dt);
    camera.position.lerp(behind, follow);
    keepCameraOutside(camera.position);
    lookAt.current.lerp(ahead, follow);
    camera.lookAt(lookAt.current);
  });

  return null;
}
