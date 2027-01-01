import { SITE } from "@/content/site";

export function SiteNav() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[#29263B]/60 bg-[#080810]/70 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-6xl items-center justify-between gap-x-6 px-5 py-3.5 sm:px-8 lg:px-12"
      >
        <a
          href="#hero"
          className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-[#F5F3FF] transition-colors hover:text-[#A78BFA]"
        >
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#8B5CF6]/50 font-mono text-[10px] tracking-tight text-[#A78BFA]"
          >
            CX
          </span>
          <span className="hidden sm:inline">{SITE.brand}</span>
        </a>
        <ul className="flex items-center gap-x-5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9895A8] sm:gap-x-6">
          {SITE.nav.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="transition-colors hover:text-[#A78BFA]"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
