import { SITE } from "@/content/site";
import { ContactForm } from "./ContactForm";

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
    <div className="mb-8">
      <p className="font-mono text-xs uppercase tracking-widest text-[#8B5CF6]">
        {eyebrow}
      </p>
      <h2
        id={id}
        className="mt-2 text-3xl font-bold tracking-tight text-[#F5F3FF] sm:text-4xl"
      >
        {title}
      </h2>
    </div>
  );
}

export function PortfolioSections() {
  return (
    <div className="relative z-20 bg-[#080810]">
      <section
        id="skills"
        aria-labelledby="skills-heading"
        className="border-t border-[#29263B] px-5 py-20 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="01 / Toolkit" title="Skills" id="skills-heading" />
          <ul className="flex flex-wrap gap-3">
            {SITE.skills.map((skill) => (
              <li
                key={skill.name}
                className="flex items-center gap-2 rounded-lg border border-[#29263B] bg-[#11111D] px-4 py-2.5 text-sm"
              >
                <span className="font-semibold text-[#F5F3FF]">{skill.name}</span>
                <span className="font-mono text-[11px] text-[#9895A8]">
                  {skill.category}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="projects"
        aria-labelledby="projects-heading"
        className="border-t border-[#29263B] px-5 py-20 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="02 / Work" title="Projects" id="projects-heading" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SITE.projects.map((project) => (
              <article
                key={project.slug}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#29263B] bg-[#11111D]"
              >
                <div className="flex aspect-video items-center justify-center border-b border-[#29263B] bg-[#080810] p-4 text-center">
                  <span className="font-mono text-xs text-[#9895A8]">
                    {project.imagePlaceholder}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-4 p-5">
                  <h3 className="text-xl font-bold text-[#F5F3FF]">{project.title}</h3>
                  <dl className="grid gap-3 text-sm">
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wide text-[#8B5CF6]">
                        Problem
                      </dt>
                      <dd className="mt-1 text-[#9895A8]">{project.problem}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wide text-[#8B5CF6]">
                        Role
                      </dt>
                      <dd className="mt-1 text-[#9895A8]">{project.role}</dd>
                    </div>
                    <div>
                      <dt className="font-mono text-[11px] uppercase tracking-wide text-[#8B5CF6]">
                        Stack
                      </dt>
                      <dd className="mt-1 flex flex-wrap gap-1.5">
                        {project.stack.map((item) => (
                          <span
                            key={item}
                            className="rounded border border-[#29263B] px-2 py-0.5 font-mono text-[11px] text-[#F5F3FF]"
                          >
                            {item}
                          </span>
                        ))}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-auto flex flex-wrap gap-4 pt-2 font-mono text-xs">
                    <a
                      href={project.liveUrl}
                      title={project.placeholder}
                      className="text-[#A78BFA] underline decoration-[#29263B] underline-offset-4 hover:text-[#F5F3FF]"
                    >
                      Live link
                    </a>
                    <a
                      href={project.sourceUrl}
                      title={project.placeholder}
                      className="text-[#9895A8] underline decoration-[#29263B] underline-offset-4 hover:text-[#A78BFA]"
                    >
                      Source link
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="about"
        aria-labelledby="about-heading"
        className="border-t border-[#29263B] px-5 py-20 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading eyebrow="03 / Background" title={SITE.about.heading} id="about-heading" />
          <div className="grid gap-10 md:grid-cols-2">
            <div className="space-y-4 text-base leading-relaxed text-[#9895A8]">
              {SITE.about.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
            <ol className="space-y-4 border-l border-[#29263B] pl-6">
              {SITE.about.timeline.map((entry, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[31px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#8B5CF6]" />
                  <p className="font-mono text-xs text-[#A78BFA]">{entry.period}</p>
                  <p className="mt-1 font-semibold text-[#F5F3FF]">{entry.title}</p>
                  <p className="mt-1 text-sm text-[#9895A8]">{entry.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section
        id="contact"
        aria-labelledby="contact-heading"
        className="border-t border-[#29263B] px-5 py-20 sm:px-8 lg:px-12"
      >
        <div className="mx-auto max-w-3xl">
          <SectionHeading eyebrow="04 / Reach out" title={SITE.contact.heading} id="contact-heading" />
          <p className="text-base leading-relaxed text-[#9895A8]">{SITE.contact.intro}</p>
          <p className="mt-2 font-mono text-xs text-[#A78BFA]">{SITE.contact.availability}</p>
          <p className="mt-4 font-mono text-sm text-[#F5F3FF]">{SITE.email}</p>
          <ContactForm />
        </div>
      </section>

      <footer className="border-t border-[#29263B] px-5 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-xs text-[#9895A8]">
          <p>
            {SITE.brand} · {SITE.studio} · {SITE.footer.note}
          </p>
          <a
            href="#hero"
            className="font-mono text-[#A78BFA] underline decoration-[#29263B] underline-offset-4 hover:text-[#F5F3FF]"
          >
            {SITE.footer.backToTopLabel}
          </a>
        </div>
      </footer>
    </div>
  );
}
