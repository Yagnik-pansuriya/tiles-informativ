"use client";

import { createUserAction, resetUserPasswordAction } from "@/app/admin/_actions/users";
import { changePasswordAction } from "@/app/admin/_actions/auth";
import ActionForm, { SubmitButton } from "./ActionForm";
import { Field } from "./ui";

export function CreateUserForm() {
  return (
    <ActionForm action={createUserAction} className="grid gap-4 sm:grid-cols-2">
      {() => (
        <>
          <Field label="Name">
            <input name="name" className="a-input" required />
          </Field>
          <Field label="Email">
            <input name="email" type="email" className="a-input" required />
          </Field>
          <Field label="Role">
            <select name="role" className="a-input" defaultValue="EDITOR">
              <option value="EDITOR">Editor — content & settings</option>
              <option value="SUPER_ADMIN">Super admin — also manages users</option>
            </select>
          </Field>
          <Field label="Temporary password" hint="Min 8 chars, letters and numbers.">
            <input name="password" type="password" autoComplete="new-password" className="a-input" required />
          </Field>
          <div className="sm:col-span-2">
            <SubmitButton>Create user</SubmitButton>
          </div>
        </>
      )}
    </ActionForm>
  );
}

export function ResetPasswordForm({ id }: { id: string }) {
  return (
    <ActionForm action={resetUserPasswordAction} className="flex w-full gap-2 sm:w-auto">
      {() => (
        <>
          <input type="hidden" name="id" value={id} />
          <input name="password" type="password" autoComplete="new-password" placeholder="New password" className="a-input min-w-0 flex-1 !py-1.5 sm:!w-40 sm:flex-none" />
          <SubmitButton className="a-btn !py-1.5">Reset</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}

export function ChangePasswordForm() {
  return (
    <ActionForm action={changePasswordAction} className="max-w-md space-y-4">
      {() => (
        <>
          <Field label="Current password">
            <input name="current" type="password" autoComplete="current-password" className="a-input" />
          </Field>
          <Field label="New password" hint="Min 8 chars, letters and numbers.">
            <input name="next" type="password" autoComplete="new-password" className="a-input" />
          </Field>
          <Field label="Confirm new password">
            <input name="confirm" type="password" autoComplete="new-password" className="a-input" />
          </Field>
          <SubmitButton>Update password</SubmitButton>
        </>
      )}
    </ActionForm>
  );
}
