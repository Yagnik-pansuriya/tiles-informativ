import FooterForm from "@/components/admin/FooterForm";
import { PageTitle } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function FooterAdmin() {
  const { footer, brand } = await getSettings();
  return (
    <>
      <PageTitle title="Footer" description="Choose what the site footer shows and edit its text and links. Changes go live when you save." />
      <FooterForm initial={{ footer, brand }} />
    </>
  );
}
