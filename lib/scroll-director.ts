import { PHASE_BOUNDS, TOTAL_STAGE_FRAMES, phaseStart } from "@/content/design";
import { cssToStage, computeStageTransform, type StageTransform } from "@/lib/stage-transform";

export interface StagePoint {
  x: number;
  y: number;
}

export interface DirectorState {
  /** Current recording frame. */
  frame: number;
  /** 0..1 across the cinematic track. */
  trackProgress: number;
  /** True once the track is scrolled past. */
  trackDone: boolean;
  /** HUD opacity 0..1. */
  hudOpacity: number;
  /** Skills overlay opacity 0..1. */
  overlayOpacity: number;
  /** Per-project-card highlight pulse 0..1. */
  projectPulse: number[];
  /** 0..1 — lead balls docking onto timeline markers. */
  dockProgress: number;
  /** Dock target in stage px per lead ball (null until measured). */
  dockTargets: (StagePoint | null)[];
  /** 0..1 — all balls converge and merge into the core. */
  convergeProgress: number;
  /** Where the core sits, in stage px (follows the contact section). */
  coreCenter: StagePoint | null;
  /** Normalized pointer -1..1 for parallax (desktop only). */
  pointer: { nx: number; ny: number; active: boolean };
  /** Hovered ball index, or -1. */
  hoverBall: number;
  /** Highlighted ball index from the skills overlay, or -1. */
  pinnedBall: number;
}

const ACT_LABELS: Partial<Record<string, string>> = {
  hold: "01 — Hero",
  float: "02 — Weightless",
  slam: "03 — Collapse",
  settle: "03 — Collapse",
  accretion: "04 — Accretion",
  drain: "05 — Ramp one",
  slopeOne: "05 — Ramp one",
  release: "06 — Cascade",
  steepen: "07 — Steep descent",
  basin: "08 — Basin",
};

/** Balls that dock onto timeline markers and pulse for projects — one per family. */
export const LEAD_BALLS = [0, 2, 5, 8];

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

export interface DirectorRefs {
  actLabel?: HTMLElement | null;
  actProgress?: HTMLElement | null;
  hud?: HTMLElement | null;
  skillsOverlay?: HTMLElement | null;
  scrollHint?: HTMLElement | null;
  hero?: HTMLElement | null;
  about?: HTMLElement | null;
}

export class ScrollDirector {
  readonly mobile: boolean;
  readonly state: DirectorState;
  transform: StageTransform;
  onUpdate: (() => void) | null = null;

  private refs: DirectorRefs = {};
  private trackEl: HTMLElement | null = null;
  private contactEl: HTMLElement | null = null;
  private cardEls: HTMLElement[] = [];
  private slotEls: HTMLElement[] = [];
  private vw = 0;
  private vh = 0;

  constructor(mobile: boolean) {
    this.mobile = mobile;
    this.transform = computeStageTransform(1, 1, mobile);
    this.state = {
      frame: 0,
      trackProgress: 0,
      trackDone: false,
      hudOpacity: 0,
      overlayOpacity: 0,
      projectPulse: [0, 0, 0, 0],
      dockProgress: 0,
      dockTargets: LEAD_BALLS.map(() => null),
      convergeProgress: 0,
      coreCenter: null,
      pointer: { nx: 0, ny: 0, active: false },
      hoverBall: -1,
      pinnedBall: -1,
    };
  }

  attach(refs: DirectorRefs): void {
    this.refs = refs;
    this.trackEl = document.getElementById("cinematic-track");
    this.contactEl = document.getElementById("contact");
    this.cardEls = Array.from(document.querySelectorAll<HTMLElement>("[data-project-card]"));
    this.slotEls = Array.from(document.querySelectorAll<HTMLElement>("[data-dock-slot]"));
    this.measure();
    this.update();
  }

  measure(): void {
    this.vw = document.documentElement.clientWidth || window.innerWidth;
    this.vh = window.innerHeight;
    this.transform = computeStageTransform(this.vw, this.vh, this.mobile);
  }

  /** Called on scroll (rAF-coalesced), resize, and pointer move. */
  update(): void {
    const s = this.state;
    const vw = this.vw || window.innerWidth;
    const vh = this.vh || window.innerHeight;
    const track = this.trackEl;
    if (!track) return;

    const trackLen = Math.max(1, track.offsetHeight - vh);
    const progress = clamp(window.scrollY / trackLen, 0, 1);
    s.trackProgress = progress;
    s.trackDone = window.scrollY >= trackLen - 1;
    s.frame = Math.round(progress * (TOTAL_STAGE_FRAMES - 1));

    // ---- hero DOM handoff
    const hero = this.refs.hero ?? document.getElementById("hero");
    if (hero) {
      const detached = s.frame >= phaseStart("float");
      hero.classList.toggle("hero-visual-hidden", detached && !hero.contains(document.activeElement));
    }

    // ---- HUD
    const fadeIn = clamp(progress / 0.03, 0, 1);
    const fadeOut = clamp((1 - progress) / 0.06, 0, 1);
    s.hudOpacity = Math.min(fadeIn, fadeOut);
    if (this.refs.hud) this.refs.hud.style.opacity = s.hudOpacity.toFixed(3);
    if (this.refs.actProgress) {
      this.refs.actProgress.style.width = `${Math.round(progress * 100)}%`;
    }
    if (this.refs.actLabel) {
      const bounds = PHASE_BOUNDS.find((b) => s.frame >= b.start && s.frame < b.end);
      this.refs.actLabel.textContent = bounds ? ACT_LABELS[bounds.key] ?? "" : "";
    }
    if (this.refs.scrollHint) {
      this.refs.scrollHint.style.opacity = progress < 0.015 ? "1" : "0";
    }

    // ---- skills overlay: appears mid-accretion, leaves in the basin
    const accretion = phaseStart("accretion");
    const basin = phaseStart("basin");
    const appear = clamp((s.frame - (accretion + 40)) / 25, 0, 1);
    const leave = 1 - clamp((s.frame - (basin + 20)) / 30, 0, 1);
    s.overlayOpacity = Math.min(appear, leave);
    if (this.refs.skillsOverlay) {
      const el = this.refs.skillsOverlay;
      el.style.opacity = s.overlayOpacity.toFixed(3);
      el.style.pointerEvents = s.overlayOpacity > 0.5 ? "auto" : "none";
    }

    // ---- projects: pulse per card
    for (let i = 0; i < this.cardEls.length && i < this.state.projectPulse.length; i++) {
      const rect = this.cardEls[i].getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      this.state.projectPulse[i] = clamp(1 - Math.abs(center - vh / 2) / (vh * 0.45), 0, 1);
    }

    // ---- about: dock lead balls onto timeline markers (follows the DOM live)
    const about = this.refs.about ?? document.getElementById("about");
    s.dockProgress = 0;
    if (about) {
      const rect = about.getBoundingClientRect();
      s.dockProgress = clamp((vh * 0.85 - rect.top) / (rect.height * 0.7), 0, 1);
      about.classList.toggle("timeline-docked", s.dockProgress > 0.45);
      for (let i = 0; i < this.slotEls.length && i < s.dockTargets.length; i++) {
        const slotRect = this.slotEls[i].getBoundingClientRect();
        const cx = slotRect.left + slotRect.width / 2 - vw / 2;
        const cy = vh / 2 - (slotRect.top + slotRect.height / 2);
        s.dockTargets[i] = cssToStage(cx, cy, this.transform);
      }
    }

    // ---- contact: convergence into the core
    const contact = this.contactEl;
    s.convergeProgress = 0;
    s.coreCenter = null;
    if (contact) {
      const rect = contact.getBoundingClientRect();
      s.convergeProgress = clamp((vh * 0.9 - rect.top) / (vh * 0.85), 0, 1);
      // The core lives in the quieter right side of the contact block on
      // desktop, above the content on mobile.
      const fx = this.mobile ? 0.5 : 0.7;
      const fy = this.mobile ? 0.24 : 0.42;
      const cx = rect.left + rect.width * fx - vw / 2;
      const cy = vh / 2 - (rect.top + rect.height * fy);
      s.coreCenter = cssToStage(cx, cy, this.transform);
    }

    this.onUpdate?.();
  }
}
