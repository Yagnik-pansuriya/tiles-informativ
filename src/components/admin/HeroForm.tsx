"use client";

import { useState } from "react";
import clsx from "clsx";
import { saveHeroAction } from "@/app/admin/_actions/hero";
import ActionForm, { SubmitButton } from "./ActionForm";
import MediaPicker from "./MediaPicker";
import { Card, Field, Input, Textarea, Toggle } from "./ui";

export type HeroFormValue = {
  id?: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  mediaType: string;
  mediaUrl: string | null;
  posterUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  overlayOpacity: number;
  align: string;
  isActive: boolean;
};

const TYPES = [
  { value: "IMAGE", label: "Image", hint: "JPG / PNG / WebP, 1920×1080 or larger" },
  { value: "VIDEO", label: "Video", hint: "MP4 / WebM, muted loop, ideally < 8 MB" },
  { value: "MODEL", label: "3D model", hint: "GLB model shown live and auto-rotating" },
] as const;

export default function HeroForm({ slide }: { slide: HeroFormValue }) {
  const [type, setType] = useState(slide.mediaType);
  const [media, setMedia] = useState(slide.mediaUrl ?? "");
  const [poster, setPoster] = useState(slide.posterUrl ?? "");
  const [title, setTitle] = useState(slide.title);
  const [eyebrow, setEyebrow] = useState(slide.eyebrow);
  const [subtitle, setSubtitle] = useState(slide.subtitle);
  const [overlay, setOverlay] = useState(slide.overlayOpacity);
  const [align, setAlign] = useState(slide.align);
  const kind = type === "VIDEO" ? "video" : type === "MODEL" ? "model" : "image";
  const previewImage = type === "IMAGE" ? media : poster;

  return (
    <ActionForm action={saveHeroAction} className="grid gap-6 xl:grid-cols-[1fr_340px]">
      {({ errors }) => (
        <>
          {slide.id && <input type="hidden" name="id" value={slide.id} />}
          <input type="hidden" name="mediaType" value={type} />
          <input type="hidden" name="align" value={align} />
          <div className="min-w-0 space-y-6">
            {/* Live preview */}
            <div className="relative aspect-[4/3] overflow-hidden sm:aspect-[16/8] rounded-2xl border border-line bg-black">
              {type === "VIDEO" && media ? (
                <video key={media} src={media} poster={poster || undefined} muted loop autoPlay playsInline className="absolute inset-0 h-full w-full object-cover" />
              ) : previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
              ) : type === "MODEL" ? (
                <div className="absolute inset-0 grid place-items-center text-xs text-muted">3D model renders live on the site</div>
              ) : null}
              <div
                className="absolute inset-0"
                style={{ background: `linear-gradient(${align === "center" ? "180deg" : "90deg"}, rgba(11,12,14,${Math.min(1, overlay + 0.3)}) 0%, rgba(11,12,14,${overlay}) 45%, transparent 100%)` }}
              />
              <div className={clsx("absolute inset-0 flex flex-col justify-center p-4 sm:p-6 md:p-10", align === "center" && "items-center text-center")}>
                <p className="text-[0.6rem] uppercase tracking-[0.3em] text-amber-300">{eyebrow}</p>
                <p className="mt-2 max-w-md font-[family-name:var(--f-cormorant)] text-2xl leading-none text-white sm:text-3xl md:text-5xl">{title || "Slide title"}</p>
                <p className="mt-3 max-w-sm text-xs text-white/70">{subtitle}</p>
              </div>
              <span className="absolute right-3 top-3 rounded bg-black/60 px-2 py-0.5 text-[0.65rem] text-white">Preview</span>
            </div>

            <Card title="Text">
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Eyebrow (small label)">
                    <Input name="eyebrow" value={eyebrow} onChange={(e) => setEyebrow(e.target.value)} maxLength={80} />
                  </Field>
                  <Field label="Title *" error={errors?.title}>
                    <Input name="title" value={title} onChange={(e) => setTitle(e.target.value)} error={errors?.title} maxLength={140} />
                  </Field>
                </div>
                <Field label="Subtitle">
                  <Textarea name="subtitle" rows={2} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} maxLength={400} />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Button label">
                    <Input name="ctaLabel" defaultValue={slide.ctaLabel ?? ""} placeholder="Explore products" />
                  </Field>
                  <Field label="Button link">
                    <Input name="ctaHref" defaultValue={slide.ctaHref ?? ""} placeholder="/products" />
                  </Field>
                </div>
              </div>
            </Card>
            <div className="sticky bottom-3 z-20 flex justify-end xl:hidden">
              <SubmitButton className="a-btn a-btn-primary !px-6 !py-2.5 shadow-2xl">{slide.id ? "Save slide" : "Create slide"}</SubmitButton>
            </div>
          </div>

          <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
            <Card title="Background media">
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-line p-1">
                  {TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => {
                        setType(t.value);
                        setMedia("");
                      }}
                      className={clsx("rounded-lg px-2 py-1.5 text-xs", type === t.value ? "bg-primary text-white" : "text-muted hover:text-fg")}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-muted">{TYPES.find((t) => t.value === type)?.hint}</p>
                <MediaPicker key={type} name="mediaUrl" kind={kind} value={media} onChange={setMedia} error={errors?.mediaUrl} />
                {type !== "IMAGE" && (
                  <Field label={type === "VIDEO" ? "Poster image (shown while video loads)" : "Backdrop image (optional)"}>
                    <MediaPicker name="posterUrl" kind="image" value={poster} onChange={setPoster} />
                  </Field>
                )}
              </div>
            </Card>
            <Card title="Layout">
              <div className="space-y-4">
                <Field label={`Dark overlay · ${Math.round(overlay * 100)}%`} hint="Keeps text readable over bright media.">
                  <input type="range" name="overlayOpacity" min="0" max="1" step="0.05" value={overlay} onChange={(e) => setOverlay(Number(e.target.value))} className="w-full accent-[var(--primary)]" />
                </Field>
                <Field label="Text alignment">
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-line p-1">
                    {["left", "center"].map((a) => (
                      <button key={a} type="button" onClick={() => setAlign(a)} className={clsx("rounded-lg py-1.5 text-xs capitalize", align === a ? "bg-fg/15" : "text-muted")}>
                        {a}
                      </button>
                    ))}
                  </div>
                </Field>
                <Toggle name="isActive" label="Active" description="Show this slide on the home page" defaultChecked={slide.isActive} />
                <SubmitButton className="a-btn a-btn-primary w-full !py-2.5">{slide.id ? "Save slide" : "Create slide"}</SubmitButton>
              </div>
            </Card>
          </aside>
        </>
      )}
    </ActionForm>
  );
}
