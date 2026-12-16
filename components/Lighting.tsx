'use client';

import { useLayoutEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { GATE_ORIGIN, Phase, ROOM_ORIGIN } from '@/lib/transit';
import { SUN_DIRECTION } from './Sky';

/** Brightness of the sun, the sky's fill light and reflections in each place */
const LEVELS: Record<Phase, { sun: number, fill: number, reflections: number }> = {
  space: { sun: 4.2, fill: 1.5, reflections: 2 },
  gate: { sun: 3, fill: 1.2, reflections: 2 },
  room: { sun: 0, fill: 1.1, reflections: 1.6 }
};

/**
 * One sun for the whole galaxy, as in real space, plus two lamps that are moved to wherever the
 * visitor is. The number of lights never changes, since that would recompile every material.
 */
export default function Lighting({ phase, color }: { phase: Phase, color: string }) {
  const get = useThree((state) => state.get);
  const key = useRef<THREE.PointLight>(null!);
  const accent = useRef<THREE.PointLight>(null!);
  const { sun, fill, reflections } = LEVELS[phase];

  useLayoutEffect(() => {
    get().scene.environmentIntensity = reflections;
    if (phase === 'room') {
      key.current.position.set(0, 6.6, -0.5).add(ROOM_ORIGIN);
      key.current.intensity = 150;
      key.current.color.set('#eaf2ff');
      accent.current.position.set(0, 3.6, -3.2).add(ROOM_ORIGIN);
      accent.current.intensity = 26;
      accent.current.color.set(color);
    } else if (phase === 'gate') {
      // Light spilling out of the doorway
      key.current.position.set(0, 1, 5).add(GATE_ORIGIN);
      key.current.intensity = 130;
      key.current.color.set(color);
      accent.current.position.set(0, -5, 9).add(GATE_ORIGIN);
      accent.current.intensity = 45;
      accent.current.color.set(color);
    } else {
      key.current.intensity = 0;
      accent.current.intensity = 0;
    }
  }, [get, phase, color, reflections]);

  return (
    <>
      <directionalLight position={SUN_DIRECTION.clone().multiplyScalar(100)} intensity={sun} color="#fff0da" />
      <hemisphereLight args={['#8fa9cc', '#3a4357', fill]} />
      <pointLight ref={key} distance={40} />
      <pointLight ref={accent} distance={30} />
    </>
  );
}
