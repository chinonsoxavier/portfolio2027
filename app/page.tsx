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

      <main id="main" className="static-surface relative z-20">
        <PortfolioSections />
      </main>
    </div>
  );
}
