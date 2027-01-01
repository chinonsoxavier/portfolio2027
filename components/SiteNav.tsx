import { SITE } from "@/content/site";

export function SiteNav() {
  return (
    <header className="fixed top-0 right-0 left-0 z-40 border-b border-[#29263B]/80 bg-[#080810]/85 backdrop-blur-md">
      <nav
        aria-label="Primary"
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 sm:px-8 lg:px-12"
      >
        <a
          href="#hero"
          className="text-sm font-bold tracking-tight text-[#F5F3FF] hover:text-[#A78BFA]"
        >
          {SITE.brand}
        </a>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#9895A8]">
          {SITE.nav.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="rounded px-1 py-1 transition hover:text-[#A78BFA]"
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
