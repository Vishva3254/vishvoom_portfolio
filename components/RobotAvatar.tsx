'use client';

import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { planets } from '@/data/portfolio';
import { pilot } from '@/lib/pilot';
import { prepareModel } from '@/lib/surface';
import { glowTexture } from '@/lib/textures';
import {
  GATE_ORIGIN, GATE_SCALE, GATE_START_Z, Phase, ROOM_ORIGIN, SIDE_Z,
  keepShipInBounds, nearestPlanet, planExit, roomLayout, transit
} from '@/lib/transit';
import ModelBoundary from './ModelBoundary';

const ROBOT_MODEL = '/elements/robot.glb';

/** Flight, in units and radians per second so it feels the same at any frame rate */
const MAX_SPEED = 46;
const REVERSE_SPEED = 20;
const TURN_RATE = 1.7;
const INTERACT_DISTANCE = 48;

const GATE_PAUSE_SECONDS = 0.35;
const GATE_FLIGHT_SECONDS = 1.7;
/** Last resort on a stalled connection: enter even though the gate model has not arrived */
const MAX_GATE_WAIT = 45;
const ROOM_ENTRY_SECONDS = 1.4;

const UP = new THREE.Vector3(0, 1, 0);
const PARKED = new THREE.Vector3(0, 0, 26);

const smooth = (t: number) => t * t * (3 - 2 * t);
/** Share of the remaining distance to cover this frame, independent of frame rate */
const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const wrapAngle = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

function RobotModel() {
  const { scene } = useGLTF(ROBOT_MODEL);
  const model = useMemo(() => {
    prepareModel(scene);
    return scene;
  }, [scene]);

  // Rotated PI/2 to align its native face model away from the camera during flight
  return <primitive object={model} scale={2.2} rotation={[0, Math.PI / 2, 0]} />;
}

export default function RobotAvatar({
  isIntro,
  isChatMode,
  isStarted,
  phase,
  selectedPlanet,
  onEnterRoom,
  onSelectPlanet
}: {
  isIntro: boolean;
  isChatMode: boolean;
  isStarted: boolean;
  phase: Phase;
  selectedPlanet: string | null;
  onEnterRoom: () => void;
  onSelectPlanet: (id: string) => void;
}) {
  const group = useRef<THREE.Group>(null!);
  const ship = useRef<THREE.Group>(null!);
  const flame = useRef<THREE.Mesh>(null!);
  const flare = useRef<THREE.Sprite>(null!);

  const keys = useRef(new Set<string>());
  const speed = useRef(0);
  const turn = useRef(0);
  const introProgress = useRef(0);
  const facingForward = useRef(true);
  const lastPhase = useRef<Phase>('space');
  const clock = useRef(0);
  const waited = useRef(0);
  const entered = useRef(false);
  const nearestId = useRef<string | null>(null);

  useEffect(() => {
    const held = keys.current;
    const canFly = phase === 'space' && isStarted && !isIntro && !isChatMode;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!canFly) return;
      held.add(e.code);
      if (e.code === 'Space' && !e.repeat) {
        const { planet, distance } = nearestPlanet(group.current.position);
        if (distance < INTERACT_DISTANCE) onSelectPlanet(planet.id);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => held.delete(e.code);
    // A key released outside the window never reports it
    const release = () => held.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', release);
    return () => {
      release();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', release);
    };
  }, [isChatMode, isIntro, isStarted, phase, onSelectPlanet]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const { position, rotation, scale } = group.current;

    const setThrust = (thrust: number) => {
      const flicker = 0.88 + Math.sin(t * 47) * 0.07 + Math.sin(t * 83) * 0.05;
      flame.current.visible = flare.current.visible = thrust > 0.02;
      flame.current.scale.set(0.75 + thrust * 0.25, thrust * flicker, 0.75 + thrust * 0.25);
      flame.current.position.z = 0.85 + thrust * flicker;
      flare.current.scale.setScalar(thrust * 2.4 * flicker);
    };

    const pose = (roll: number, pitch: number) => {
      ship.current.rotation.z += (roll - ship.current.rotation.z) * damp(6, dt);
      ship.current.rotation.x += (pitch - ship.current.rotation.x) * damp(6, dt);
    };

    if (lastPhase.current !== phase) {
      const planet = planets.find((p) => p.id === selectedPlanet);
      if (phase === 'gate' && planet) planExit(planet, position);
      if (phase === 'space') {
        // Back out in front of the planet, facing the galaxy
        position.copy(transit.exit);
        rotation.y = transit.heading = transit.exitYaw;
        scale.setScalar(1);
        facingForward.current = true;
      }
      clock.current = 0;
      waited.current = 0;
      entered.current = false;
      speed.current = 0;
      turn.current = 0;
      lastPhase.current = phase;
    }

    if (phase === 'gate') {
      waited.current += dt;
      if (transit.gateReady || waited.current > MAX_GATE_WAIT) clock.current += dt;
      const p = THREE.MathUtils.clamp((clock.current - GATE_PAUSE_SECONDS) / GATE_FLIGHT_SECONDS, 0, 1);
      const planet = planets.find((item) => item.id === selectedPlanet);
      // Finish just behind the swirl, so the ship is swallowed by it
      const door = (planet?.gate.doorDepth ?? 0) * GATE_SCALE - 1.2;

      position.set(0, Math.sin(t * 2) * 0.15 * (1 - p), THREE.MathUtils.lerp(GATE_START_Z, door, p * p * (1.6 - 0.6 * p))).add(GATE_ORIGIN);
      rotation.y = 0;
      scale.setScalar(1);
      ship.current.position.y = 0;
      pose(0, -0.22 * Math.min(p * 4, 1));
      setThrust(Math.min(0.25 + p * 2, 1));

      if (p >= 1 && !entered.current) {
        entered.current = true;
        onEnterRoom();
      }
      return;
    }

    if (phase === 'room') {
      clock.current += dt;
      const p = smooth(Math.min(clock.current / ROOM_ENTRY_SECONDS, 1));
      const { portrait, sideX } = roomLayout(state.size.width, state.size.height);
      // Flies in past the viewer, then turns round beside the screen (below it on phones)
      const x = portrait ? 0 : sideX;
      const y = portrait ? 1.25 : 2.6;
      position.set(x * p, y + Math.sin(t * 1.6) * 0.06, THREE.MathUtils.lerp(3, SIDE_Z, p)).add(ROOM_ORIGIN);
      rotation.y = Math.PI * smooth(THREE.MathUtils.clamp(p * 2 - 1, 0, 1)) + (portrait ? 0 : -0.4 * p) + Math.sin(t * 0.7) * 0.05;
      scale.setScalar(portrait ? 0.35 : 0.6);
      ship.current.position.y = 0;
      pose(Math.sin(t * 0.9) * 0.03, 0);
      setThrust(0);
      return;
    }

    if (isIntro) {
      introProgress.current = Math.min(introProgress.current + dt * 0.5, 1);
      position.copy(PARKED).setY(-10 + smooth(introProgress.current) * 10);
      scale.setScalar(3);
      rotation.y = Math.PI + Math.sin(t) * 0.2;
      facingForward.current = false;
      setThrust(0);
      return;
    }

    if (isChatMode) {
      position.lerp(PARKED, damp(3, dt));
      rotation.y += wrapAngle(Math.PI + Math.sin(t) * 0.2 - rotation.y) * damp(3, dt);
      scale.lerp(new THREE.Vector3(3, 3, 3), damp(3, dt));
      facingForward.current = false;
      speed.current = 0;
      pose(0, 0);
      setThrust(0);
      return;
    }

    // Turn back to the flight heading after the intro or a chat
    if (!facingForward.current) {
      const remaining = wrapAngle(-rotation.y);
      rotation.y += remaining * damp(6, dt);
      if (Math.abs(remaining) < 0.02) {
        rotation.y = 0;
        facingForward.current = true;
      }
    }
    scale.lerp(new THREE.Vector3(1, 1, 1), damp(3, dt));

    // Fetch the closest planet's gate ahead of time so it can appear at once
    if (isStarted) {
      const { planet, distance } = nearestPlanet(position);
      pilot.inRange = distance < INTERACT_DISTANCE ? planet.id : null;
      if (nearestId.current !== planet.id) {
        nearestId.current = planet.id;
        useGLTF.preload(planet.gate.modelPath);
      }
    }

    const pressed = (...codes: string[]) => codes.some((code) => keys.current.has(code));
    const axis = (value: number) => THREE.MathUtils.clamp(value, -1, 1);
    const throttle = axis(pilot.throttle + Number(pressed('KeyW', 'ArrowUp')) - Number(pressed('KeyS', 'ArrowDown')));
    const steer = axis(pilot.steer + Number(pressed('KeyA', 'ArrowLeft')) - Number(pressed('KeyD', 'ArrowRight')));

    // Ease into speed and turns, and glide to rest when the keys are released
    const targetSpeed = throttle * (throttle > 0 ? MAX_SPEED : REVERSE_SPEED);
    speed.current += (targetSpeed - speed.current) * damp(throttle ? 2.6 : 1.5, dt);
    turn.current += (steer * TURN_RATE - turn.current) * damp(7, dt);
    rotation.y += turn.current * dt;

    const before = position.clone();
    const heading = new THREE.Vector3(0, 0, -1).applyAxisAngle(UP, rotation.y);
    position.addScaledVector(heading, speed.current * dt).setY(0);
    // Slide along anything solid and lose the speed that went into it
    if (keepShipInBounds(position) && dt > 0) {
      const progress = position.clone().sub(before).dot(heading) / dt;
      speed.current += (progress - speed.current) * damp(8, dt);
    }

    // While it turns round after the intro or a chat, the camera already waits behind the final heading
    transit.heading = facingForward.current ? rotation.y : 0;

    const pace = speed.current / MAX_SPEED;
    pose((turn.current / TURN_RATE) * 0.6, -pace * 0.26);
    ship.current.position.y = Math.sin(t * 1.7) * 0.18;
    setThrust(THREE.MathUtils.clamp(pace, 0, 1));
  });

  return (
    <group ref={group} name="robot">
      <group ref={ship}>
        <ModelBoundary url={ROBOT_MODEL}>
          <RobotModel />
        </ModelBoundary>

        {/* Engine exhaust */}
        <mesh ref={flame} position={[0, -0.6, 1.5]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <coneGeometry args={[0.3, 2, 20, 1, true]} />
          <meshBasicMaterial color="#7fdcff" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <sprite ref={flare} position={[0, -0.6, 0.95]} visible={false}>
          <spriteMaterial map={glowTexture()} color="#9fe4ff" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>
    </group>
  );
}
