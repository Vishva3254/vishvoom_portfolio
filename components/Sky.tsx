'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/** Direction of the one sun that lights everything */
export const SUN_DIRECTION = new THREE.Vector3(0.62, 0.4, 0.68).normalize();

const vertexShader = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uSun;
  varying vec3 vDirection;

  float hash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z);
  }

  float fbm(vec3 p) {
    float sum = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 7; i++) {
      sum += noise(p) * amp;
      p = p * 2.03 + 17.1;
      amp *= 0.5;
    }
    return sum;
  }

  void main() {
    vec3 d = normalize(vDirection);
    vec3 color = vec3(0.0022, 0.0032, 0.0065);

    // Galactic band: warm dusty core, cooler edges, broken up by dark lanes
    vec3 pole = normalize(vec3(0.35, 0.86, -0.3));
    float latitude = dot(d, pole) + (fbm(d * 2.2 + 4.0) - 0.5) * 0.28;
    float band = exp(-latitude * latitude * 16.0);
    float clouds = fbm(d * 4.5 + fbm(d * 3.0) * 1.6);
    float lanes = smoothstep(0.42, 0.66, fbm(d * 7.0 + 11.0)) * exp(-latitude * latitude * 70.0);
    vec3 bandColor = mix(vec3(0.05, 0.075, 0.14), vec3(0.17, 0.12, 0.085), exp(-latitude * latitude * 60.0));
    color += bandColor * band * (0.25 + clouds * clouds * 2.2) * (1.0 - lanes * 0.85) * 0.75;

    // Two faint emission nebulae
    float tealMask = smoothstep(0.35, 1.0, dot(d, normalize(vec3(-0.7, 0.15, -0.7))));
    color += vec3(0.01, 0.07, 0.085) * tealMask * pow(fbm(d * 5.0 + 30.0), 2.8) * 2.0;
    float roseMask = smoothstep(0.45, 1.0, dot(d, normalize(vec3(0.8, 0.05, -0.55))));
    color += vec3(0.11, 0.025, 0.05) * roseMask * pow(fbm(d * 5.5 + 60.0), 2.8) * 1.7;

    // Sun: hot disc inside a wide falloff
    float s = max(dot(d, uSun), 0.0);
    color += vec3(1.0, 0.86, 0.66) * (smoothstep(0.9994, 0.9998, s) * 30.0 + pow(s, 1800.0) * 2.5 + pow(s, 90.0) * 0.12 + pow(s, 8.0) * 0.012);

    gl_FragColor = vec4(color, 1.0);
  }
`;

/** Paints the deep sky once into a cube map, used both as backdrop and as the source of reflections. */
export default function Sky() {
  const gl = useThree((state) => state.gl);
  const get = useThree((state) => state.get);

  useEffect(() => {
    const target = new THREE.WebGLCubeRenderTarget(1024, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter
    });
    const geometry = new THREE.SphereGeometry(10, 48, 32);
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { uSun: { value: SUN_DIRECTION } },
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false
    });
    const studio = new THREE.Scene();
    studio.add(new THREE.Mesh(geometry, material));
    new THREE.CubeCamera(0.1, 100, target).update(gl, studio);

    const { scene } = get();
    scene.background = target.texture;
    scene.environment = target.texture;
    return () => {
      scene.background = null;
      scene.environment = null;
      target.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, [gl, get]);

  return null;
}
