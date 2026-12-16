'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { PlanetData } from '@/data/portfolio';
import { prepareModel } from '@/lib/surface';
import { glowTexture, instrumentTexture, platingTexture, shadeTexture } from '@/lib/textures';
import { ROOM_ORIGIN, SCREEN_Z, SIDE_Z, roomLayout } from '@/lib/transit';
import ModelBoundary from './ModelBoundary';
import PlanetScreen from './PlanetScreen';

type Vec3 = [number, number, number];

const WALL = '#7d8894';
const FRAME = '#59636e';
const DARK = '#2a3038';
const LAMP = '#eaf2ff';

/** Riveted metal plating, scaled so the panels are the same size on every surface. */
function Plating({ size, color = WALL }: { size: Vec3, color?: string }) {
  const [w, h, d] = size;
  const texture = useMemo(() => {
    const t = platingTexture().clone();
    const longest = Math.max(w, d);
    // Thin floors and ceilings are seen from their wide face, walls from their tall one
    const flat = h < 0.5;
    t.repeat.set((flat ? w : longest) / 3, (flat ? d : h) / 3);
    return t;
  }, [w, h, d]);
  return <meshStandardMaterial map={texture} bumpMap={texture} bumpScale={2} color={color} roughness={0.5} metalness={0.6} />;
}

function Wall({ at, size, color }: { at: Vec3, size: Vec3, color?: string }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <Plating size={size} color={color} />
    </mesh>
  );
}

/** Machined part with soft, light-catching edges */
function Part({ at, size, color = FRAME, rotation, radius = 0.06 }: {
  at: Vec3, size: Vec3, color?: string, rotation?: Vec3, radius?: number
}) {
  return (
    <RoundedBox args={size} radius={Math.min(radius, Math.min(...size) / 2.1)} smoothness={3} position={at} rotation={rotation}>
      <meshStandardMaterial color={color} roughness={0.42} metalness={0.7} />
    </RoundedBox>
  );
}

function Pipe({ at, length, radius, color = FRAME }: { at: Vec3, length: number, radius: number, color?: string }) {
  return (
    <mesh position={at} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[radius, radius, length, 18]} />
      <meshStandardMaterial color={color} roughness={0.32} metalness={0.85} />
    </mesh>
  );
}

/** Light source. Values above 1 make it bloom like a real lamp. */
function Lamp({ at, size, color, power = 1.6 }: { at: Vec3, size: Vec3, color: string, power?: number }) {
  const bright = useMemo(() => new THREE.Color(color).multiplyScalar(power), [color, power]);
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshBasicMaterial color={bright} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Soft darkness in a corner, deepest along its lower edge */
function Shade({ at, size, rotation }: { at: Vec3, size: [number, number], rotation?: Vec3 }) {
  return (
    <mesh position={at} rotation={rotation}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={shadeTexture()} transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Contact shadow on the floor */
function FloorShadow({ at, size }: { at: [number, number], size: [number, number] }) {
  return (
    <mesh position={[at[0], 0.012, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={glowTexture()} color="#000000" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}

/** All the lamps in the room. Drawn a second time upside down to show through the polished floor. */
function Lamps({ color }: { color: string }) {
  return (
    <group>
      {[-2.6, 2.6].map((x) => [-3.4, 0].map((z) => (
        <Lamp key={`${x}${z}`} at={[x, 7.86, z]} size={[1.3, 0.06, 2.2]} color={LAMP} power={2.2} />
      )))}
      {[-1, 1].map((side) => (
        <group key={side}>
          <Lamp at={[side * 6.42, 1.9, -1]} size={[0.04, 0.05, 11.5]} color={color} />
          <Lamp at={[side * 6.42, 5.68, -1]} size={[0.04, 0.05, 11.5]} color={color} />
          <Lamp at={[side * 5.55, 0.03, -1]} size={[0.05, 0.03, 9]} color={color} />
        </group>
      ))}
    </group>
  );
}

/** Side wall with a long window onto space. */
function SideWall({ side }: { side: 1 | -1 }) {
  const x = side * 6.7;
  const inner = side * 6.45;
  return (
    <group>
      <Wall at={[x, 0.9, -1]} size={[0.5, 1.8, 12]} />
      <Wall at={[x, 6.9, -1]} size={[0.5, 2.3, 12]} />
      <Part at={[inner, 1.78, -1]} size={[0.3, 0.16, 12]} />
      <Part at={[inner, 5.8, -1]} size={[0.3, 0.16, 12]} />
      {[-5.2, -2.3, 0.6, 3.5].map((z) => <Part key={z} at={[inner, 3.8, z]} size={[0.34, 4, 0.26]} />)}

      {/* Glass */}
      <mesh position={[x, 3.8, -1]} rotation={[0, side * -Math.PI / 2, 0]}>
        <planeGeometry args={[12, 4]} />
        <meshStandardMaterial color="#9fc0d8" transparent opacity={0.07} roughness={0.03} metalness={0.9} depthWrite={false} />
      </mesh>

      {/* Handrail */}
      <Pipe at={[side * 6.05, 2.35, -1]} length={10.5} radius={0.045} color="#a7b0b9" />
      {[-5, -2.3, 0.6].map((z) => <Part key={z} at={[side * 6.2, 2.3, z]} size={[0.32, 0.06, 0.06]} color="#a7b0b9" />)}

      {/* Service pipes under the ceiling */}
      <Pipe at={[side * 6, 7.35, -1]} length={12} radius={0.16} />
      <Pipe at={[side * 5.6, 7.55, -1]} length={12} radius={0.09} color="#8b6f55" />
      <Pipe at={[side * 5.35, 7.62, -1]} length={12} radius={0.06} />

      <Shade at={[side * 6.44, 0.7, -1]} size={[12, 1.4]} rotation={[0, Math.PI / 2, 0]} />
      <Shade at={[side * 6.44, 7, -1]} size={[12, 1.9]} rotation={[0, Math.PI / 2, Math.PI]} />
    </group>
  );
}

function Shell({ color }: { color: string }) {
  return (
    <group>
      {/* Polished floor: the lamps below it read as their own reflections */}
      <group scale={[1, -1, 1]}>
        <Lamps color={color} />
      </group>
      <mesh position={[0, 0, -1]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13.6, 12]} />
        <FloorMaterial />
      </mesh>

      <Wall at={[0, 8.1, -1]} size={[13.8, 0.2, 12]} color={FRAME} />
      <Wall at={[0, 4, -5.75]} size={[13.8, 8.2, 0.5]} />
      <Wall at={[0, 4, 5]} size={[13.8, 8.2, 0.3]} />
      <SideWall side={1} />
      <SideWall side={-1} />
      <Lamps color={color} />

      {/* Ceiling beams and lamp housings */}
      {[-5, -1.7, 1.7].map((z) => <Part key={z} at={[0, 7.75, z]} size={[13, 0.5, 0.34]} />)}
      {[-2.6, 2.6].map((x) => [-3.4, 0].map((z) => (
        <Part key={`${x}${z}`} at={[x, 7.96, z]} size={[1.6, 0.2, 2.5]} color={DARK} />
      )))}

      {/* Columns either side of the screen, with cable runs */}
      {[-6.05, 6.05].map((x) => (
        <group key={x}>
          <Part at={[x, 4, -5.25]} size={[0.7, 8, 0.7]} radius={0.12} />
          {[1.2, 4, 6.6].map((y) => <Part key={y} at={[x, y, -5.2]} size={[0.8, 0.2, 0.8]} color={DARK} />)}
        </group>
      ))}

      {/* Corners the lamps do not reach */}
      <Shade at={[0, 0.9, -5.48]} size={[13.4, 1.8]} />
      <Shade at={[0, 7.2, -5.48]} size={[13.4, 1.6]} rotation={[0, 0, Math.PI]} />
      <Shade at={[0, 0.01, -4.4]} size={[13.4, 2.2]} rotation={[-Math.PI / 2, 0, Math.PI]} />
      <Shade at={[0, 7.98, -4.4]} size={[13.4, 2.2]} rotation={[-Math.PI / 2, 0, Math.PI]} />
    </group>
  );
}

function FloorMaterial() {
  const texture = useMemo(() => {
    const t = platingTexture().clone();
    t.repeat.set(4.5, 4);
    return t;
  }, []);
  return (
    <meshStandardMaterial
      map={texture}
      bumpMap={texture}
      bumpScale={1.5}
      color="#3b434c"
      roughness={0.28}
      metalness={0.7}
      transparent
      opacity={0.88}
    />
  );
}

const KEY_ROWS = [0, 1, 2];
const KEYS = KEY_ROWS.flatMap((row) => Array.from({ length: 12 }, (_, i) => ({
  at: [(i - 5.5) * 0.17, 0.085, (row - 1) * 0.17 + 0.1] as Vec3,
  lit: (i * 5 + row * 7) % 11 === 0
})));

/** Operator's desk below the screen */
function Console({ color }: { color: string }) {
  const tint = useMemo(() => new THREE.Color(color).multiplyScalar(1.3), [color]);
  return (
    <group position={[0, 0, -4]}>
      <Part at={[0, 0.42, -0.1]} size={[7, 0.84, 0.8]} color={FRAME} radius={0.1} />
      <Part at={[0, 0.08, -0.05]} size={[7.2, 0.16, 1]} color={DARK} />
      {[-2.4, 0, 2.4].map((x) => <Part key={x} at={[x, 0.46, 0.31]} size={[2.1, 0.5, 0.04]} color={DARK} />)}

      <group position={[0, 0.92, 0.08]} rotation={[0.38, 0, 0]}>
        <Part at={[0, 0, 0]} size={[7.4, 0.13, 1.1]} color="#444d57" radius={0.06} />
        <Part at={[0, 0.05, 0.1]} size={[2.3, 0.05, 0.72]} color="#171b20" radius={0.02} />
        {KEYS.map((key, i) => (
          <mesh key={i} position={key.at}>
            <boxGeometry args={[0.135, 0.04, 0.135]} />
            {key.lit
              ? <meshBasicMaterial color={tint} />
              : <meshStandardMaterial color="#6d7781" roughness={0.55} metalness={0.2} />}
          </mesh>
        ))}

        {[-2.35, 2.35].map((x) => (
          <group key={x}>
            <Part at={[x, 0.07, 0]} size={[1.75, 0.07, 0.86]} color="#171b20" radius={0.03} />
            <mesh position={[x, 0.112, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[1.62, 0.74]} />
              <meshBasicMaterial map={instrumentTexture()} color={tint} />
            </mesh>
            {[-0.2, 0.05, 0.3].map((z) => (
              <mesh key={z} position={[x + Math.sign(x) * 1.1, 0.12, z]}>
                <cylinderGeometry args={[0.075, 0.085, 0.11, 20]} />
                <meshStandardMaterial color="#c2c9d0" roughness={0.25} metalness={0.9} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <FloorShadow at={[0, 0.2]} size={[10, 3]} />
    </group>
  );
}

/** Small turning copy of the planet you are inside, held in a projector's beam. */
function PlanetHologram({ planet, x }: { planet: PlanetData, x: number }) {
  const { scene } = useGLTF(planet.modelPath);
  const model = useMemo(() => {
    prepareModel(scene, { tint: planet.color, glow: 0.4 });
    return scene.clone();
  }, [scene, planet.color]);
  const spin = useRef<THREE.Group>(null!);

  useFrame(({ clock }, delta) => {
    spin.current.rotation.y += delta * 0.25;
    spin.current.position.y = 2.35 + Math.sin(clock.elapsedTime * 0.9) * 0.04;
  });

  return (
    <group position={[x, 0, SIDE_Z]}>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.42, 0.6, 1, 40]} />
        <meshStandardMaterial color={FRAME} roughness={0.35} metalness={0.8} />
      </mesh>
      <mesh position={[0, 1.02, 0]}>
        <cylinderGeometry args={[0.5, 0.46, 0.1, 40]} />
        <meshStandardMaterial color={DARK} roughness={0.3} metalness={0.8} />
      </mesh>
      <mesh position={[0, 1.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.32, 0.4, 48]} />
        <meshBasicMaterial color={new THREE.Color(planet.color).multiplyScalar(1.8)} />
      </mesh>
      {/* Projector beam */}
      <mesh position={[0, 1.75, 0]}>
        <cylinderGeometry args={[0.85, 0.35, 1.35, 40, 1, true]} />
        <meshBasicMaterial color={planet.color} transparent opacity={0.035} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <group ref={spin}>
        <primitive object={model} scale={1.6} />
      </group>
      <FloorShadow at={[0, 0]} size={[2.6, 2.6]} />
    </group>
  );
}

export default function ControlRoom({ planet }: { planet: PlanetData }) {
  const size = useThree((state) => state.size);
  const { portrait, screenWidth, screenHeight, pixelsPerUnit, sideX } = roomLayout(size.width, size.height);
  const { color } = planet;

  return (
    <group position={ROOM_ORIGIN}>
      <Shell color={color} />
      <Console color={color} />
      {!portrait && <FloorShadow at={[sideX, SIDE_Z]} size={[2.2, 1.8]} />}

      <group position={[0, 4.3, SCREEN_Z]}>
        {/* Light the screen throws onto the wall around it */}
        <mesh position={[0, 0, -0.26]}>
          <planeGeometry args={[screenWidth * 1.7, screenHeight * 1.8]} />
          <meshBasicMaterial map={glowTexture()} color={color} transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <Part at={[0, 0, -0.12]} size={[screenWidth + 0.42, screenHeight + 0.42, 0.2]} color="#14181d" radius={0.09} />
        <Lamp at={[0, -screenHeight / 2 - 0.13, 0]} size={[screenWidth * 0.3, 0.025, 0.02]} color={color} />
        <Html transform distanceFactor={400 / pixelsPerUnit} zIndexRange={[20, 0]}>
          <PlanetScreen
            key={planet.id}
            planet={planet}
            width={Math.round(screenWidth * pixelsPerUnit)}
            height={Math.round(screenHeight * pixelsPerUnit)}
            portrait={portrait}
          />
        </Html>
      </group>

      {!portrait && (
        <ModelBoundary url={planet.modelPath}>
          <PlanetHologram planet={planet} x={-sideX} />
        </ModelBoundary>
      )}
    </group>
  );
}
