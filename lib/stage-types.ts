import type { Skill } from "@/content/site";

export interface StageRequest {
  type: "start";
  /** Hero pieces in stage px (already mapped from CSS by the caller). */
  pieces: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
    style: string;
  }>;
  ballCount: number;
  mobile: boolean;
  /** Material family per ball — passed through to the recording. */
  ballFamilies: Uint8Array;
}

/** Ball material family index: 0 core, 1 frontend, 2 backend, 3 systems. */
export type BallFamily = 0 | 1 | 2 | 3;

export function familyOf(skill: Pick<Skill, "family">): BallFamily {
  switch (skill.family) {
    case "core":
      return 0;
    case "frontend":
      return 1;
    case "backend":
      return 2;
    default:
      return 3;
  }
}

export interface StageRecording {
  fps: number;
  frameCount: number;
  pieceCount: number;
  ballCount: number;

  /** Phase boundaries in frames. */
  collapseStart: number; // start of float (hero detaches, gravity off)
  slamStart: number;
  accretionStart: number;
  drainStart: number;
  slopeOneStart: number;
  releaseStart: number;
  steepenStart: number;
  basinStart: number;

  /** frame * pieceCount * 3 -> [x, y, rotation] in stage px / rad */
  pieceData: Float32Array;
  /** frame * pieceCount -> opacity 0..1 */
  pieceOpacity: Float32Array;
  /** frame * ballCount * 3 -> [x, y, rotation] in meters / rad */
  ballData: Float32Array;
  /** frame * ballCount -> opacity 0..1 */
  ballOpacity: Float32Array;
  /** frame * ballCount -> scale 0..1 */
  ballScale: Float32Array;
  /** frame * 3 -> [x, y, rotation] gate position in meters / rad */
  gateData: Float32Array;
  /** frame -> slope two angle in radians */
  slope2Angles: Float32Array;
  /** Ball material family per index. */
  ballFamilies: Uint8Array;
  /** Bumped whenever the sim choreography changes. */
  simVersion: number;
  recordDurationMs: number;
}

export type StageWorkerMessage =
  | { type: "complete"; recording: StageRecording }
  | { type: "error"; message: string };
