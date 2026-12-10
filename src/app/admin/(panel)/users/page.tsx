import clsx from "clsx";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { CreateUserForm, ResetPasswordForm } from "@/components/admin/UserForms";
import { Badge, Card, PageTitle } from "@/components/admin/ui";
import { requireSuperAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { deleteUserAction, toggleUserAction } from "../../_actions/users";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function UsersAdmin() {
  const me = await requireSuperAdmin();
  const users = await db.adminUser.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageTitle title="Admin users" description="People who can sign in to this panel." />
      <ul className="mb-6 space-y-3 md:hidden">
        {users.map((u) => (
          <li key={u.id} className="a-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {u.name} {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
                </p>
                <p className="truncate text-xs text-muted">{u.email}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <RoleBadge role={u.role} />
                <StatusBadge u={u} />
              </div>
            </div>
            <p className="mt-2 text-xs text-muted">Last sign-in: {u.lastLoginAt ? u.lastLoginAt.toLocaleString() : "Never"}</p>
            {u.id !== me.id && <UserActions id={u.id} email={u.email} isActive={u.isActive} className="mt-3 border-t border-line pt-3" />}
          </li>
        ))}
      </ul>
      <Card className="mb-6 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr>
              <th className="pb-2 font-medium">User</th>
              <th className="pb-2 font-medium">Role</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pb-2 font-medium">Last sign-in</th>
              <th className="pb-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3">
                  <p className="font-medium">
                    {u.name} {u.id === me.id && <span className="text-xs text-muted">(you)</span>}
                  </p>
                  <p className="text-xs text-muted">{u.email}</p>
                </td>
                <td>
                  <RoleBadge role={u.role} />
                </td>
                <td>
                  <StatusBadge u={u} />
                </td>
                <td className="text-xs text-muted">{u.lastLoginAt ? u.lastLoginAt.toLocaleString() : "Never"}</td>
                <td>
                  {u.id !== me.id && <UserActions id={u.id} email={u.email} isActive={u.isActive} className="justify-end" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Card title="Add a user">
        <CreateUserForm />
      </Card>
    </>
  );
}

function RoleBadge({ role }: { role: string }) {
  return role === "SUPER_ADMIN" ? <Badge tone="blue">Super admin</Badge> : <Badge>Editor</Badge>;
}

function StatusBadge({ u }: { u: { isActive: boolean; lockedUntil: Date | null } }) {
  if (!u.isActive) return <Badge tone="red">Disabled</Badge>;
  if (u.lockedUntil && u.lockedUntil > new Date()) return <Badge tone="amber">Locked</Badge>;
  return <Badge tone="green">Active</Badge>;
}

function UserActions({ id, email, isActive, className }: { id: string; email: string; isActive: boolean; className?: string }) {
  return (
    <div className={clsx("flex flex-wrap gap-2", className)}>
      <ResetPasswordForm id={id} />
      <form action={toggleUserAction}>
        <input type="hidden" name="id" value={id} />
        <ConfirmButton className="a-btn !py-1.5">{isActive ? "Disable" : "Enable"}</ConfirmButton>
      </form>
      <form action={deleteUserAction}>
        <input type="hidden" name="id" value={id} />
        <ConfirmButton className="a-btn a-btn-danger !py-1.5" confirm={`Delete ${email}?`}>
          Delete
        </ConfirmButton>
      </form>
    </div>
  );
}
