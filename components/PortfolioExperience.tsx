"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CanvasTexture } from "three";
import { STAGE_CONFIG, TOTAL_STAGE_FRAMES } from "@/content/design";
import { SITE } from "@/content/site";
import { cssToStage, computeStageTransform } from "@/lib/stage-transform";
import { drawHeroPiece, measureHero, scalePieceTypography } from "@/lib/hero-measure";
import type { StageRecording, StageRequest, StageWorkerMessage } from "@/lib/stage-types";

const StageCanvas = dynamic(() => import("@/components/StageCanvas"), { ssr: false });

const BALL_COLORS = [
  "#8B5CF6",
  "#A78BFA",
  "#7C3AED",
  "#C4B5FD",
  "#6D28D9",
  "#DDD6FE",
  "#5B21B6",
  "#9F7AEA",
  "#B794F4",
  "#6C5CE7",
  "#A29BFE",
];

const ACT_LABELS = [
  "Hero",
  "Collapse",
  "Form",
  "Skills on ramp one",
  "Drop & steepen",
  "Shatter",
];

function actForFrame(frame: number): number {
  const f100 = STAGE_CONFIG.holdFrames;
  const f310 = f100 + STAGE_CONFIG.collapseFrames;
  const f400 = f310 + STAGE_CONFIG.morphFrames;
  const f720 = f400 + STAGE_CONFIG.slopeOneFrames;
  const f1500 = f720 + STAGE_CONFIG.slopeTwoFrames;
  if (frame < f100) return 0;
  if (frame < f310) return 1;
  if (frame < f400) return 2;
  if (frame < f720) return 3;
  if (frame < f1500) return 4;
  return 5;
}

type Mode = "loading" | "ready" | "fallback" | "skipped";

function initialMode(): Mode {
  if (typeof window === "undefined") return "loading";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const test = document.createElement("canvas");
  const webgl = test.getContext("webgl2") || test.getContext("webgl");
  return reduced || !webgl ? "fallback" : "loading";
}

export default function PortfolioExperience() {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [recording, setRecording] = useState<StageRecording | null>(null);
  const [pieceTextures, setPieceTextures] = useState<HTMLCanvasElement[]>([]);
  const [textureScale, setTextureScale] = useState(2);
  const [ballLabelTextures, setBallLabelTextures] = useState<CanvasTexture[]>([]);
  const [mobile, setMobile] = useState(false);

  const frameRef = useRef(0);
  const invalidateRef = useRef<(() => void) | null>(null);
  const syncRef = useRef<(() => void) | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const texturesRef = useRef<CanvasTexture[]>([]);
  const modeRef = useRef<Mode>(mode);

  const releaseTextures = useCallback(() => {
    texturesRef.current.forEach((t) => t.dispose());
    texturesRef.current = [];
  }, []);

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

    const { createBallLabelTexture } = await import("@/lib/stage-textures");
    const labels = SITE.skills.map((s, i) =>
      createBallLabelTexture(s.name, BALL_COLORS[i % BALL_COLORS.length], isMobile)
    );
    releaseTextures();
    texturesRef.current = labels;

    workerRef.current?.terminate();
    const worker = new Worker(
      new URL("../lib/stage-sim.worker.ts", import.meta.url)
    );
    workerRef.current = worker;
    worker.onmessage = (event: MessageEvent<StageWorkerMessage>) => {
      if (event.data.type === "complete") {
        setRecording(event.data.recording);
        setPieceTextures(canvases);
        setBallLabelTextures(labels);
        setTextureScale(scale);
        setMobile(isMobile);
        modeRef.current = "ready";
        setMode("ready");
        requestAnimationFrame(() => {
          syncRef.current?.();
          invalidateRef.current?.();
        });
      } else {
        modeRef.current = "fallback";
        setMode("fallback");
      }
    };
    worker.onerror = () => {
      modeRef.current = "fallback";
      setMode("fallback");
    };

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
      fragmentsPerBall: isMobile ? 4 : 6,
      mobile: isMobile,
    };
    worker.postMessage(request);
  }, [releaseTextures]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const test = document.createElement("canvas");
    const webgl = test.getContext("webgl2") || test.getContext("webgl");
    if (reduced || !webgl) {
      modeRef.current = "fallback";
      return;
    }
    void buildRecording();

    let raf = 0;
    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const update = () => {
      raf = 0;
      if (modeRef.current !== "ready") return;
      const track = document.getElementById("cinematic-track");
      const hero = document.getElementById("hero");
      if (!track || !hero) return;
      const distance = Math.max(1, track.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / distance));
      const frame = Math.round(progress * (TOTAL_STAGE_FRAMES - 1));
      frameRef.current = frame;
      const collapseStart = STAGE_CONFIG.holdFrames;
      hero.classList.toggle(
        "hero-visual-hidden",
        frame >= collapseStart && !hero.contains(document.activeElement)
      );
      const label = document.querySelector("[data-act-label]");
      if (label) label.textContent = ACT_LABELS[actForFrame(frame)];
      const bar = document.querySelector<HTMLElement>("[data-act-progress]");
      if (bar) bar.style.width = `${Math.round(progress * 100)}%`;
      invalidateRef.current?.();
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => void buildRecording(), 220);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modeRef.current === "ready") {
        skip();
      }
    };
    const skip = () => {
      modeRef.current = "skipped";
      setMode("skipped");
      document.getElementById("hero")?.classList.remove("hero-visual-hidden");
      document.getElementById("skills")?.scrollIntoView({ behavior: "smooth" });
    };

    syncRef.current = update;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKeyDown);
    const skipBtn = document.querySelector("[data-skip-cinematic]");
    skipBtn?.addEventListener("click", skip);
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKeyDown);
      skipBtn?.removeEventListener("click", skip);
      syncRef.current = null;
      if (raf) cancelAnimationFrame(raf);
      if (resizeTimer) clearTimeout(resizeTimer);
      workerRef.current?.terminate();
      releaseTextures();
    };
  }, [buildRecording, releaseTextures]);

  if ((mode !== "ready" && mode !== "loading") || !recording) return null;

  return (
    <StageCanvas
      recording={recording}
      pieceTextures={pieceTextures}
      textureScale={textureScale}
      ballLabelTextures={ballLabelTextures}
      ballColors={BALL_COLORS}
      frameRef={frameRef}
      invalidateRef={invalidateRef}
      mobile={mobile}
    />
  );
}
