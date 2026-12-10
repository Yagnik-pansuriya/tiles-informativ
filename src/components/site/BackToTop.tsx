"use client";

export default function BackToTop() {
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className="icon-btn !h-9 !w-9"
      aria-label="Back to top"
    >
      ↑
    </button>
  );
}
