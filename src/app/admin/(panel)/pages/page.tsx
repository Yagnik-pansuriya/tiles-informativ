import PagesForm from "@/components/admin/PagesForm";
import { PageTitle } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function PagesAdmin() {
  const { about, contact, social } = await getSettings();
  return (
    <>
      <PageTitle title="About & contact" description="Content of the About page, contact details and social links." />
      <PagesForm initial={{ about, contact, social }} />
    </>
  );
}
