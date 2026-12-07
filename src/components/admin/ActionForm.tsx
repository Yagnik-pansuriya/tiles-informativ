"use client";

import { createContext, startTransition, useActionState, useContext, type ReactNode } from "react";
import { toast } from "sonner";
import { initialState, type ActionState } from "@/app/admin/_actions/types";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

const PendingContext = createContext(false);

// Form wrapper for server actions. Submits through a transition (instead of <form action>)
// so React doesn't reset the inputs after a failed validation, and toasts the result.
export default function ActionForm({
  action,
  children,
  className,
  silent = false,
}: {
  action: Action;
  children: (state: ActionState) => ReactNode;
  className?: string;
  silent?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(async (prev: ActionState, formData: FormData) => {
    const result = await action(prev, formData);
    if (result?.message && !silent) (result.ok ? toast.success : toast.error)(result.message);
    return result;
  }, initialState);

  return (
    <form
      className={className}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => dispatch(formData));
      }}
    >
      <PendingContext.Provider value={pending}>{children(state)}</PendingContext.Provider>
    </form>
  );
}

export function SubmitButton({ children, className = "a-btn a-btn-primary" }: { children: ReactNode; className?: string }) {
  const pending = useContext(PendingContext);
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
      {children}
    </button>
  );
}
