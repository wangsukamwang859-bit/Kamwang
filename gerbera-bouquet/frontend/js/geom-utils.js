import * as THREE from 'three';

/**
 * Merges an array of BufferGeometries cleanly into a single non-indexed BufferGeometry.
 * Preserves position, normal, uv (when present on all), and vertex color (when present on all).
 */
export function mergeGeometries(geometries) {
  if (!geometries || geometries.length === 0) {
    return new THREE.BufferGeometry();
  }

  const normalized = geometries.map((g) => (g.index ? g.toNonIndexed() : g));
  const hasNormal = normalized.every((g) => Boolean(g.attributes.normal));
  const hasUv = normalized.every((g) => Boolean(g.attributes.uv));
  const hasColor = normalized.every((g) => Boolean(g.attributes.color));

  let totalVerts = 0;
  for (const g of normalized) {
    totalVerts += g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = hasNormal ? new Float32Array(totalVerts * 3) : null;
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colors = hasColor ? new Float32Array(totalVerts * 3) : null;

  let offset3 = 0;
  let offset2 = 0;

  for (const g of normalized) {
    const posAttr = g.attributes.position;
    positions.set(posAttr.array, offset3);

    if (normals) {
      normals.set(g.attributes.normal.array, offset3);
    }
    if (colors) {
      colors.set(g.attributes.color.array, offset3);
    }
    if (uvs) {
      uvs.set(g.attributes.uv.array, offset2);
    }

    offset3 += posAttr.count * 3;
    offset2 += posAttr.count * 2;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  if (normals) merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  if (colors) merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  return merged;
}

