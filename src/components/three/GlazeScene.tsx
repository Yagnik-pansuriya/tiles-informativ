"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float, MeshDistortMaterial } from "@react-three/drei";
import { Suspense, useMemo, useRef, type ComponentRef, type RefObject } from "react";
import * as THREE from "three";
import NormalizedModel from "./NormalizedModel";
import { StudioEnvironment } from "./Stage";

export type GlazeState = { progress: number; pointerX: number; pointerY: number };

const lerp = THREE.MathUtils.lerp;

// "Clay → Fire → Glaze": a droplet that starts lumpy and matte in the accent colour and,
// as the hero is scrolled, settles into a smooth, glossy glaze in the primary colour.
function Droplet({ state, primary, accent, hidden }: { state: RefObject<GlazeState>; primary: string; accent: string; hidden: boolean }) {
  const group = useRef<THREE.Group>(null);
  const mat = useRef<ComponentRef<typeof MeshDistortMaterial>>(null);
  const rim = useRef<THREE.Mesh>(null);
  const drops = useRef<THREE.Group>(null);
  const colors = useMemo(() => ({ clay: new THREE.Color(accent), glaze: new THREE.Color(primary) }), [primary, accent]);
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.05;

  useFrame(({ clock }, delta) => {
    const s = state.current;
    const g = group.current;
    const m = mat.current;
    if (!g || !m || !s) return;
    const k = 1 - Math.pow(0.004, delta);
    const p = s.progress;

    m.distort = lerp(m.distort, 0.52 - p * 0.42, k);
    m.roughness = lerp(m.roughness, 0.55 - p * 0.5, k);
    m.clearcoat = lerp(m.clearcoat, p, k);
    m.color.lerpColors(colors.clay, colors.glaze, Math.min(1, p * 1.4));

    const target = hidden ? 0.001 : Math.min(viewport.width, viewport.height) * (wide ? 0.23 : 0.2);
    g.scale.setScalar(lerp(g.scale.x, target, k));
    g.position.x = lerp(g.position.x, wide ? viewport.width * 0.17 : 0, k);
    g.position.y = lerp(g.position.y, wide ? -p * 0.4 : viewport.height * 0.17, k);
    g.rotation.y = lerp(g.rotation.y, s.pointerX * 0.5 + p * Math.PI, k);
    g.rotation.x = lerp(g.rotation.x, s.pointerY * 0.3, k);

    if (rim.current) {
      rim.current.rotation.z = clock.elapsedTime * 0.25;
      rim.current.rotation.x = Math.PI / 2.3 + Math.sin(clock.elapsedTime * 0.4) * 0.1;
    }
    if (drops.current) drops.current.rotation.y = clock.elapsedTime * 0.35 + p * 2;
  });

  return (
    <group ref={group} scale={0.001}>
      <mesh>
        <icosahedronGeometry args={[1, 48]} />
        <MeshDistortMaterial ref={mat} color={accent} distort={0.5} speed={1.4} roughness={0.5} metalness={0.05} clearcoat={0} clearcoatRoughness={0.06} envMapIntensity={1.2} />
      </mesh>
      {/* Gold rim, like the edge of a basin */}
      <mesh ref={rim}>
        <torusGeometry args={[1.45, 0.018, 16, 160]} />
        <meshStandardMaterial color={primary} metalness={1} roughness={0.18} />
      </mesh>
      {/* Orbiting water drops */}
      <group ref={drops}>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.75, Math.sin(a * 2) * 0.45, Math.sin(a) * 1.75]} scale={0.07 + (i % 3) * 0.035}>
              <sphereGeometry args={[1, 32, 32]} />
              <meshPhysicalMaterial color="#ffffff" roughness={0.02} metalness={0} clearcoat={1} transparent opacity={0.75} envMapIntensity={2} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

// A hero slide's GLB floats in place of the droplet.
function HeroModel({ url, state }: { url: string; state: RefObject<GlazeState> }) {
  const group = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.05;
  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const k = 1 - Math.pow(0.004, delta);
    const size = Math.min(viewport.width, viewport.height) * (wide ? 0.62 : 0.5);
    g.scale.setScalar(lerp(g.scale.x, size, k));
    g.position.set(wide ? viewport.width * 0.17 : 0, wide ? -size * 0.45 : viewport.height * 0.06, 0);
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
  primary,
  accent,
  modelUrl,
  active,
}: {
  state: RefObject<GlazeState>;
  primary: string;
  accent: string;
  modelUrl: string | null;
  active: boolean;
}) {
  return (
    <Canvas
      className="!pointer-events-none !absolute inset-0"
      dpr={[1, 1.6]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 6], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-hidden
    >
      <ambientLight intensity={0.35} />
      <directionalLight position={[3, 4, 5]} intensity={1.8} />
      <directionalLight position={[-4, -2, 2]} intensity={0.6} color={accent} />
      <StudioEnvironment accent={accent} />
      <Float speed={1.2} rotationIntensity={0.15} floatIntensity={0.5}>
        <Droplet state={state} primary={primary} accent={accent} hidden={!!modelUrl} />
      </Float>
      <Suspense fallback={null}>{modelUrl && <HeroModel key={modelUrl} url={modelUrl} state={state} />}</Suspense>
    </Canvas>
  );
}
