"use client";

import { Html, OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import Stage from "./Stage";
import { useNormalizedModel } from "./NormalizedModel";

export type ViewName = "iso" | "front" | "side" | "back" | "top";

// Camera directions from the model centre. Models face +Z (front).
const VIEWS: Record<ViewName, [number, number, number]> = {
  iso: [0.9, 0.55, 1.0],
  front: [0, 0.18, 1.35],
  side: [1.35, 0.15, 0.001],
  back: [-0.5, 0.25, -1.2],
  top: [0.0001, 1.35, 0.02],
};

export type ViewerApi = {
  setView: (v: ViewName) => void;
  zoom: (factor: number) => void;
};

type Props = {
  url: string;
  scale?: number;
  accent?: string;
  lidOpen: boolean;
  autoRotate: boolean;
  apiRef: Ref<ViewerApi>;
  onReady?: (info: { hasLid: boolean }) => void;
  onInteract?: () => void;
};

// Fullscreen product viewer: preset views, zoom, auto-rotate and an opening seat lid (when the GLB has a "Lid_Pivot").
export default function ProductViewer({ url, scale = 1, accent, ...rest }: Props) {
  return (
    <Stage accent={accent} className="!absolute inset-0" touchAction="none">
      <Suspense
        fallback={
          <Html center>
            <p className="whitespace-nowrap text-sm text-muted">Loading 3D model…</p>
          </Html>
        }
      >
        <Rig url={url} scale={scale} {...rest} />
      </Suspense>
    </Stage>
  );
}

function Rig({ url, scale = 1, lidOpen, autoRotate, apiRef, onReady, onInteract }: Omit<Props, "accent">) {
  const object = useNormalizedModel(url, scale);
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / s.size.height);
  const controls = useRef<OrbitControlsImpl>(null);

  // Model bounds → orbit centre and a framing distance that also fits narrow (portrait) screens.
  const { center, fitDist } = useMemo(() => {
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const max = Math.max(size.x, size.y, size.z);
    const dist = Math.max((max * 0.8) / t, (Math.max(size.x, size.z) * 0.75) / (t * Math.min(aspect, 1)));
    return { center: box.getCenter(new THREE.Vector3()), fitDist: dist };
  }, [object, camera.fov, aspect]);

  // Seat lid hinge (closets only).
  const lid = useMemo(() => {
    const node = object.getObjectByName("Lid_Pivot");
    if (!node) return null;
    const closed = node.quaternion.clone();
    const open = closed.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(-100)));
    return { node, closed, open };
  }, [object]);

  const lidT = useRef(0);

  useEffect(() => {
    onReady?.({ hasLid: !!lid });
  }, [lid, onReady]);

  // Camera animation goal (null = user is in control).
  const goal = useRef<THREE.Vector3 | null>(null);
  const viewPosition = (v: ViewName) => center.clone().addScaledVector(new THREE.Vector3(...VIEWS[v]).normalize(), fitDist);

  useImperativeHandle(apiRef, () => ({
    setView: (v) => {
      goal.current = viewPosition(v);
    },
    zoom: (factor) => {
      const target = controls.current?.target ?? center;
      const from = goal.current ?? camera.position;
      const offset = from.clone().sub(target);
      const len = THREE.MathUtils.clamp(offset.length() * factor, fitDist * 0.35, fitDist * 2.2);
      goal.current = target.clone().add(offset.setLength(len));
    },
  }));

  // Frame the model on load and whenever the screen shape changes.
  useEffect(() => {
    camera.position.copy(viewPosition("iso"));
    controls.current?.target.copy(center);
    controls.current?.update();
    goal.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center, fitDist]);

  useFrame((_, delta) => {
    const k = 1 - Math.pow(0.001, delta);
    if (goal.current) {
      camera.position.lerp(goal.current, k);
      controls.current?.target.lerp(center, k);
      if (camera.position.distanceTo(goal.current) < fitDist * 0.002) goal.current = null;
    }
    if (lid) {
      const want = lidOpen ? 1 : 0;
      // Soft close: closing is slower than opening.
      lidT.current += (want - lidT.current) * Math.min(1, delta * (lidOpen ? 6 : 3));
      lid.node.quaternion.slerpQuaternions(lid.closed, lid.open, lidT.current);
    }
  });

  return (
    <>
      <primitive object={object} />
      <OrbitControls
        ref={controls}
        makeDefault
        target={center}
        enablePan={false}
        autoRotate={autoRotate}
        autoRotateSpeed={1.2}
        minDistance={fitDist * 0.35}
        maxDistance={fitDist * 2.2}
        enableDamping
        onStart={() => {
          goal.current = null;
          onInteract?.();
        }}
      />
    </>
  );
}
