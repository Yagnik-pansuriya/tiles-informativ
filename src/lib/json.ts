// Prisma Json columns come back as unknown; coerce them into typed arrays safely.
export function asArray<T>(value: unknown, pick: (item: Record<string, unknown>) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  const out: T[] = [];
  for (const item of value) {
    if (item && typeof item === "object") {
      const picked = pick(item as Record<string, unknown>);
      if (picked) out.push(picked);
    }
  }
  return out;
}

export function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.length > 0) : [];
}

const s = (v: unknown) => (typeof v === "string" ? v : "");

export const pickFeature = (i: Record<string, unknown>) =>
  s(i.title) ? { title: s(i.title), description: s(i.description) } : null;
export const pickSpec = (i: Record<string, unknown>) =>
  s(i.label) ? { label: s(i.label), value: s(i.value) } : null;
export const pickFinish = (i: Record<string, unknown>) =>
  s(i.name) ? { name: s(i.name), hex: /^#[0-9a-f]{6}$/i.test(s(i.hex)) ? s(i.hex) : "#ffffff" } : null;
export const pickHighlight = (i: Record<string, unknown>) =>
  s(i.title) ? { title: s(i.title), body: s(i.body), image: s(i.image) || undefined } : null;
