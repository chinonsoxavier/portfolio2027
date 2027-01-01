"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LabRecording, SimWorkerMessage } from "./types";

const LabScene = dynamic(
  () => import("./LabScene").then((mod) => mod.LabScene),
  { ssr: false }
);

export function LabClient() {
  const [recording, setRecording] = useState<LabRecording | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(true);
  const [runCount, setRunCount] = useState(0);

  const progressRef = useRef(0);
  const sliderRef = useRef<HTMLInputElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const fpsRef = useRef<HTMLSpanElement | null>(null);
  const frameRef = useRef<HTMLSpanElement | null>(null);
  const releasedRef = useRef<HTMLSpanElement | null>(null);
  const angleRef = useRef<HTMLSpanElement | null>(null);
  const scrubUntilRef = useRef(0);

  const handleRerecord = useCallback(() => {
    setIsRecording(true);
    setError(null);
    setRunCount((c) => c + 1);
  }, []);

  const handleHudUpdate = useCallback(
    (sample: {
      fps?: number;
      frame?: number;
      maxFrame?: number;
      released?: number;
      ballCount?: number;
      angleDeg?: string;
    }) => {
      if (sample.fps !== undefined && fpsRef.current) {
        fpsRef.current.textContent = `${sample.fps} FPS`;
      }
      if (
        sample.frame !== undefined &&
        sample.maxFrame !== undefined &&
        frameRef.current
      ) {
        frameRef.current.textContent = `${sample.frame} / ${sample.maxFrame}`;
      }
      if (
        sample.released !== undefined &&
        sample.ballCount !== undefined &&
        releasedRef.current
      ) {
        releasedRef.current.textContent = `${sample.released} / ${sample.ballCount}`;
      }
      if (sample.angleDeg !== undefined && angleRef.current) {
        angleRef.current.textContent = `${sample.angleDeg}°`;
      }
    },
    []
  );

  useEffect(() => {
    const worker = new Worker(new URL("./sim.worker.ts", import.meta.url));
    worker.onmessage = (event: MessageEvent<SimWorkerMessage>) => {
      const msg = event.data;
      if (msg.type === "complete") {
        setRecording(msg.recording);
        setIsRecording(false);
      } else {
        setError(msg.message);
        setIsRecording(false);
      }
      worker.terminate();
    };
    worker.onerror = (event) => {
      setError(event.message || "Worker execution error");
      setIsRecording(false);
      worker.terminate();
    };
    worker.postMessage({ type: "start" });

    return () => worker.terminate();
  }, [runCount]);

  // Sync native scroll position -> mutable progressRef (zero React state updates)
  useEffect(() => {
    const updateFromScroll = () => {
      if (performance.now() < scrubUntilRef.current) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      progressRef.current = p;

      if (sliderRef.current) {
        sliderRef.current.value = String(p);
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${Math.round(p * 100)}%`;
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", updateFromScroll, { passive: true });
    window.addEventListener("resize", updateFromScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateFromScroll);
      window.removeEventListener("resize", updateFromScroll);
    };
  }, [recording]);

  // Bidirectional debug slider -> scrolls page natively AND updates progressRef immediately
  const handleSliderInput = (value: number) => {
    const p = Math.max(0, Math.min(1, value));
    progressRef.current = p;
    if (pctRef.current) {
      pctRef.current.textContent = `${Math.round(p * 100)}%`;
    }
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    scrubUntilRef.current = performance.now() + 150;
    window.scrollTo({ top: p * maxScroll, behavior: "instant" });
  };

  return (
    <div className="relative min-h-screen bg-[#080810] text-[#F5F3FF]">
      {/* Fixed 3D viewport (never remounts while scrolling) */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {recording ? (
          <LabScene
            recording={recording}
            progressRef={progressRef}
            onHudUpdate={handleHudUpdate}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-6 text-center">
            {error ? (
              <div className="max-w-md rounded-xl border border-red-500/40 bg-[#11111D] p-5 text-sm text-red-200">
                <p className="font-semibold text-red-300">
                  Physics recording failed
                </p>
                <p className="mt-2 font-mono text-xs opacity-90">{error}</p>
              </div>
            ) : (
              <div className="rounded-xl border border-[#29263B] bg-[#11111D] px-6 py-4">
                <p className="text-sm font-medium text-[#F5F3FF]">
                  Pre-recording Rapier 2D simulation in Web Worker…
                </p>
                <p className="mt-1 text-xs text-[#9895A8]">
                  12 balls · 60 Hz fixed step · CCD enabled
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top HUD Bar */}
      <header className="fixed top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#29263B]/80 bg-[#080810]/80 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="rounded-md border border-[#29263B] bg-[#11111D] px-2.5 py-1 text-xs text-[#9895A8] transition hover:border-[#8B5CF6] hover:text-[#F5F3FF] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          >
            ← Home
          </Link>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-[#F5F3FF]">
              /lab — Two-Ramp Physics Prototype
            </h1>
            <p className="text-[11px] text-[#9895A8]">
              {isRecording
                ? "Recording simulation…"
                : recording
                  ? `Recorded ${recording.frameCount} frames (${(recording.frameCount / recording.fps).toFixed(1)}s) in ${recording.recordDurationMs} ms`
                  : "Error"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span
            ref={fpsRef}
            className="rounded-md border border-[#29263B] bg-[#11111D] px-2.5 py-1 text-[#A78BFA]"
          >
            -- FPS
          </span>
          <span className="rounded-md border border-[#29263B] bg-[#11111D] px-2.5 py-1 text-[#9895A8]">
            Frame:{" "}
            <span ref={frameRef} className="text-[#F5F3FF]">
              0 / 0
            </span>
          </span>
          <span className="rounded-md border border-[#29263B] bg-[#11111D] px-2.5 py-1 text-[#9895A8]">
            Dropped:{" "}
            <span ref={releasedRef} className="text-[#F5F3FF]">
              0 / 12
            </span>
          </span>
          <span className="rounded-md border border-[#29263B] bg-[#11111D] px-2.5 py-1 text-[#9895A8]">
            Slope 2:{" "}
            <span ref={angleRef} className="text-[#F5F3FF]">
              5.7°
            </span>
          </span>
          <button
            type="button"
            onClick={handleRerecord}
            disabled={isRecording}
            className="rounded-md border border-[#8B5CF6]/50 bg-[#8B5CF6]/15 px-2.5 py-1 text-xs font-medium text-[#F5F3FF] transition hover:bg-[#8B5CF6]/30 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          >
            Re-record
          </button>
        </div>
      </header>

      {/* Bottom Debug Scrubber Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-20 border-t border-[#29263B]/80 bg-[#080810]/85 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <label
            htmlFor="lab-scrubber"
            className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#9895A8]"
          >
            Scrub
          </label>
          <input
            id="lab-scrubber"
            ref={sliderRef}
            type="range"
            min={0}
            max={1}
            step={0.0005}
            defaultValue={0}
            onInput={(e) => handleSliderInput(Number(e.currentTarget.value))}
            disabled={!recording}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#29263B] accent-[#8B5CF6] disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]"
          />
          <span
            ref={pctRef}
            className="w-10 shrink-0 text-right font-mono text-xs text-[#F5F3FF]"
          >
            0%
          </span>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-[#9895A8]">
          Scroll up/down naturally or drag the scrubber to play the recorded
          physics forwards &amp; backwards.
        </p>
      </footer>

      {/* Native scroll track (no wheel hijacking) */}
      <main
        aria-label="Scroll track for recorded physics prototype"
        className="relative z-10 h-[520vh] w-full pointer-events-none"
      />
    </div>
  );
}
