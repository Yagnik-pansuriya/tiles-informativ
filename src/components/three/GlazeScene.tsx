"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { Suspense, useRef, type RefObject } from "react";
import * as THREE from "three";
import NormalizedModel from "./NormalizedModel";
import { StudioEnvironment } from "./Stage";

// Hero 3D layer: the GLB of a MODEL hero slide, rendered inside the hero arch.
export type GlazeState = { progress: number; pointerX: number; pointerY: number };

const lerp = THREE.MathUtils.lerp;

// A hero slide's GLB, centred in the arch and fitted to it.
function HeroModel({ url, state }: { url: string; state: RefObject<GlazeState> }) {
  const group = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.pow(0.004, delta);
    const size = Math.min(viewport.width * 0.8, viewport.height * 0.62);
    g.scale.setScalar(lerp(g.scale.x, size, k));
    g.position.set(0, -size * 0.5, 0);
    g.rotation.y += delta * 0.3;
    g.rotation.x = lerp(g.rotation.x, (state.current?.pointerY ?? 0) * 0.15, k);
  });
  return (
    <group ref={group} scale={0.001}>
      <Float speed={1.4} rotationIntensity={0.2} floatIntensity={0.3} floatingRange={[0, 0.05]}>
        <NormalizedModel url={url} />
      </Float>
    </group>
  );
}

export default function GlazeScene({
  state,
  accent,
  modelUrl,
  active,
}: {
  state: RefObject<GlazeState>;
  accent: string;
  modelUrl: string | null;
  active: boolean;
}) {
  return (
    <Canvas
      className="!pointer-events-none !absolute inset-0"
      dpr={[1, 1.6]}
      frameloop={active && modelUrl ? "always" : "never"}
      camera={{ position: [0, 0, 6], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} />
      <directionalLight position={[-4, -2, 2]} intensity={0.6} color={accent} />
      <StudioEnvironment accent={accent} />
      <Suspense fallback={null}>{modelUrl && <HeroModel key={modelUrl} url={modelUrl} state={state} />}</Suspense>
    </Canvas>
  );
}
