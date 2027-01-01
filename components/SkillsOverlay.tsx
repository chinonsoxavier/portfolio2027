"use client";

import { useEffect, useRef } from "react";
import { SITE } from "@/content/site";

/**
 * The HTML index of skills shown beside the stage while the spheres are
 * the protagonists. Rows and balls highlight each other (hover pairing).
 * Purely decorative duplication — the semantic list lives in #skills.
 */
export function SkillsOverlay() {
  const rowRefs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    const onHover = (e: Event) => {
      const idx = (e as CustomEvent<number>).detail ?? -1;
      rowRefs.current.forEach((row, i) => {
        row?.classList.toggle("is-hover", i === idx);
      });
    };
    window.addEventListener("stage:hover-ball", onHover);
    return () => window.removeEventListener("stage:hover-ball", onHover);
  }, []);

  return (
    <aside
      data-skills-overlay
      aria-hidden="true"
      className="skills-overlay"
    >
      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.22em] text-[#9895A8]">
        Constellation
      </p>
      <ul className="grid gap-1">
        {SITE.skills.map((skill, i) => (
          <li
            key={skill.name}
            ref={(el) => {
              rowRefs.current[i] = el;
            }}
            data-family={skill.family}
            className="skills-overlay-row"
            onMouseEnter={() =>
              window.dispatchEvent(new CustomEvent("stage:pin-ball", { detail: i }))
            }
            onMouseLeave={() =>
              window.dispatchEvent(new CustomEvent("stage:pin-ball", { detail: -1 }))
            }
          >
            <span className="skills-overlay-dot" aria-hidden="true" />
            <span className="font-mono text-[11px] text-[#F5F3FF]">{skill.name}</span>
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#9895A8]">
              {skill.category}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
