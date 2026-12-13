import Link from "next/link";
import { NewCatalogueForm } from "@/components/admin/catalogue/CatalogueForm";
import { PageTitle } from "@/components/admin/ui";

// Admin pages are per-request (session-gated); opt out of instant-navigation validation.
export const instant = false;

export default function NewCatalogue() {
  return (
    <>
      <PageTitle
        title="New catalogue"
        description="Give it a name; you'll upload the PDF and place QR codes on the next screen."
        actions={
          <Link href="/admin/catalogue" className="a-btn">
            ← Back
          </Link>
        }
      />
      <NewCatalogueForm />
    </>
  );
}
