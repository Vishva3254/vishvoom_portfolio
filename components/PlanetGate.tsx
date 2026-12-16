'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sparkles, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { PlanetData } from '@/data/portfolio';
import { prepareModel } from '@/lib/surface';
import { glowTexture } from '@/lib/textures';
import { GATE_ORIGIN, GATE_SCALE, transit } from '@/lib/transit';
import Mist from './Mist';
import ModelBoundary from './ModelBoundary';

function openGate(onReady: () => void) {
  transit.gateReady = true;
  onReady();
}

function GateModel({ planet, onReady }: { planet: PlanetData, onReady: () => void }) {
  const { gate, color } = planet;
  const { scene } = useGLTF(gate.modelPath);
  const model = useMemo(() => {
    prepareModel(scene, { tint: color, glow: 1.1 });
    return scene;
  }, [scene, color]);

  useEffect(() => {
    openGate(onReady);
  }, [onReady]);

  return (
    <group
      // The doorway's centre sits at the origin and faces +Z, towards the ship
      position={[0, -gate.doorY * GATE_SCALE, 0]}
      rotation={[0, gate.front === 'z' ? 0 : -Math.PI / 2, 0]}
      scale={GATE_SCALE}
    >
      <primitive object={model} />
    </group>
  );
}

/** The gate on its own in open space. The ship flies through it into the control room. */
export default function PlanetGate({ planet, onReady }: { planet: PlanetData, onReady: () => void }) {
  const glow = useRef<THREE.Sprite>(null!);

  useFrame(({ clock }) => {
    const pulse = 1 + Math.sin(clock.elapsedTime * 2.6) * 0.08;
    glow.current.scale.setScalar(9 * pulse);
  });

  return (
    <group position={GATE_ORIGIN}>
      <ModelBoundary url={planet.gate.modelPath} onGiveUp={() => openGate(onReady)}>
        <GateModel planet={planet} onReady={onReady} />
      </ModelBoundary>
      <sprite ref={glow} position={[0, 0, planet.gate.doorDepth * GATE_SCALE + 0.6]}>
        <spriteMaterial map={glowTexture()} color={planet.color} opacity={0.4} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <Mist color={planet.color} radius={8} height={-6} size={15} seed={3} />
      <Sparkles count={70} scale={[14, 12, 22]} position={[0, 0, 8]} size={3} speed={0.5} opacity={0.6} color={planet.color} />
    </group>
  );
}
