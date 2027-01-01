import { Fragment } from "react";
import { SITE } from "@/content/site";

function SplitWords({ text, unit }: { text: string; unit: "heading" | "intro" }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, i) => (
        <Fragment key={`${word}-${i}`}>
          <span className="hero-word" data-hero-unit={unit}>
            {word}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

export function Hero() {
  const { hero } = SITE;
  return (
    <section
      id="hero"
      aria-labelledby="hero-name"
      className="relative mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col justify-center px-5 pt-24 pb-16 sm:px-8 lg:px-12"
    >
      <div className="grid items-center gap-10 md:grid-cols-[1.25fr_0.75fr]">
        <div className="flex flex-col items-start gap-6">
          <p
            data-hero-unit="block"
            data-hero-style="pill"
            className="rounded-full border border-[#29263B] bg-[#11111D] px-3 py-1 font-mono text-[11px] tracking-wide text-[#A78BFA]"
          >
            {hero.eyebrow}
          </p>

          <h1
            id="hero-name"
            className="text-4xl font-bold leading-[1.05] tracking-tight text-[#F5F3FF] sm:text-6xl lg:text-7xl"
          >
            <SplitWords text={hero.name} unit="heading" />
          </h1>

          <p className="text-xl font-semibold text-[#A78BFA] sm:text-2xl">
            <SplitWords text={hero.title} unit="heading" />
          </p>

          <p className="max-w-xl text-base leading-relaxed text-[#9895A8] sm:text-lg">
            <SplitWords text={hero.intro} unit="intro" />
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href={hero.primaryCta.href}
              data-hero-unit="block"
              data-hero-style="primary-button"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#8B5CF6] px-5 py-2.5 text-sm font-semibold text-[#080810] transition hover:bg-[#A78BFA]"
            >
              {hero.primaryCta.label}
            </a>
            <a
              href={hero.secondaryCta.href}
              data-hero-unit="block"
              data-hero-style="secondary-button"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#29263B] bg-[#11111D] px-5 py-2.5 text-sm font-semibold text-[#F5F3FF] transition hover:border-[#8B5CF6] hover:text-[#A78BFA]"
            >
              {hero.secondaryCta.label}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {hero.socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                title={social.placeholder}
                data-hero-unit="block"
                data-hero-style="social"
                className="font-mono text-xs text-[#9895A8] underline decoration-[#29263B] underline-offset-4 transition hover:text-[#A78BFA]"
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>

        <div
          data-hero-unit="block"
          data-hero-style="image"
          className="relative hidden aspect-square w-full max-w-sm items-center justify-center rounded-2xl border border-dashed border-[#29263B] bg-[#11111D] p-6 text-center md:flex"
        >
          <span className="font-mono text-xs text-[#9895A8]">
            [INSERT PORTRAIT / HERO IMAGE]
          </span>
        </div>
      </div>
    </section>
  );
}
