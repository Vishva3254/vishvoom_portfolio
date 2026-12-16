import * as THREE from 'three';

const prepared = new WeakSet<THREE.Object3D>();

/**
 * Smooth normals for models exported without any (they would render flat-shaded otherwise).
 * Vertices split along texture seams are averaged by position so no seam shows in the lighting.
 */
function addSmoothNormals(geometry: THREE.BufferGeometry) {
  geometry.computeVertexNormals();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const count = position.count;

  const size = 1 << Math.ceil(Math.log2(count * 2));
  const slots = new Int32Array(size).fill(-1);
  const first = new Int32Array(count);
  const bits = new Int32Array(3);
  const floats = new Float32Array(bits.buffer);

  for (let i = 0; i < count; i++) {
    const x = floats[0] = position.getX(i);
    const y = floats[1] = position.getY(i);
    const z = floats[2] = position.getZ(i);
    let h = Math.imul(bits[0], 73856093) ^ Math.imul(bits[1], 19349663) ^ Math.imul(bits[2], 83492791);
    h = (h ^ (h >>> 15)) & (size - 1);
    while (slots[h] !== -1) {
      const j = slots[h];
      if (position.getX(j) === x && position.getY(j) === y && position.getZ(j) === z) break;
      h = (h + 1) & (size - 1);
    }
    if (slots[h] === -1) {
      slots[h] = i;
      first[i] = i;
    } else {
      const j = first[i] = slots[h];
      normal.setXYZ(j, normal.getX(j) + normal.getX(i), normal.getY(j) + normal.getY(i), normal.getZ(j) + normal.getZ(i));
    }
  }
  for (let i = 0; i < count; i++) {
    const j = first[i];
    if (j !== i) normal.setXYZ(i, normal.getX(j), normal.getY(j), normal.getZ(j));
  }
  geometry.normalizeNormals();
}

/**
 * Gives a single-texture model believable surfaces. The saturated, bright parts of its texture
 * (crystals, lava, portals) become glossy and glow; everything else stays matte rock.
 */
function addSurfaceDetail(material: THREE.MeshStandardMaterial, tint: string, glow: number) {
  const uniforms = { uTint: { value: new THREE.Color(tint) }, uGlow: { value: glow } };
  material.flatShading = false;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uTint;
        uniform float uGlow;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float peak = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
        float low = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
        float crystal = smoothstep(0.55, 0.9, (peak - low) / max(peak, 0.001)) * smoothstep(0.12, 0.5, peak);
        roughnessFactor = mix(0.92, 0.2, crystal);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * crystal * uGlow;
        // Thin haze where the surface turns away from the viewer
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 4.0);
        totalEmissiveRadiance += uTint * rim * 0.12;`);
  };
  material.customProgramCacheKey = () => 'surface-detail';
  material.needsUpdate = true;
}

/** Runs once per loaded model, however many times it is shown. */
export function prepareModel(scene: THREE.Object3D, options?: { tint: string, glow: number }) {
  if (prepared.has(scene)) return;
  prepared.add(scene);
  scene.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    const material = mesh.material as THREE.MeshStandardMaterial;
    if (!mesh.geometry.attributes.normal) addSmoothNormals(mesh.geometry);
    if (material.map) {
      material.map.anisotropy = 8;
      material.map.needsUpdate = true;
    }
    if (options) {
      addSurfaceDetail(material, options.tint, options.glow);
    } else {
      material.flatShading = false;
      material.roughness = 0.38;
      material.needsUpdate = true;
    }
  });
}
