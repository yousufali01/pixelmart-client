import Link from "next/link";

interface LegalSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

/** Shared shell for Privacy / Terms pages: content column + sticky TOC. */
export function LegalPage({
  title,
  description,
  updated,
  sections,
}: {
  title: string;
  description: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="max-w-3xl">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Legal
        </span>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Last updated: <time dateTime="2026-12-01">{updated}</time>
        </p>
        <p className="mt-4 leading-relaxed text-muted-foreground">{description}</p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_260px]">
        <div className="min-w-0 max-w-3xl space-y-10">
          {sections.map((section, i) => (
            <section key={section.heading} id={`s-${i}`}>
              <h2 className="font-display text-xl font-bold tracking-tight">
                {section.heading}
              </h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph, j) => (
                  <p key={j} className="leading-relaxed text-muted-foreground">
                    {paragraph}
                  </p>
                ))}
              </div>
              {section.bullets && (
                <ul className="mt-3 space-y-2">
                  {section.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                    >
                      <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-sm bg-primary" />
                      {bullet}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="rounded-2xl border border-border/70 bg-card p-6 text-sm text-muted-foreground shadow-card">
            Questions about this document? Email{" "}
            <a
              href="mailto:support@pixelmart.dev"
              className="font-semibold text-primary hover:underline"
            >
              support@pixelmart.dev
            </a>{" "}
            — we respond within one business day.
          </div>
        </div>

        <aside className="hidden lg:block">
          <nav
            aria-label="Table of contents"
            className="sticky top-24 rounded-2xl border border-border/70 bg-card p-5 shadow-card"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              On this page
            </p>
            <ul className="mt-3 space-y-2">
              {sections.map((section, i) => (
                <li key={section.heading}>
                  <a
                    href={`#s-${i}`}
                    className="text-sm text-muted-foreground transition-colors hover:text-primary"
                  >
                    {section.heading}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-5 border-t border-border pt-4">
              <Link href="/contact" className="text-sm font-semibold text-primary hover:underline">
                Contact support →
              </Link>
            </div>
          </nav>
        </aside>
      </div>
    </div>
  );
}
