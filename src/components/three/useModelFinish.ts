"use client";

import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import type { Finish } from "@/lib/types";

export type FinishChoice = Finish & { hex2?: string };
export type ModelPalette = { colors: FinishChoice[]; defaultColor: number };

function readPalette(object: THREE.Object3D) {
  let colors: FinishChoice[] = [];
  let defaultColor = 0;
  let product: string | undefined;
  object.traverse(({ userData }) => {
    if (!Array.isArray(userData.colors)) return;
    colors = userData.colors.filter(f => typeof f?.name === "string" && /^#[0-9a-f]{6}$/i.test(f.hex) && (!f.hex2 || /^#[0-9a-f]{6}$/i.test(f.hex2)));
    defaultColor = colors[userData.defaultColor] ? userData.defaultColor : 0;
    product = userData.product;
  });
  return { colors, defaultColor, product };
}

export function useModelFinish(object: THREE.Object3D, selected?: string) {
  const palette = useMemo(() => readPalette(object), [object]);
  const finish = palette.colors.find(c => c.name === selected);
  const { product } = palette;

  useLayoutEffect(() => {
    if (!finish) return;
    const colour = new THREE.Color(finish.hex);
    const light = colour.r * 0.2126 + colour.g * 0.7152 + colour.b * 0.0722 > 0.3;
    // GLTFLoader caches materials across scenes. Clone once per material
    // for this instance, keeping the original textures and glaze settings.
    const copies = new Map<THREE.MeshStandardMaterial, THREE.MeshStandardMaterial>();
    const restore: (() => void)[] = [];
    object.traverse(node => {
      if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial)) return;
      const original = node.material;
      const name = original.name;
      const mark = name === "Fired_Logo";
      if (!mark && !["Ceramic_Body", "Seat_Colour", "Accent_Line"].includes(name)) return;
      let copy = copies.get(original);
      if (!copy) {
        const secondary = name === "Accent_Line" || (name === "Seat_Colour" && product === "opal");
        copy = original.clone();
        copy.color.set(mark ? (light ? "#252525" : "#ffffff") : secondary && finish.hex2 ? finish.hex2 : finish.hex);
        copies.set(original, copy);
      }
      node.material = copy;
      restore.push(() => { node.material = original; });
    });
    return () => {
      restore.forEach(fn => fn());
      copies.forEach(copy => copy.dispose());
    };
  }, [object, finish, product]);

  return palette;
}
