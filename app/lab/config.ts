import type { SimConfig } from "./types";

export const LAB_CONFIG: SimConfig = {
  stageWidth: 1000,
  stageHeight: 740,
  pixelsPerMeter: 100,
  fps: 60,
  maxDurationSeconds: 24,
  ballCount: 12,
  ballRadius: 0.21,
  slope1: {
    x: -0.95,
    y: 1.95,
    halfLength: 3.15,
    halfThickness: 0.12,
    // Slants downward left -> right (-11 deg)
    angle: -0.192,
  },
  slope2: {
    x: 0.0,
    y: -1.85,
    halfLength: 3.85,
    halfThickness: 0.12,
    // Slants downward right -> left (+5.7 deg -> +25.2 deg)
    startAngle: 0.1,
    endAngle: 0.44,
  },
  gate: {
    sOffset: 3.05,
    halfWidth: 0.09,
    halfHeight: 0.52,
    openLift: 0.62,
  },
};

export const LAB_COLORS = {
  background: "#080810",
  surface: "#11111D",
  primary: "#8B5CF6",
  secondary: "#A78BFA",
  text: "#F5F3FF",
  muted: "#9895A8",
  border: "#29263B",
  ramp: "#1D1A2E",
  rampAccent: "#6D28D9",
  gate: "#C4B5FD",
} as const;
