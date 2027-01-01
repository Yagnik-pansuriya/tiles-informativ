"use client";

import { useGLTF } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";

// Both the browser and the service worker cache GLBs for a year. Keep the
// stored catalogue path stable, including for existing product records.
function modelUrl(url: string) {
  if (/^\/catalogue\/models\/(?:stefin|shipla|flat-back|nano-large)\.glb$/.test(url)) return `${url}?v=6`;
  if (/^\/catalogue\/models\/(?:selvo-concealed-ewc-s|gen-x|liza|kia|fine|selenza|baby-one-piece|orbit-set)\.glb$/.test(url)) return `${url}?v=5`;
  if (/^\/catalogue\/models\/(?:perryware-ewc-[sp]|euro|lenz|mini-taj|swiften|sweets|rado|rocket|joy|inox|mega|spicy|sogo|motto|icon|salsa|metro|kolar|dream|simon|asco|spono|casio|selon|skoda|arbo|niyon|sonet|rossa|torento|afon|sendy|onix|opal|opera)\.glb$/.test(url)) return `${url}?v=4`;
  return /^\/catalogue\/models\/[a-z0-9-]+\.glb$/.test(url) ? `${url}?v=3` : url;
}

// Loads any GLB and fits it into a 1-unit box standing on y = 0, centred on X/Z,
// so admin-uploaded models of any size or origin display consistently.
export function useNormalizedModel(url: string, scale = 1) {
  const { scene } = useGLTF(modelUrl(url));
  return useMemo(() => {
    const inner = scene.clone(true);
    const box = new THREE.Box3().setFromObject(inner);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const fit = 1 / Math.max(size.x, size.y, size.z, 1e-6);
    inner.scale.setScalar(fit);
    inner.position.set(-center.x * fit, -box.min.y * fit, -center.z * fit);
    inner.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) (m as THREE.MeshStandardMaterial).envMapIntensity = 1.1;
      }
    });
    const group = new THREE.Group();
    group.add(inner);
    group.scale.setScalar(scale);
    return group;
  }, [scene, scale]);
}

export default function NormalizedModel({ url, scale = 1 }: { url: string; scale?: number }) {
  const object = useNormalizedModel(url, scale);
  return <primitive object={object} />;
}

export const preloadModel = (url: string) => useGLTF.preload(modelUrl(url));
