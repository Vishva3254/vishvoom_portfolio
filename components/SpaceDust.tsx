'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const COUNT = 350;
const SPAN = 70;

const vertexShader = /* glsl */ `
  uniform vec3 uCamera;
  varying float vFade;
  void main() {
    // Wrap each speck into the box around the viewer, so dust is everywhere they go
    vec3 p = mod(position - uCamera + ${(SPAN / 2).toFixed(1)}, ${SPAN.toFixed(1)}) - ${(SPAN / 2).toFixed(1)};
    float d = length(p);
    vFade = smoothstep(2.0, 8.0, d) * (1.0 - smoothstep(22.0, 34.0, d));
    gl_Position = projectionMatrix * viewMatrix * vec4(p + uCamera, 1.0);
    gl_PointSize = 26.0 / max(d, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  varying float vFade;
  void main() {
    float d = length(gl_PointCoord * 2.0 - 1.0);
    gl_FragColor = vec4(0.75, 0.83, 0.95, exp(-d * d * 4.0) * vFade * 0.35);
  }
`;

/** Fine dust close to the viewer. It slides past in flight, which is what makes speed visible. */
export default function SpaceDust() {
  const points = useRef<THREE.Points>(null!);
  const uniforms = useMemo(() => ({ uCamera: { value: new THREE.Vector3() } }), []);
  const positions = useMemo(() => {
    const array = new Float32Array(COUNT * 3);
    for (let i = 0; i < array.length; i++) {
      const x = Math.sin((i + 1) * 91.7) * 43758.5453;
      array[i] = (x - Math.floor(x)) * SPAN;
    }
    return array;
  }, []);

  useFrame(({ camera }) => {
    (points.current.material as THREE.ShaderMaterial).uniforms.uCamera.value.copy(camera.position);
  });

  return (
    <points ref={points} frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
