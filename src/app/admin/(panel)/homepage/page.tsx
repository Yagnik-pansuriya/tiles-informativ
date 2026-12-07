import HomepageForm from "@/components/admin/HomepageForm";
import { PageTitle } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function HomepageAdmin() {
  const { home } = await getSettings();
  return (
    <>
      <PageTitle title="Home page" description="Choose which sections appear, in what order, and edit their text. Hero slides are managed in Hero banners." />
      <HomepageForm initial={{ home }} />
    </>
  );
}
