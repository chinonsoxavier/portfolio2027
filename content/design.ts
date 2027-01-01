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

export const STAGE_CONFIG = {
  fps: 60,
  pixelsPerMeter: 100,
  holdFrames: 100,
  collapseFrames: 210,
  morphFrames: 90,
  slopeOneFrames: 320,
  slopeTwoFrames: 780,
  shatterFrames: 100,
  fragmentsPerBall: 6,
  mobileMaxBodies: 14,
  desktopMaxBodies: 30,
  maxDprMobile: 1.25,
  maxDprDesktop: 2,
  textureScaleMobile: 2,
  textureScaleDesktop: 3,
  ballRadius: 0.21,
  reMeasureWidthDelta: 24,
  reMeasureHeightDelta: 120,
  slope1: {
    x: -0.95,
    y: 1.95,
    halfLength: 3.15,
    halfThickness: 0.12,
    angle: -0.192,
  },
  slope2: {
    x: 0.0,
    y: -1.85,
    halfLength: 3.85,
    halfThickness: 0.12,
    startAngle: 0.1,
    endAngle: 0.44,
  },
  gate: {
    sOffset: 3.05,
    halfWidth: 0.09,
    halfHeight: 0.52,
    openLift: 0.62,
  },
} as const;

export const TOTAL_STAGE_FRAMES =
  STAGE_CONFIG.holdFrames +
  STAGE_CONFIG.collapseFrames +
  STAGE_CONFIG.morphFrames +
  STAGE_CONFIG.slopeOneFrames +
  STAGE_CONFIG.slopeTwoFrames +
  STAGE_CONFIG.shatterFrames;
