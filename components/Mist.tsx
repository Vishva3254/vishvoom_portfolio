'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { glowTexture, mistTexture } from '@/lib/textures';

const PUFFS = 7;
const ignoreRaycast = () => null;

/** Drifting haze that settles around something floating, with a faint halo of its light behind. */
export default function Mist({ color, radius, height, size, seed }: {
  color: string,
  radius: number,
  height: number,
  size: number,
  seed: number
}) {
  const group = useRef<THREE.Group>(null!);

  const puffs = useMemo(() => {
    const tone = new THREE.Color('#9fb2c8').lerp(new THREE.Color(color), 0.35);
    return Array.from({ length: PUFFS }, (_, i) => {
      const wobble = Math.abs(Math.sin(seed * 12.9898 + i * 78.233));
      const angle = (i / PUFFS) * Math.PI * 2 + seed;
      const reach = radius * (0.75 + wobble * 0.45);
      return {
        position: [Math.cos(angle) * reach, height + (wobble - 0.5) * size * 0.45, Math.sin(angle) * reach] as [number, number, number],
        scale: size * (0.75 + wobble * 0.6),
        rotation: wobble * 6,
        turn: (wobble - 0.5) * 0.05,
        tone
      };
    });
  }, [color, radius, height, size, seed]);

  useFrame((_, delta) => {
    group.current.rotation.y += delta * 0.015;
    group.current.children.forEach((child, i) => {
      (child as THREE.Sprite).material.rotation += puffs[i].turn * delta;
    });
  });

  return (
    <>
      <sprite scale={radius * 5.2} raycast={ignoreRaycast} renderOrder={-1}>
        <spriteMaterial map={glowTexture()} color={color} opacity={0.1} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <group ref={group}>
        {puffs.map((puff, i) => (
          <sprite key={i} position={puff.position} scale={[puff.scale, puff.scale * 0.6, 1]} raycast={ignoreRaycast}>
            <spriteMaterial map={mistTexture()} color={puff.tone} opacity={0.16} rotation={puff.rotation} transparent depthWrite={false} />
          </sprite>
        ))}
      </group>
    </>
  );
}
