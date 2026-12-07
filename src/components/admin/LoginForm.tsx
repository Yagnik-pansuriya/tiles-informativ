"use client";

import { useState } from "react";
import { loginAction } from "@/app/admin/_actions/auth";
import ActionForm, { SubmitButton } from "./ActionForm";

export default function LoginForm({ next }: { next?: string }) {
  const [show, setShow] = useState(false);
  return (
    <ActionForm action={loginAction} className="space-y-4" silent>
      {(state) => (
        <>
          <input type="hidden" name="next" value={next ?? ""} />
          <div>
            <label className="a-label" htmlFor="email">
              Email
            </label>
            <input id="email" name="email" type="email" autoComplete="username" required className="a-input !py-2.5" autoFocus />
          </div>
          <div>
            <label className="a-label" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="a-input !py-2.5 pr-16" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 px-2 text-xs text-muted hover:text-fg">
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          {state.message && !state.ok && (
            <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {state.errors?.form ?? state.message}
            </p>
          )}
          <SubmitButton className="a-btn a-btn-primary w-full !py-2.5">Sign in</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
