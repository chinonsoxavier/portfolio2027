export const DESIGN_TOKENS = {
  background: "#080810",
  surface: "#11111D",
  primary: "#8B5CF6",
  secondary: "#A78BFA",
  text: "#F5F3FF",
  muted: "#9895A8",
  border: "#29263B",
} as const;

export type DesignTokens = typeof DESIGN_TOKENS;

/**
 * One continuous recording, scrubbed by scroll.
 * Every value is a frame count at 60fps.
 */
export const STAGE_CONFIG = {
  fps: 60,
  pixelsPerMeter: 100,

  /** Hero intact before the collapse begins. */
  holdFrames: 60,
  /** "Gravity off" — the exhale. Pieces loosen and drift upward. */
  floatFrames: 55,
  /** Gravity slams back on — heavy fall and settle. */
  slamFrames: 130,
  /** Quiet beat after the rubble settles. */
  settleFrames: 30,
  /** Rubble is pulled into 12 seeds — the spheres grow. */
  accretionFrames: 190,
  /** Balls sink into the floor and re-emerge on ramp one. */
  drainFrames: 80,
  /** Balls enter ramp one in waves and pile against the gate. */
  slopeOneFrames: 300,
  /** The gate releases balls one by one onto ramp two. */
  releaseFrames: 500,
  /** Ramp two steepens; balls accelerate and escape into the basin. */
  steepenFrames: 260,
  /** Balls settle in the basin — the cast parks for the rest of the site. */
  basinFrames: 130,

  mobileMaxBodies: 14,
  desktopMaxBodies: 30,
  textureScaleMobile: 2,
  textureScaleDesktop: 3,

  ballRadius: 0.21,

  reMeasureWidthDelta: 24,
  reMeasureHeightDelta: 120,

  /** Desktop stage: 1000 x 740 virtual px. Mobile crops horizontally. */
  stageWidth: 1000,
  stageHeight: 740,

  /** Ramp one — downhill to the right, gate near its lower end. */
  slope1: {
    x: -0.95,
    y: 1.95,
    halfLength: 3.15,
    halfThickness: 0.12,
    angle: -0.192,
  },
  /** Ramp two — opposite cant. Rotates about its left tip (the pivot) while scrolling. */
  slope2: {
    x: 0.0,
    y: -1.85,
    halfLength: 3.85,
    halfThickness: 0.12,
    startAngle: 0.1,
    endAngle: 0.56,
  },
  /** The gate holds balls on ramp one, lifting to release one at a time. */
  gate: {
    sOffset: 3.05,
    halfWidth: 0.09,
    halfHeight: 0.52,
    openLift: 0.62,
  },
  /** Funnel that catches escaping balls and rolls them into the corner pocket. */
  funnel: {
    x: -3.9,
    y: -2.75,
    halfLength: 1.0,
    halfThickness: 0.07,
    angle: 0.3,
  },
  /** The stage floor the rubble collapses onto. */
  floor: {
    y: -3.42,
    halfWidth: 5.2,
  },
  walls: {
    x: 4.92,
    halfHeight: 4.3,
  },

  /** x-scale applied to ramp/basin geometry on narrow viewports. */
  mobileScaleX: 0.62,

  /** Post-track choreography (render-time, not simulated). */
  finale: {
    coreRadius: 0.5,
    /** Screen position of the core, as fraction of viewport (x from left, y from top). */
    coreAnchor: { x: 0.72, y: 0.42 },
    mobileCoreAnchor: { x: 0.5, y: 0.24 },
  },
} as const;

export type StageConfig = typeof STAGE_CONFIG;

export const PHASES = {
  hold: STAGE_CONFIG.holdFrames,
  float: STAGE_CONFIG.floatFrames,
  slam: STAGE_CONFIG.slamFrames,
  settle: STAGE_CONFIG.settleFrames,
  accretion: STAGE_CONFIG.accretionFrames,
  drain: STAGE_CONFIG.drainFrames,
  slopeOne: STAGE_CONFIG.slopeOneFrames,
  release: STAGE_CONFIG.releaseFrames,
  steepen: STAGE_CONFIG.steepenFrames,
  basin: STAGE_CONFIG.basinFrames,
} as const;

export const TOTAL_STAGE_FRAMES =
  PHASES.hold +
  PHASES.float +
  PHASES.slam +
  PHASES.settle +
  PHASES.accretion +
  PHASES.drain +
  PHASES.slopeOne +
  PHASES.release +
  PHASES.steepen +
  PHASES.basin;

/** Boundary frames — `start[i]` is the first frame of phase i. */
export const PHASE_BOUNDS: ReadonlyArray<{ key: keyof typeof PHASES; start: number; end: number }> =
  (() => {
    const keys = Object.keys(PHASES) as Array<keyof typeof PHASES>;
    let cursor = 0;
    return keys.map((key) => {
      const start = cursor;
      cursor += PHASES[key];
      return { key, start, end: cursor };
    });
  })();

export const phaseStart = (key: keyof typeof PHASES): number => {
  const found = PHASE_BOUNDS.find((b) => b.key === key);
  return found ? found.start : 0;
};
