import NavigationForm from "@/components/admin/NavigationForm";
import { PageTitle } from "@/components/admin/ui";
import { getSettings } from "@/lib/data";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default async function NavigationAdmin() {
  const { nav } = await getSettings();
  return (
    <>
      <PageTitle title="Header menu" description="Turn each menu link on or off, rename it and change its order. Changes go live when you save." />
      <NavigationForm initial={{ nav }} />
    </>
  );
}
