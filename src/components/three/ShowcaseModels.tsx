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
      {items.map((item, i) => (
        <Item key={item.url + i} url={item.url} scale={item.scale} active={i === active} pointer={pointer} />
      ))}
    </>
  );
}
