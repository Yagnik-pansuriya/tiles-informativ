import type { Metadata } from "next";
import { Download, Eye, QrCode } from "lucide-react";
import PageHeader from "@/components/site/PageHeader";
import PageTransition from "@/components/site/PageTransition";
import { getCatalogues, getSettings } from "@/lib/data";
import { buildMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return buildMetadata(settings, {
    title: settings.catalogue.pageTitle || "Catalogue",
    description: settings.catalogue.pageIntro || undefined,
    path: "/catalogue",
  });
}

export default async function CataloguePage() {
  const [catalogues, { catalogue: copy }] = await Promise.all([getCatalogues(), getSettings()]);
  return (
    <PageTransition>
      <PageHeader eyebrow="Catalogue" title={copy.pageTitle || "Download our catalogue"} intro={copy.pageIntro || undefined} />
      <section className="container-x pb-10">
        {catalogues.length === 0 ? (
          <p className="text-muted">The catalogue will be available here soon.</p>
        ) : (
          <ul className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
            {catalogues.map((c) => (
              <li key={c.id} className="group overflow-hidden rounded-[var(--radius)] border border-line bg-surface/50" data-reveal>
                {/* Plain <a>: the PDF is a file download, not a page. */}
                <a href={`/catalogue/${c.slug}/download?view=1`} target="_blank" rel="noopener" className="block aspect-[3/4] overflow-hidden bg-fg/5">
                  {c.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.coverImage} alt={c.title} className="h-full w-full object-cover transition-transform duration-700 ease-out-expo group-hover:scale-[1.03]" loading="lazy" />
                  ) : (
                    <span className="flex h-full items-center justify-center font-display text-3xl text-fg/40">{c.title}</span>
                  )}
                </a>
                <div className="p-6">
                  <h2 className="font-display text-2xl">{c.title}</h2>
                  {c.description && <p className="mt-2 text-sm leading-relaxed text-fg/70">{c.description}</p>}
                  <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                    <QrCode className="h-3.5 w-3.5" />
                    {c.pageCount ? `${c.pageCount} pages · ` : ""}
                    {c.sizeMb ? `${c.sizeMb} MB · ` : ""}scan any product to open it online
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a href={`/catalogue/${c.slug}/download`} className="btn-primary" download>
                      <Download className="h-4 w-4" /> Download PDF
                    </a>
                    <a href={`/catalogue/${c.slug}/download?view=1`} target="_blank" rel="noopener" className="btn-ghost">
                      <Eye className="h-4 w-4" /> View online
                    </a>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </PageTransition>
  );
}
