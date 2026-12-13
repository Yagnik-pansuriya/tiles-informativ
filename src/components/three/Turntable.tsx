"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { Suspense, useEffect, useRef, type RefObject } from "react";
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

// The wheel: a dark, glossy stone disc (so white ceramics stand out) that turns so the active
// product faces the camera. Edge, grooves and the front spotlight ring use the theme colour.
function Wheel({ items, state, accent }: { items: { url: string; scale: number }[]; state: RefObject<TurntableState>; accent: string }) {
  const wheel = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const spot = useRef<THREE.MeshBasicMaterial>(null);
  const count = items.length;

  useFrame(({ clock }, delta) => {
    const s = state.current;
    if (!wheel.current || !tilt.current || !s) return;
    const k = 1 - Math.pow(0.006, delta);
    const target = -(s.position / count) * Math.PI * 2;
    wheel.current.rotation.y = THREE.MathUtils.lerp(wheel.current.rotation.y, target, k);
    tilt.current.rotation.x = THREE.MathUtils.lerp(tilt.current.rotation.x, s.pointerY * 0.06, k);
    tilt.current.rotation.z = THREE.MathUtils.lerp(tilt.current.rotation.z, s.pointerX * -0.04, k);
    if (spot.current) spot.current.opacity = 0.55 + Math.sin(clock.elapsedTime * 1.6) * 0.15;
  });

  return (
    <group ref={tilt}>
      <group ref={wheel}>
        {/* stone disc */}
        <mesh position={[0, -0.06, 0]} receiveShadow>
          <cylinderGeometry args={[RADIUS + 0.75, RADIUS + 0.82, 0.12, 128]} />
          <meshPhysicalMaterial color="#141518" roughness={0.32} metalness={0.15} clearcoat={1} clearcoatRoughness={0.12} />
        </mesh>
        {/* thin metallic edge */}
        <mesh position={[0, 0.0, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[RADIUS + 0.75, 0.012, 12, 192]} />
          <meshStandardMaterial color={accent} metalness={1} roughness={0.25} />
        </mesh>
        {/* engraved grooves */}
        {[0.6, 1.1, RADIUS + 0.45].map((r) => (
          <mesh key={r} position={[0, 0.002, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[r, r + 0.006, 160]} />
            <meshBasicMaterial color={accent} transparent opacity={0.22} />
          </mesh>
        ))}
        {/* a small plinth under every piece */}
        {items.map((_, i) => {
          const a = (i / count) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(a) * RADIUS, 0.004, Math.cos(a) * RADIUS]} rotation-x={-Math.PI / 2}>
              <circleGeometry args={[0.36, 64]} />
              <meshStandardMaterial color="#202226" roughness={0.5} />
            </mesh>
          );
        })}
        {items.map((it, i) => (
          <Suspense key={it.url + i} fallback={null}>
            <Piece url={it.url} scale={it.scale} index={i} count={count} state={state} />
          </Suspense>
        ))}
      </group>
      {/* glowing ring that stays at the front, under the active product */}
      <mesh position={[0, 0.008, RADIUS]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.4, 0.43, 96]} />
        <meshBasicMaterial ref={spot} color={accent} transparent opacity={0.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

// Frames the wheel for any canvas shape: keeps the default framing on wide canvases and backs the
// camera away (along the same viewing angle) when the canvas is too narrow to show the whole disc.
const FOV = 32;
const LOOK_AT = new THREE.Vector3(0, 0.35, RADIUS);
const VIEW_DIR = new THREE.Vector3(0, 1.1, 3.7).normalize();
const BASE_DISTANCE = Math.hypot(1.1, 3.7);
const DISC_HALF_WIDTH = (RADIUS + 0.82) * 1.1; // disc radius plus breathing room

function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);

  useEffect(() => {
    if (!width || !height) return;
    const aspect = width / height;
    const tanHalfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect;
    // Depth of the disc's centre (its widest line) when the camera is `d` away from LOOK_AT.
    const centreOffset = LOOK_AT.dot(VIEW_DIR);
    const needed = DISC_HALF_WIDTH / tanHalfH - centreOffset;
    const distance = Math.max(BASE_DISTANCE, needed);
    camera.position.copy(LOOK_AT).addScaledVector(VIEW_DIR, distance);
    camera.lookAt(LOOK_AT);
    camera.updateProjectionMatrix();
  }, [camera, width, height]);

  return null;
}

export default function Turntable({ items, state, accent, active }: { items: { url: string; scale: number }[]; state: RefObject<TurntableState>; accent: string; active: boolean }) {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={[1, 1.6]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 1.45, RADIUS + 3.7], fov: FOV }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      <CameraRig />      <ambientLight intensity={0.35} />
      <spotLight position={[0, 4, RADIUS + 1.2]} angle={0.45} penumbra={0.8} intensity={14} distance={9} />
      <directionalLight position={[3, 5, 4]} intensity={1.7} />
      <StudioEnvironment accent={accent} />
      <ContactShadows position={[0, 0.006, 0]} opacity={0.75} scale={8} blur={2} far={1.2} resolution={512} />
      <Wheel items={items} state={state} accent={accent} />
    </Canvas>
  );
}
