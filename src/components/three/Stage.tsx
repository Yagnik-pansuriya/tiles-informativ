"use client";

import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer } from "@react-three/drei";
import { Suspense, type ReactNode } from "react";

type StageProps = {
  children: ReactNode;
  camera?: [number, number, number];
  fov?: number;
  accent?: string;
  shadowOpacity?: number;
  className?: string;
  // "none" lets drags rotate in every direction on touch screens (fullscreen viewer);
  // "pan-y" keeps vertical page scrolling working for in-page canvases.
  touchAction?: "pan-y" | "none";
};

// Shared studio: transparent canvas, local light-former environment (no network HDRs), soft contact shadow.
export default function Stage({ children, camera = [1.7, 1.05, 2.4], fov = 30, accent = "#d6b98c", shadowOpacity = 0.5, className, touchAction = "pan-y" }: StageProps) {
  return (
    <Canvas
      className={className}
      dpr={[1, 1.75]}
      camera={{ position: camera, fov, near: 0.05, far: 50 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      style={{ touchAction }}
    >
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 5, 3]} intensity={1.6} />
      <StudioEnvironment accent={accent} />
      <ContactShadows position={[0, 0, 0]} opacity={shadowOpacity} scale={4} blur={2.6} far={1.4} resolution={512} />
      <Suspense fallback={null}>{children}</Suspense>
    </Canvas>
  );
}

// Local light-former environment: gives chrome, gold and glaze something to reflect without network HDRs.
export function StudioEnvironment({ accent = "#d6b98c" }: { accent?: string }) {
  return (
    <Environment resolution={256} frames={1}>
      {/* Neutral studio base so chrome and gold reflect something other than black */}
      <color attach="background" args={["#4a4844"]} />
      <Lightformer form="rect" intensity={1.6} position={[0, -2, 3]} rotation-x={Math.PI / 3} scale={[10, 3, 1]} color="#d8d2c8" />
      <Lightformer form="rect" intensity={2.4} position={[0, 4, 2]} rotation-x={-Math.PI / 3} scale={[8, 2, 1]} />
      <Lightformer form="rect" intensity={1.2} position={[-4, 1.5, 1]} rotation-y={Math.PI / 2} scale={[5, 2, 1]} />
      <Lightformer form="rect" intensity={0.8} position={[4, 1, -1]} rotation-y={-Math.PI / 2} scale={[5, 2, 1]} />
      <Lightformer form="ring" intensity={1.4} color={accent} position={[2.5, 1.5, -3]} scale={2.5} />
    </Environment>
  );
}
