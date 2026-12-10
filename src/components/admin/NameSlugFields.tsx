"use client";

import { useState } from "react";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

// Name input that keeps the URL slug in sync until the slug is edited by hand.
export default function NameSlugFields({
  defaultName,
  defaultSlug,
  prefix,
  errors,
  onNameChange,
  nameLabel = "Name",
}: {
  defaultName: string;
  defaultSlug: string;
  prefix: string;
  errors?: Record<string, string>;
  onNameChange?: (name: string) => void;
  nameLabel?: string;
}) {
  const [name, setName] = useState(defaultName);
  const [slug, setSlug] = useState(defaultSlug);
  const [touched, setTouched] = useState(!!defaultSlug);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="a-label">{nameLabel} *</label>
        <input
          name="name"
          className="a-input"
          value={name}
          required
          aria-invalid={!!errors?.name || undefined}
          onChange={(e) => {
            setName(e.target.value);
            onNameChange?.(e.target.value);
            if (!touched) setSlug(slugify(e.target.value));
          }}
        />
        {errors?.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
      </div>
      <div>
        <label className="a-label">URL slug</label>
        <div className="flex items-center overflow-hidden rounded-[10px] border border-line focus-within:border-primary/70">
          <span className="whitespace-nowrap bg-fg/5 px-2.5 py-2 text-xs text-muted">{prefix}</span>
          <input
            name="slug"
            className="w-full bg-transparent px-2.5 py-2 text-sm outline-none"
            value={slug}
            onChange={(e) => {
              setTouched(true);
              setSlug(slugify(e.target.value));
            }}
          />
        </div>
        {errors?.slug ? <p className="mt-1 text-xs text-red-600">{errors.slug}</p> : <p className="mt-1 text-xs text-muted">Changing a live slug breaks old links.</p>}
      </div>
    </div>
  );
}
