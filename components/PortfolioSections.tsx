import { SITE } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";

function SectionHeading({
  id,
  eyebrow,
  title,
}: {
  id: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="mb-10">
      <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#8B5CF6]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-3 text-3xl font-bold tracking-tight text-[#F5F3FF] sm:text-4xl"
      >
        {title}
      </h2>
    </div>
  );
}

const FAMILY_DOT: Record<string, string> = {
  core: "#4A4A58",
  frontend: "#8B5CF6",
  backend: "#A7A9B8",
  systems: "#6D5BC7",
};

export function PortfolioSections() {
  return (
    <div className="relative z-20 bg-[#080810]">
      {/* ---------------------------------------------------------------- skills */}
      <section
        id="skills"
        aria-labelledby="skills-heading"
        className="border-t border-[#29263B] px-5 py-24 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="01 / Toolkit" title="Skills" id="skills-heading" />
          <p className="mb-10 max-w-xl text-base leading-relaxed text-[#9895A8]">
            Twelve spheres, one cast. Each one earned its place in the pile you just
            watched form — and each one maps to a material family below.
          </p>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {SITE.skills.map((skill) => (
              <li
                key={skill.name}
                data-family={skill.family}
                className="skill-cell"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ background: FAMILY_DOT[skill.family] }}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-[#F5F3FF]">
                  {skill.name}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9895A8]">
                  {skill.category}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------- projects */}
      <section
        id="projects"
        aria-labelledby="projects-heading"
        className="border-t border-[#29263B] px-5 py-24 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="02 / Work" title="Projects" id="projects-heading" />
          <div className="grid gap-6 md:grid-cols-2">
            {SITE.projects.map((project, i) => (
              <article
                key={project.slug}
                data-project-card={i}
                className="project-card group"
              >
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full flex-col"
                >
                  {project.cover ? (
                    <div className="project-cover">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={project.cover}
                        alt={`${project.title} preview`}
                        width={project.coverWidth}
                        height={project.coverHeight}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                  ) : (
                    <div className="project-cover project-cover-fallback" aria-hidden="true">
                      <span className="font-mono text-3xl font-bold tracking-[0.2em] text-[#A78BFA]/70">
                        {project.title
                          .split(" ")
                          .map((w) => w[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#9895A8]">
                        {project.category}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col gap-4 p-6">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.18em]">
                      <span className="text-[#A78BFA]">{project.category}</span>
                      <span className="text-[#9895A8]">{project.duration}</span>
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-[#F5F3FF]">
                      {project.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#9895A8]">
                      {project.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {project.stack.map((item) => (
                        <span key={item} className="project-chip">
                          {item}
                        </span>
                      ))}
                    </div>
                    <span className="mt-auto pt-2 font-mono text-[11px] text-[#A78BFA] transition-colors group-hover:text-[#F5F3FF]">
                      Visit site ↗
                    </span>
                  </div>
                </a>
              </article>
            ))}
          </div>
          <p className="mt-10 font-mono text-xs text-[#9895A8]">
            More experiments on{" "}
            <a
              href="https://github.com/chinonsoxavier"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#A78BFA] underline decoration-[#29263B] underline-offset-4 transition hover:text-[#F5F3FF]"
            >
              GitHub ↗
            </a>
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- about */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="border-t border-[#29263B] px-5 py-24 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="03 / Background"
            title={SITE.about.heading}
            id="about-heading"
          />
          <div className="grid gap-12 md:grid-cols-2">
            <div className="space-y-5 text-base leading-relaxed text-[#9895A8]">
              {SITE.about.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
              <p className="pt-2 font-mono text-xs text-[#A78BFA]">
                {SITE.availability}
              </p>
            </div>
            <ol className="timeline">
              {SITE.about.timeline.map((entry, i) => (
                <li key={i} className="timeline-item">
                  <span data-dock-slot className="timeline-marker" aria-hidden="true" />
                  <p className="font-mono text-xs tracking-wide text-[#A78BFA]">
                    {entry.period}
                  </p>
                  <p className="mt-1.5 text-base font-semibold text-[#F5F3FF]">
                    {entry.title}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-[#9895A8]">
                    {entry.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- contact */}
      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="border-t border-[#29263B] px-5 py-28 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-3xl">
          <SectionHeading
            eyebrow="04 / Reach out"
            title={SITE.contact.heading}
            id="contact-heading"
          />
          <p className="max-w-xl text-base leading-relaxed text-[#9895A8]">
            {SITE.contact.intro}
          </p>
          <p className="mt-8 font-mono text-xs uppercase tracking-[0.22em] text-[#57517A]">
            Email
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <a
              href={`mailto:${SITE.email}`}
              className="contact-email break-all text-xl font-semibold tracking-tight text-[#F5F3FF] transition-colors hover:text-[#A78BFA] sm:text-2xl"
            >
              {SITE.email}
            </a>
            <CopyEmail email={SITE.email} />
          </div>
          <p className="mt-10 font-mono text-xs uppercase tracking-[0.22em] text-[#57517A]">
            Elsewhere
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
            {SITE.hero.socials.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target={social.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="text-sm text-[#9895A8] transition-colors hover:text-[#A78BFA]"
                >
                  {social.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* -------------------------------------------------------------- footer */}
      <footer className="border-t border-[#29263B] px-5 py-10 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 font-mono text-[11px] text-[#9895A8]">
          <p>
            {SITE.brand} · {SITE.studio}
          </p>
          <p className="text-[#57517A]">{SITE.footer.note}</p>
          <a
            href="#hero"
            className="text-[#A78BFA] transition-colors hover:text-[#F5F3FF]"
          >
            {SITE.footer.backToTopLabel} ↑
          </a>
        </div>
      </footer>
    </div>
  );
}
