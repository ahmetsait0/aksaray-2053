import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Statik dekoratif/bina gruplarındaki aynı materyalli mesh'leri güvenli biçimde birleştirir.
 * - InstancedMesh, animasyonlu (userData.dynamic) ve tekil materyalli nesnelere dokunmaz.
 * - Çarpışma kutularını (colliders) etkilemez; raycast isabetlerini hızlandırır ve Draw Call sayısını düşürür.
 */
export function batchStaticGroup(container) {
  container.updateMatrixWorld(true);

  const buckets = new Map();
  const candidates = [];

  container.traverse((obj) => {
    if (
      !obj.isMesh ||
      obj.isInstancedMesh ||
      obj.isSkinnedMesh ||
      !obj.geometry ||
      !obj.material ||
      Array.isArray(obj.material) ||
      obj.userData?.dynamic ||
      obj.userData?.ignoreBatch ||
      obj.userData?.ignoreRaycast
    ) {
      return;
    }
    if (!obj.geometry.attributes?.position) return;
    candidates.push(obj);
  });

  for (const mesh of candidates) {
    const attrs = Object.keys(mesh.geometry.attributes)
      .filter((k) => k === 'position' || k === 'normal' || k === 'uv')
      .sort()
      .join(',');
    const key = `${mesh.material.uuid}|${mesh.castShadow ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}|${attrs}`;
    let list = buckets.get(key);
    if (!list) {
      list = [];
      buckets.set(key, list);
    }
    list.push(mesh);
  }

  let mergedMeshCount = 0;
  let removedMeshCount = 0;

  for (const meshes of buckets.values()) {
    if (meshes.length < 2) continue;

    const first = meshes[0];
    const hasNormal = Boolean(first.geometry.attributes.normal);
    const hasUv = Boolean(first.geometry.attributes.uv);

    const prepared = [];
    let failed = false;

    for (const mesh of meshes) {
      let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      // Yalnızca ortak öznitelikleri tut (position, normal, uv)
      for (const attrName of Object.keys(g.attributes)) {
        if (
          attrName !== 'position' &&
          !(attrName === 'normal' && hasNormal) &&
          !(attrName === 'uv' && hasUv)
        ) {
          g.deleteAttribute(attrName);
        }
      }
      g.applyMatrix4(mesh.matrixWorld);
      if (hasNormal && !g.attributes.normal) {
        g.computeVertexNormals();
      }
      prepared.push(g);
    }

    const mergedGeo = mergeGeometries(prepared, false);
    for (const g of prepared) g.dispose();

    if (!mergedGeo) {
      failed = true;
    }

    if (!failed && mergedGeo) {
      const mergedMesh = new THREE.Mesh(mergedGeo, first.material);
      mergedMesh.castShadow = first.castShadow;
      mergedMesh.receiveShadow = first.receiveShadow;
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
      container.add(mergedMesh);

      for (const mesh of meshes) {
        mesh.parent?.remove(mesh);
      }
      mergedMeshCount += 1;
      removedMeshCount += meshes.length;
    }
  }

  return { mergedMeshCount, removedMeshCount };
}
