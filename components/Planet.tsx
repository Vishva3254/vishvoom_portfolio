'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { PlanetData } from '@/data/portfolio';
import { prepareModel } from '@/lib/surface';
import { PLANET_SCALE } from '@/lib/transit';
import Mist from './Mist';
import ModelBoundary from './ModelBoundary';

function PlanetModel({ data }: { data: PlanetData }) {
  const { scene } = useGLTF(data.modelPath);
  const model = useMemo(() => {
    prepareModel(scene, { tint: data.color, glow: 0.4 });
    return scene.clone();
  }, [scene, data.color]);

  return <primitive object={model} scale={PLANET_SCALE} />;
}

export default function Planet({ data, index, onSelect }: {
  data: PlanetData,
  index: number,
  onSelect: (id: string) => void
}) {
  const body = useRef<THREE.Group>(null!);
  // Every island drifts at its own pace and leans its own way
  const phase = index * 2.4;
  const spin = 0.018 + (index % 3) * 0.006;

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    body.current.rotation.set(
      Math.sin(phase) * 0.05 + Math.sin(t * 0.21 + phase) * 0.012,
      phase + t * spin,
      Math.cos(phase) * 0.05 + Math.cos(t * 0.17 + phase) * 0.012
    );
    body.current.position.y = Math.sin(t * 0.3 + phase) * 0.7;
  });

  return (
    <group position={data.position}>
      <group
        ref={body}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'auto'; }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(data.id);
        }}
      >
        <ModelBoundary url={data.modelPath}>
          <PlanetModel data={data} />
        </ModelBoundary>
      </group>

      <Mist color={data.color} radius={13} height={-7} size={21} seed={index + 1} />

      <Billboard position={[0, 21.5, 0]}>
        <Text fontSize={1.9} letterSpacing={0.04} color="#dbe6f2" fillOpacity={0.85} anchorX="center" anchorY="middle">
          {data.name}
        </Text>
      </Billboard>
    </group>
  );
}
