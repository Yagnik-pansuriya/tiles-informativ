"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

// Submit button for small server-action forms; asks for confirmation when `confirm` is set.
export default function ConfirmButton({ children, confirm, className = "a-btn" }: { children: ReactNode; confirm?: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      className={className}
      disabled={pending}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
