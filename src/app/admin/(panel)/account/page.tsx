import ConfirmButton from "@/components/admin/ConfirmButton";
import { ChangePasswordForm } from "@/components/admin/UserForms";
import { Card, PageTitle } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/dal";
import { logoutEverywhereAction } from "../../_actions/auth";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function AccountPage() {
  const me = await requireAdmin();
  return (
    <>
      <PageTitle title="My account" description={`${me.name} · ${me.email}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Change password">
          <ChangePasswordForm />
        </Card>
        <Card title="Sessions" description="Sign out of every browser and device where you are logged in.">
          <form action={logoutEverywhereAction}>
            <ConfirmButton className="a-btn a-btn-danger" confirm="Sign out everywhere, including this device?">
              Sign out everywhere
            </ConfirmButton>
          </form>
        </Card>
      </div>
    </>
  );
}
