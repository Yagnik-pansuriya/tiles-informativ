"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Suspense, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useNormalizedModel } from "./NormalizedModel";
import { StudioEnvironment } from "./Stage";

export type TurntableState = { position: number; pointerX: number; pointerY: number };

const RADIUS = 1.55;

function Piece({ url, scale, index, count, state }: { url: string; scale: number; index: number; count: number; state: RefObject<TurntableState> }) {
  const object = useNormalizedModel(url, scale);
  const group = useRef<THREE.Group>(null);
  const angle = (index / count) * Math.PI * 2;

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    // Distance (in slots) from the front of the wheel; the front piece is full size and turns slowly.
    const pos = state.current?.position ?? 0;
    let d = Math.abs(((index - pos) % count + count) % count);
    d = Math.min(d, count - d);
    const k = 1 - Math.pow(0.004, delta);
    const target = THREE.MathUtils.clamp(1 - d * 0.32, 0.42, 1);
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, target, k));
    if (d < 0.5) g.rotation.y += delta * 0.4;
    else g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, -angle, k * 0.5);
  });

  return (
    <group position={[Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS]}>
      <group ref={group}>
        <primitive object={object} />
      </group>
    </group>
  );
}

// The wheel: a ceramic disc that turns so the active product faces the camera.
function Wheel({ items, state }: { items: { url: string; scale: number }[]; state: RefObject<TurntableState> }) {
  const wheel = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const count = items.length;

  useFrame((_, delta) => {
    const s = state.current;
    if (!wheel.current || !tilt.current || !s) return;
    const k = 1 - Math.pow(0.006, delta);
    const target = -(s.position / count) * Math.PI * 2;
    wheel.current.rotation.y = THREE.MathUtils.lerp(wheel.current.rotation.y, target, k);
    tilt.current.rotation.x = THREE.MathUtils.lerp(tilt.current.rotation.x, s.pointerY * 0.06, k);
    tilt.current.rotation.z = THREE.MathUtils.lerp(tilt.current.rotation.z, s.pointerX * -0.04, k);
  });

  return (
    <group ref={tilt}>
      <group ref={wheel}>
        <mesh position={[0, -0.04, 0]} receiveShadow>
          <cylinderGeometry args={[RADIUS + 0.75, RADIUS + 0.8, 0.08, 96]} />
          <meshPhysicalMaterial color="#efeae2" roughness={0.25} clearcoat={0.8} clearcoatRoughness={0.2} />
        </mesh>
        {[0.6, 1.1, RADIUS + 0.45].map((r) => (
          <mesh key={r} position={[0, 0.002, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[r, r + 0.008, 128]} />
            <meshBasicMaterial color="#b9b2a6" />
          </mesh>
        ))}
        {items.map((it, i) => (
          <Suspense key={it.url + i} fallback={null}>
            <Piece url={it.url} scale={it.scale} index={i} count={count} state={state} />
          </Suspense>
        ))}
      </group>
    </group>
  );
}

export default function Turntable({ items, state, accent, active }: { items: { url: string; scale: number }[]; state: RefObject<TurntableState>; accent: string; active: boolean }) {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.6]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 1.45, RADIUS + 3.7], fov: 32 }}
      onCreated={({ camera }) => camera.lookAt(0, 0.35, RADIUS)}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={0.3} />
      <directionalLight position={[3, 5, 4]} intensity={1.7} />
      <StudioEnvironment accent={accent} />
      <ContactShadows position={[0, 0.001, 0]} opacity={0.35} scale={8} blur={2.4} far={1.2} resolution={512} />
      <Wheel items={items} state={state} />
    </Canvas>
  );
}
