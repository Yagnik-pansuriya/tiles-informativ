"use client";

import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { useNormalizedModel } from "./NormalizedModel";

function Item({ url, scale, active, pointer }: { url: string; scale: number; active: boolean; pointer: React.RefObject<{ x: number; y: number }> }) {
  const object = useNormalizedModel(url, scale);
  const group = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.pow(0.003, delta);
    const s = THREE.MathUtils.lerp(g.scale.x, active ? 1 : 0.001, k);
    g.scale.setScalar(s);
    g.visible = s > 0.01;
    g.position.y = THREE.MathUtils.lerp(g.position.y, active ? 0 : -0.35, k);
    g.rotation.y += delta * (active ? 0.28 : 1.2);
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, (pointer.current?.y ?? 0) * 0.1, k);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, (pointer.current?.x ?? 0) * -0.06, k);
  });

  return (
    <group ref={group} scale={0.001}>
      <primitive object={object} />
    </group>
  );
}

const TARGET = new THREE.Vector3(0, 0.46, 0);
const DIR = new THREE.Vector3(1.6, 0.55, 2.3).normalize();

// Keeps a 1-unit model (tall faucets and wide tubs alike) fully in frame for any canvas shape.
function FitCamera() {
  useFrame(({ camera, size }) => {
    const cam = camera as THREE.PerspectiveCamera;
    const tan = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const aspect = size.width / Math.max(1, size.height);
    const dist = Math.max(0.62 / tan, 0.78 / (tan * aspect)) * 1.08;
    cam.position.copy(DIR).multiplyScalar(dist).add(TARGET);
    cam.lookAt(TARGET);
  });
  return null;
}

// Several products in one canvas; the active one grows in while the others shrink away.
export default function ShowcaseModels({
  items,
  active,
  pointer,
}: {
  items: { url: string; scale: number }[];
  active: number;
  pointer: React.RefObject<{ x: number; y: number }>;
}) {
  return (
    <>
      <FitCamera />
      {items.map((item, i) => (
        <Item key={item.url + i} url={item.url} scale={item.scale} active={i === active} pointer={pointer} />
      ))}
    </>
  );
}
