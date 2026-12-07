import AppearanceForm from "@/components/admin/AppearanceForm";
import { PageTitle } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function AppearancePage() {
  const { brand, theme } = await getSettings();
  return (
    <>
      <PageTitle title="Brand & theme" description="Name, logo, colours, fonts and effects of the public website." />
      <AppearanceForm initial={{ brand, theme }} />
    </>
  );
}
