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
      <Card className="mb-6 overflow-x-auto">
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
                <td>{u.role === "SUPER_ADMIN" ? <Badge tone="blue">Super admin</Badge> : <Badge>Editor</Badge>}</td>
                <td>
                  {!u.isActive ? <Badge tone="red">Disabled</Badge> : u.lockedUntil && u.lockedUntil > new Date() ? <Badge tone="amber">Locked</Badge> : <Badge tone="green">Active</Badge>}
                </td>
                <td className="text-xs text-muted">{u.lastLoginAt ? u.lastLoginAt.toLocaleString() : "Never"}</td>
                <td>
                  {u.id !== me.id && (
                    <div className="flex flex-wrap justify-end gap-2">
                      <ResetPasswordForm id={u.id} />
                      <form action={toggleUserAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <ConfirmButton className="a-btn !py-1.5">{u.isActive ? "Disable" : "Enable"}</ConfirmButton>
                      </form>
                      <form action={deleteUserAction}>
                        <input type="hidden" name="id" value={u.id} />
                        <ConfirmButton className="a-btn a-btn-danger !py-1.5" confirm={`Delete ${u.email}?`}>
                          Delete
                        </ConfirmButton>
                      </form>
                    </div>
                  )}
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
