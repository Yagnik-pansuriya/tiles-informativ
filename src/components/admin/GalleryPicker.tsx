"use client";

import { useEffect, useRef, useState } from "react";
import MediaLibrary from "./MediaLibrary";

// Ordered list of image URLs, serialised to a hidden JSON input.
export default function GalleryPicker({ name, defaultValue, onChange }: { name: string; defaultValue: string[]; onChange?: (items: string[]) => void }) {
  const [items, setItems] = useState<string[]>(defaultValue);
  const onChangeRef = useRef(onChange);
  const first = useRef(true);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChangeRef.current?.(items);
  }, [items]);
  const [open, setOpen] = useState(false);

  const move = (i: number, d: number) =>
    setItems((list) => {
      const next = [...list];
      const j = i + d;
      if (j < 0 || j >= next.length) return list;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((url, i) => (
          <li key={url + i} className="group relative aspect-square overflow-hidden rounded-xl border border-line">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/70 p-1.5 text-white opacity-0 transition group-hover:opacity-100 max-sm:opacity-100">
              <button type="button" className="px-2 text-xs" onClick={() => move(i, -1)} aria-label="Move left">
                ←
              </button>
              <button type="button" className="px-2 text-xs text-red-300" onClick={() => setItems((l) => l.filter((_, x) => x !== i))}>
                Remove
              </button>
              <button type="button" className="px-2 text-xs" onClick={() => move(i, 1)} aria-label="Move right">
                →
              </button>
            </div>
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[0.6rem] text-white">First</span>}
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid aspect-square w-full place-items-center rounded-xl border border-dashed border-line text-sm text-muted hover:border-fg/40 hover:text-fg"
          >
            + Add images
          </button>
        </li>
      </ul>
      {open && (
        <MediaLibrary
          kind="image"
          multiple
          onClose={() => setOpen(false)}
          onSelect={(urls) => {
            setItems((l) => [...l, ...urls.filter((u) => !l.includes(u))]);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
