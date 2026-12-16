'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const STAR_COUNT = 7000;
const SHELL_RADIUS = 800;
const TINTS = ['#ffffff', '#ffffff', '#dbe9ff', '#b9d4ff', '#fff1d6', '#ffd9b0'];

const vertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vSize;
  varying float vTwinkle;

  void main() {
    vColor = color;
    vSize = aSize;
    vTwinkle = 0.8 + 0.2 * sin(uTime * (0.6 + fract(aPhase) * 1.4) + aPhase * 6.2831);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio;
  }
`;

// Round core with a soft halo. Only the largest stars get diffraction spikes.
const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  varying float vSize;
  varying float vTwinkle;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = length(p);
    if (d > 1.0) discard;

    float edge = 1.0 - smoothstep(0.6, 1.0, d);
    float spiked = smoothstep(9.0, 14.0, vSize);
    float core = exp(-d * d * mix(4.0, 32.0, spiked));
    float halo = exp(-d * 5.0) * 0.35 * spiked;
    float spikes = (exp(-abs(p.x) * 30.0) + exp(-abs(p.y) * 30.0)) * exp(-d * 3.5) * 0.7 * spiked;

    float light = (core + halo + spikes) * edge * vTwinkle;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.6), light);
  }
`;

/** Evenly covers every direction: one jittered star per cell of a Fibonacci sphere. */
function generateStars() {
  const positions = new Float32Array(STAR_COUNT * 3);
  const colors = new Float32Array(STAR_COUNT * 3);
  const sizes = new Float32Array(STAR_COUNT);
  const phases = new Float32Array(STAR_COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const jitter = 3 / Math.sqrt(STAR_COUNT);
  const v = new THREE.Vector3();
  const color = new THREE.Color();

  for (let i = 0; i < STAR_COUNT; i++) {
    const y = 1 - (2 * (i + 0.5)) / STAR_COUNT;
    const r = Math.sqrt(1 - y * y);
    v.set(Math.cos(i * golden) * r, y, Math.sin(i * golden) * r);
    v.x += (Math.random() - 0.5) * 2 * jitter;
    v.y += (Math.random() - 0.5) * 2 * jitter;
    v.z += (Math.random() - 0.5) * 2 * jitter;
    v.normalize().multiplyScalar(SHELL_RADIUS);
    v.toArray(positions, i * 3);

    color.set(TINTS[Math.floor(Math.random() * TINTS.length)]).toArray(colors, i * 3);

    // Mostly small stars, with roughly 1% bright ones
    sizes[i] = Math.random() < 0.012 ? 14 + Math.random() * 14 : 1.8 + Math.pow(Math.random(), 3) * 4;
    phases[i] = Math.random() * 10;
  }
  return { positions, colors, sizes, phases };
}

const STAR_DATA = generateStars();

export default function Stars() {
  const points = useRef<THREE.Points>(null!);
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const { positions, colors, sizes, phases } = STAR_DATA;
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPixelRatio: { value: 1 } }), []);

  useFrame((state, delta) => {
    const material = points.current.material as THREE.ShaderMaterial;
    material.uniforms.uTime.value += delta;
    material.uniforms.uPixelRatio.value = pixelRatio;
    // Stay centred on the viewer so the sky is full wherever the ship flies
    points.current.position.copy(state.camera.position);
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
