'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { mergeVertices } from 'three-stdlib';
import * as THREE from 'three';

const ROCKS_PER_SHAPE = 170;
const SHAPES = 3;
/** The belt lies outside the planets, so rocks never drift through them */
const BELT_INNER = 137;
const BELT_OUTER = 250;

function random(seed: number) {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
}

/** Lumpy, cratered boulder */
function rockGeometry(seed: number) {
  const base = new THREE.IcosahedronGeometry(1, 4);
  base.deleteAttribute('uv');
  base.deleteAttribute('normal');
  const geometry = mergeVertices(base) as THREE.BufferGeometry;
  const position = geometry.attributes.position;
  const v = new THREE.Vector3();
  const craters = Array.from({ length: 9 }, (_, i) => ({
    center: new THREE.Vector3(random(seed + i) - 0.5, random(seed + i + 40) - 0.5, random(seed + i + 80) - 0.5).normalize(),
    size: 0.2 + random(seed + i + 120) * 0.35
  }));
  const stretch = new THREE.Vector3(1.25, 0.8, 0.95);

  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i).normalize();
    let r = 1;
    r += 0.16 * Math.sin(v.x * 3.1 + seed) * Math.sin(v.y * 2.7 + seed * 2) * Math.sin(v.z * 3.4 + 1);
    r += 0.07 * Math.sin(v.x * 8 + seed) * Math.sin(v.y * 9 + 2) * Math.sin(v.z * 7 + seed);
    r += 0.025 * Math.sin(v.x * 23) * Math.sin(v.y * 21 + seed) * Math.sin(v.z * 25);
    for (const { center, size } of craters) {
      const d = v.distanceTo(center) / size;
      if (d < 1) r -= 0.16 * size * (1 - d * d) * 2;
    }
    v.multiplyScalar(r).multiply(stretch);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

function RockField({ shape }: { shape: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const geometry = useMemo(() => rockGeometry(shape * 17 + 3), [shape]);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let i = 0; i < ROCKS_PER_SHAPE; i++) {
      const s = i + shape * 1000 + 1;
      const angle = random(s) * Math.PI * 2;
      const distance = BELT_INNER + Math.pow(random(s + 0.3), 0.8) * (BELT_OUTER - BELT_INNER);
      const height = (random(s + 0.5) + random(s + 0.6) - 1) * 26;
      dummy.position.set(Math.cos(angle) * distance, height, Math.sin(angle) * distance);
      dummy.rotation.set(random(s + 0.1) * 6, random(s + 0.2) * 6, random(s + 0.4) * 6);
      // Many pebbles, few boulders
      dummy.scale.setScalar(0.25 + Math.pow(random(s + 0.7), 7) * 5.5);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
      const tone = 0.11 + random(s + 0.8) * 0.15;
      mesh.current.setColorAt(i, color.setRGB(tone * 1.08, tone, tone * 0.9));
    }
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
  }, [shape]);

  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, ROCKS_PER_SHAPE]} frustumCulled={false} raycast={() => null}>
      <meshStandardMaterial roughness={0.95} metalness={0.05} />
    </instancedMesh>
  );
}

export default function Asteroids() {
  const belt = useRef<THREE.Group>(null!);

  useFrame((_, delta) => {
    belt.current.rotation.y += delta * 0.004;
  });

  return (
    <group ref={belt} rotation={[0.07, 0, 0.04]}>
      {Array.from({ length: SHAPES }, (_, i) => <RockField key={i} shape={i} />)}
    </group>
  );
}
