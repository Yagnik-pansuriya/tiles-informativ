"use client";

import { useState } from "react";
import MediaPicker from "./MediaPicker";

type FieldDef = { key: string; label: string; type?: "text" | "textarea" | "color" | "image"; placeholder?: string };
type Row = Record<string, string>;

// Editable list of small objects (features, specs, finishes…). Serialises to a hidden JSON input,
// or reports changes through onChange when used inside a larger client form.
export default function Repeater({
  name,
  fields,
  defaultValue,
  onChange,
  addLabel = "Add item",
  max = 30,
  columns = 2,
}: {
  name?: string;
  fields: FieldDef[];
  defaultValue: Row[];
  onChange?: (rows: Row[]) => void;
  addLabel?: string;
  max?: number;
  columns?: 1 | 2 | 3;
}) {
  const [rows, setRows] = useState<Row[]>(defaultValue.map((r) => ({ ...r })));
  const update = (next: Row[]) => {
    setRows(next);
    onChange?.(next);
  };
  const blank = () => Object.fromEntries(fields.map((f) => [f.key, f.type === "color" ? "#ffffff" : ""]));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  };
  const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }[columns];

  return (
    <div className="space-y-3">
      {name && <input type="hidden" name={name} value={JSON.stringify(rows)} />}
      {rows.map((row, i) => (
        <div key={i} className="rounded-xl border border-line p-3.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-medium text-muted">#{i + 1}</span>
            <div className="flex gap-1">
              <button type="button" className="a-btn !px-2 !py-1" onClick={() => move(i, -1)} aria-label="Move up" disabled={i === 0}>
                ↑
              </button>
              <button type="button" className="a-btn !px-2 !py-1" onClick={() => move(i, 1)} aria-label="Move down" disabled={i === rows.length - 1}>
                ↓
              </button>
              <button type="button" className="a-btn a-btn-danger !px-2 !py-1" onClick={() => update(rows.filter((_, x) => x !== i))}>
                Remove
              </button>
            </div>
          </div>
          <div className={`grid gap-3 ${grid}`}>
            {fields.map((f) => {
              const set = (v: string) => update(rows.map((r, x) => (x === i ? { ...r, [f.key]: v } : r)));
              const full = f.type === "textarea" || f.type === "image";
              return (
                <div key={f.key} className={full ? "sm:col-span-full" : undefined}>
                  <label className="a-label">{f.label}</label>
                  {f.type === "textarea" ? (
                    <textarea className="a-input" rows={2} value={row[f.key] ?? ""} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} />
                  ) : f.type === "color" ? (
                    <div className="flex gap-2">
                      <input type="color" className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-transparent" value={row[f.key] || "#ffffff"} onChange={(e) => set(e.target.value)} />
                      <input className="a-input" value={row[f.key] ?? ""} onChange={(e) => set(e.target.value)} />
                    </div>
                  ) : f.type === "image" ? (
                    <MediaPicker kind="image" value={row[f.key] ?? ""} onChange={set} aspect="aspect-[16/7]" />
                  ) : (
                    <input className="a-input" value={row[f.key] ?? ""} placeholder={f.placeholder} onChange={(e) => set(e.target.value)} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {rows.length < max && (
        <button type="button" className="a-btn w-full border-dashed" onClick={() => update([...rows, blank()])}>
          + {addLabel}
        </button>
      )}
    </div>
  );
}
