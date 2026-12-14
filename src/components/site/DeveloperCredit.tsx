import { Phone } from "lucide-react";
import { PATHS } from "./SocialIcons";

// Hard-coded on purpose: the developer credit is not part of the admin-editable settings.
const DEVELOPER = {
  name: "Yagnik Pansuriya",
  phone: "8160472558",
  instagram: "yagnikpansuriya529",
};

export default function DeveloperCredit() {
  const link = "inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-fg/70 transition hover:border-primary hover:text-primary";
  return (
    <section className="container-x pb-16 pt-28 md:pt-40">
      <div
        className="flex flex-col gap-6 rounded-[var(--radius)] border border-line bg-surface/50 p-6 md:flex-row md:items-center md:justify-between md:p-8"
        data-reveal
      >
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted">Website developed by</p>
          <p className="mt-2 font-display text-2xl">{DEVELOPER.name}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`tel:+91${DEVELOPER.phone}`} className={link}>
            <Phone className="h-4 w-4" aria-hidden />
            +91 {DEVELOPER.phone}
          </a>
          <a href={`https://instagram.com/${DEVELOPER.instagram}`} target="_blank" rel="noopener noreferrer" className={link}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
              <path d={PATHS.instagram} />
            </svg>
            @{DEVELOPER.instagram}
          </a>
        </div>
      </div>
    </section>
  );
}
