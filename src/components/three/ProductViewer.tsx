"use client";

import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref } from "react";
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

export type FinishChoice = { name: string; hex: string; hex2?: string };
export type ModelInfo = { hasLid: boolean; colors: FinishChoice[]; defaultColor: number };

type Props = {
  finish?: FinishChoice;
  url: string;
  scale?: number;
  accent?: string;
  lidOpen: boolean;
  autoRotate: boolean;
  apiRef: Ref<ViewerApi>;
  onReady?: (info: ModelInfo) => void;
  onInteract?: () => void;
};

// Fullscreen product viewer: preset views, zoom, auto-rotate and an opening seat lid (when the GLB has a "Lid_Pivot").
export default function ProductViewer({ url, scale = 1, accent, ...rest }: Props) {
  return (
    <Stage accent={accent} className="!absolute inset-0" touchAction="none">
      <Rig url={url} scale={scale} {...rest} />
    </Stage>
  );
}

function Rig({ url, scale = 1, finish, lidOpen, autoRotate, apiRef, onReady, onInteract }: Omit<Props, "accent">) {
  const object = useNormalizedModel(url, scale);
  // Only the full screen instance receives a finish. GLTFLoader shares
  // materials between the story, viewer and other instances of the same GLB.
  const palette = useMemo(() => {
    let colors: FinishChoice[] = [];
    let defaultColor = 0;
    object.traverse((node) => {
      const options = node.userData.colors;
      if (!Array.isArray(options)) return;
      colors = options.filter((f) => typeof f?.name === "string" && /^#[0-9a-f]{6}$/i.test(f.hex) && (!f.hex2 || /^#[0-9a-f]{6}$/i.test(f.hex2)));
      defaultColor = colors[node.userData.defaultColor] ? node.userData.defaultColor : 0;
    });
    return { colors, defaultColor };
  }, [object]);

  useEffect(() => {
    if (!finish) return;
    const cleanup: Array<() => void> = [];
    object.traverse((mesh) => {
      if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial)) return;
      const original = mesh.material;
      const name = original.name;
      if (!["Ceramic_Body", "Seat_Colour", "Accent_Line"].includes(name)) return;
      const secondary = name === "Accent_Line" || (name === "Seat_Colour" && url.endsWith("/opal.glb"));
      const copy = original.clone();
      copy.color.set(secondary && finish.hex2 ? finish.hex2 : finish.hex);
      mesh.material = copy;
      cleanup.push(() => {
        mesh.material = original;
        copy.dispose();
      });
    });
    return () => cleanup.forEach((restore) => restore());
  }, [object, finish, url]);

  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / s.size.height);
  const controls = useRef<OrbitControlsImpl>(null);

  // Measure both poses once. A clone shares geometry but lets us measure the
  // raised lid without moving the visible hinge mid-animation.
  const { lid, closedBox, openBox } = useMemo(() => {
    const closedBox = new THREE.Box3().setFromObject(object);
    const node = object.getObjectByName("Lid_Pivot");
    if (!node) return { lid: null, closedBox, openBox: closedBox };
    const closed = node.quaternion.clone();
    const degrees = Number.isFinite(node.userData.openAngle) ? node.userData.openAngle : 100;
    const open = closed.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), THREE.MathUtils.degToRad(-degrees)));
    const raised = object.clone();
    raised.getObjectByName("Lid_Pivot")!.quaternion.copy(open);
    const openBox = new THREE.Box3().setFromObject(raised);
    return { lid: { node, closed, open }, closedBox, openBox };
  }, [object]);

  const box = lidOpen ? openBox : closedBox;
  const { center, fitDist } = useMemo(() => {
    const size = box.getSize(new THREE.Vector3());
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const max = Math.max(size.x, size.y, size.z);
    const dist = Math.max((max * 0.8) / t, (Math.max(size.x, size.z) * 0.75) / (t * Math.min(aspect, 1)));
    return { center: box.getCenter(new THREE.Vector3()), fitDist: dist };
  }, [box, camera.fov, aspect]);

  const lidT = useRef(0);

  useEffect(() => {
    onReady?.({ hasLid: !!lid, ...palette });
  }, [lid, onReady, palette]);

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

  // Keep the selected viewing angle while tracking the changing lid height.
  const previousPose = useRef(lidOpen);
  useEffect(() => {
    if (previousPose.current !== lidOpen && controls.current) {
      previousPose.current = lidOpen;
      const direction = (goal.current ?? camera.position).clone().sub(controls.current.target).normalize();
      goal.current = center.clone().addScaledVector(direction, fitDist);
      return;
    }
    camera.position.copy(viewPosition("iso"));
    controls.current?.target.copy(center);
    controls.current?.update();
    goal.current = null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center, fitDist, lidOpen, camera]);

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
