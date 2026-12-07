"use client";

import { Float, OrbitControls } from "@react-three/drei";
import Stage from "./Stage";
import NormalizedModel from "./NormalizedModel";

type Props = {
  url: string;
  scale?: number;
  interactive?: boolean;
  autoRotate?: boolean;
  float?: boolean;
  accent?: string;
  className?: string;
};

// Interactive (orbit/zoom) or ambient (auto-rotate) viewer for a single GLB.
export default function ModelViewer({ url, scale = 1, interactive = true, autoRotate = true, float = false, accent, className }: Props) {
  const model = <NormalizedModel url={url} scale={scale} />;
  return (
    <Stage accent={accent} className={className}>
      {float ? (
        <Float speed={1.4} rotationIntensity={0.25} floatIntensity={0.35} floatingRange={[0, 0.06]}>
          {model}
        </Float>
      ) : (
        model
      )}
      <OrbitControls
        makeDefault
        target={[0, 0.38 * scale, 0]}
        enablePan={false}
        enableZoom={interactive}
        enableRotate={interactive}
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
        minDistance={1.2}
        maxDistance={5}
        minPolarAngle={0.2}
        maxPolarAngle={Math.PI / 2.05}
        enableDamping
      />
    </Stage>
  );
}
