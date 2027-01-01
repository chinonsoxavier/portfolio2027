import { Hero } from "@/components/Hero";
import PortfolioExperience from "@/components/PortfolioExperience";
import { PortfolioSections } from "@/components/PortfolioSections";
import { SiteNav } from "@/components/SiteNav";

export default function Home() {
  return (
    <div className="relative flex flex-col">
      <SiteNav />
      <PortfolioExperience />

      <div id="cinematic-track" className="cinematic-track relative">
        <div className="sticky top-0 h-[100svh]">
          <Hero />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-[var(--border)] bg-[rgba(8,8,16,0.88)] px-4 py-2.5 text-xs text-[var(--muted)] backdrop-blur-sm sm:px-8">
        <div className="flex items-center gap-3">
          <span className="font-mono uppercase tracking-[0.18em] text-[var(--secondary)]">
            Scroll story
          </span>
          <span data-act-label aria-live="polite" className="text-[var(--text)]">
            Hero
          </span>
        </div>
        <div className="hidden h-1 w-32 overflow-hidden rounded-full bg-[var(--border)] sm:block">
          <div data-act-progress className="h-full w-0 bg-[var(--primary)]" />
        </div>
        <button
          type="button"
          data-skip-cinematic
          className="rounded-full border border-[var(--border)] px-3 py-1 font-medium text-[var(--text)] transition-colors hover:border-[var(--secondary)]"
        >
          Skip sequence (Esc)
        </button>
      </div>

      <main className="static-surface relative z-20">
        <PortfolioSections />
      </main>
    </div>
  );
}
