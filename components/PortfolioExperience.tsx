"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { STAGE_CONFIG } from "@/content/design";
import { SITE } from "@/content/site";
import { cssToStage, computeStageTransform } from "@/lib/stage-transform";
import { drawHeroPiece, measureHero, scalePieceTypography } from "@/lib/hero-measure";
import { ScrollDirector } from "@/lib/scroll-director";
import {
  familyOf,
  type StageRecording,
  type StageRequest,
  type StageWorkerMessage,
} from "@/lib/stage-types";
import { SkillsOverlay } from "@/components/SkillsOverlay";
import Lenis from "lenis";

const StageCanvas = dynamic(() => import("@/components/StageCanvas"), { ssr: false });

type Mode = "loading" | "ready" | "fallback";

interface ReadyPayload {
  recording: StageRecording;
  pieceTextures: HTMLCanvasElement[];
  textureScale: number;
  mobile: boolean;
}

function webglSupported(): boolean {
  if (typeof window === "undefined") return false;
  const test = document.createElement("canvas");
  return !!(test.getContext("webgl2") || test.getContext("webgl"));
}

const NAV_OFFSET = -76;

export default function PortfolioExperience() {
  const [mode, setMode] = useState<Mode>("loading");
  const [ready, setReady] = useState<ReadyPayload | null>(null);

  const directorRef = useRef<ScrollDirector | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const hudRef = useRef<HTMLDivElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const hintRef = useRef<HTMLDivElement | null>(null);

  const buildRecording = useCallback(async () => {
    const width = document.documentElement.clientWidth || window.innerWidth;
    const height = window.innerHeight;
    const isMobile = width <= 640;
    const maxPieces = isMobile
      ? STAGE_CONFIG.mobileMaxBodies
      : STAGE_CONFIG.desktopMaxBodies;
    const scale = isMobile
      ? STAGE_CONFIG.textureScaleMobile
      : STAGE_CONFIG.textureScaleDesktop;
    const transform = computeStageTransform(width, height, isMobile);
    const measured = await measureHero(maxPieces);
    if (measured.pieces.length === 0) return;

    const stagePieces = measured.pieces.map((p) => {
      const center = cssToStage(p.x, p.y, transform);
      return {
        ...p,
        x: center.x,
        y: center.y,
        width: p.width / transform.zoom,
        height: p.height / transform.zoom,
      };
    });
    const canvases = stagePieces.map((p) =>
      drawHeroPiece(scalePieceTypography(p, transform.zoom), scale)
    );

    workerRef.current?.terminate();
    const worker = new Worker(new URL("../lib/stage-sim.worker.ts", import.meta.url));
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<StageWorkerMessage>) => {
      if (event.data.type === "complete") {
        setReady({
          recording: event.data.recording,
          pieceTextures: canvases,
          textureScale: scale,
          mobile: isMobile,
        });
        setMode("ready");
        requestAnimationFrame(() => {
          directorRef.current?.update();
        });
      } else {
        setMode("fallback");
      }
    };
    worker.onerror = () => setMode("fallback");

    const request: StageRequest = {
      type: "start",
      pieces: stagePieces.map((p) => ({
        x: p.x,
        y: p.y,
        width: p.width,
        height: p.height,
        style: p.style,
      })),
      ballCount: SITE.skills.length,
      mobile: isMobile,
      ballFamilies: new Uint8Array(SITE.skills.map((s) => familyOf(s))),
    };
    worker.postMessage(request);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !webglSupported()) {
      setMode("fallback");
      return;
    }

    const mobile = document.documentElement.clientWidth <= 640;
    const director = new ScrollDirector(mobile);
    directorRef.current = director;
    director.attach({
      actLabel: labelRef.current,
      actProgress: barRef.current,
      hud: hudRef.current,
      skillsOverlay: document.querySelector<HTMLElement>("[data-skills-overlay]"),
      scrollHint: hintRef.current,
      hero: document.getElementById("hero"),
      about: document.getElementById("about"),
    });

    void buildRecording();

    // Lenis — smooth wheel scrolling on desktop pointers only.
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    let lenisRaf = 0;
    if (finePointer && !mobile) {
      const lenis = new Lenis({ lerp: 0.09 });
      lenisRef.current = lenis;
      const raf = (time: number) => {
        lenis.raf(time);
        lenisRaf = requestAnimationFrame(raf);
      };
      lenisRaf = requestAnimationFrame(raf);
    }

    const scrollToTarget = (target: HTMLElement) => {
      const lenis = lenisRef.current;
      if (lenis) lenis.scrollTo(target, { offset: NAV_OFFSET, duration: 1.35 });
      else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    };

    const skip = () => {
      const skills = document.getElementById("skills");
      if (skills) scrollToTarget(skills);
    };

    // Route every same-page anchor through the smooth scroller.
    const onAnchorClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector<HTMLElement>(href);
      if (!target) return;
      e.preventDefault();
      scrollToTarget(target);
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    };
    document.addEventListener("click", onAnchorClick);

    let raf = 0;
    const onScroll = () => {
      if (!raf) {
        raf = requestAnimationFrame(() => {
          raf = 0;
          director.update();
        });
      }
    };
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        director.measure();
        director.update();
        void buildRecording();
      }, 240);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mode === "ready") skip();
    };
    const skipBtn = document.querySelector("[data-skip-cinematic]");
    skipBtn?.addEventListener("click", skip);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hashchange", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("hashchange", onScroll);
      document.removeEventListener("click", onAnchorClick);
      skipBtn?.removeEventListener("click", skip);
      if (raf) cancelAnimationFrame(raf);
      if (lenisRaf) cancelAnimationFrame(lenisRaf);
      lenisRef.current?.destroy();
      lenisRef.current = null;
      if (resizeTimer) clearTimeout(resizeTimer);
      workerRef.current?.terminate();
      workerRef.current = null;
      director.onUpdate = null;
      directorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildRecording]);

  if (mode === "fallback") return null;

  return (
    <>
      {ready ? (
        <StageCanvas
          recording={ready.recording}
          pieceTextures={ready.pieceTextures}
          textureScale={ready.textureScale}
          director={directorRef.current as ScrollDirector}
          mobile={ready.mobile}
        />
      ) : null}

      <SkillsOverlay />

      {/* Scroll hint — invites the collapse before it happens. */}
      <div
        ref={hintRef}
        data-scroll-hint
        aria-hidden="true"
        className="pointer-events-none fixed bottom-20 left-1/2 z-30 -translate-x-1/2 text-center transition-opacity duration-300"
      >
        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#9895A8]">
          Scroll
        </span>
        <span className="mt-1 block animate-bounce text-[#A78BFA]">↓</span>
      </div>

      {/* HUD */}
      <div
        ref={hudRef}
        data-hud
        style={{ opacity: 0 }}
        className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-[#080810]/95 via-[#080810]/70 to-transparent"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 pb-3 pt-8 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden font-mono text-[9px] uppercase tracking-[0.24em] text-[#57517A] sm:inline">
              Sequence
            </span>
            <span
              ref={labelRef}
              aria-live="polite"
              className="truncate font-mono text-[11px] tracking-[0.12em] text-[#A78BFA]"
            >
              01 — Hero
            </span>
          </div>
          <div className="hidden h-px w-44 bg-[#29263B] md:block">
            <div ref={barRef} className="h-full w-0 bg-[#8B5CF6]" />
          </div>
          <button
            type="button"
            data-skip-cinematic
            className="rounded-full border border-[#29263B] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9895A8] transition-colors hover:border-[#8B5CF6] hover:text-[#F5F3FF]"
          >
            Skip · esc
          </button>
        </div>
      </div>
    </>
  );
}
