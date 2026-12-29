"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useModelFinish, type ModelPalette } from "./useModelFinish";
import { useNormalizedModel } from "./NormalizedModel";

export type ScrollState = { progress: number; index: number; pointerX: number; pointerY: number };

// Poses for each story step: [rotationY, cameraDistance, cameraHeight, targetY]
const POSES: [number, number, number, number][] = [
  [0.35, 3.1, 1.15, 0.42],
  [1.6, 2.7, 0.8, 0.46],
  [3.2, 2.9, 1.7, 0.36],
  [-0.9, 2.6, 0.65, 0.48],
  [5.2, 3.0, 1.25, 0.42],
];

// A model whose rotation and camera follow scroll progress (driven by GSAP ScrollTrigger outside the canvas).
export default function ScrollModel({ url, scale = 1, state, finish, onPalette }: {
  url: string;
  scale?: number;
  state: RefObject<ScrollState>;
  finish?: string;
  onPalette: (palette: ModelPalette) => void;
}) {
  const object = useNormalizedModel(url, scale);
  const palette = useModelFinish(object, finish);
  useEffect(() => onPalette(palette), [onPalette, palette]);
  const group = useRef<THREE.Group>(null);
  const target = useRef(new THREE.Vector3(0, 0.4, 0));

  useFrame(({ camera, size }, delta) => {
    const s = state.current;
    if (!group.current || !s) return;
    const pose = POSES[s.index % POSES.length];
    const k = 1 - Math.pow(0.0025, delta); // frame-rate independent smoothing
    const spin = s.progress * Math.PI * 0.6;
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, pose[0] + spin + s.pointerX * 0.25, k);
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, s.pointerY * 0.08, k);

    // Pull back on narrow (portrait) canvases so wide models stay in frame.
    const dist = pose[1] * scale * Math.max(1, 1.25 / (size.width / size.height));
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, dist * 0.55, k);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, pose[2] * scale, k);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, dist * 0.84, k);
    target.current.y = THREE.MathUtils.lerp(target.current.y, pose[3] * scale, k);
    camera.lookAt(target.current);
  });

  return (
    <group ref={group}>
      <primitive object={object} />
    </group>
  );
}
