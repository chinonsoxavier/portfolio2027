export interface StageRequest {
  type: "start";
  pieces: Array<{
    x: number;
    y: number;
    width: number;
    height: number;
    style: string;
  }>;
  ballCount: number;
  fragmentsPerBall: number;
  mobile: boolean;
}

export interface StageRecording {
  fps: number;
  frameCount: number;
  pieceCount: number;
  ballCount: number;
  fragmentCount: number;
  collapseStart: number;
  morphStart: number;
  slopeOneStart: number;
  slopeTwoStart: number;
  shatterStart: number;
  /** frame * pieceCount * 3 -> [x, y, rotation] in virtual stage px / rad */
  pieceData: Float32Array;
  /** frame * pieceCount -> opacity 0..1 */
  pieceOpacity: Float32Array;
  /** frame * ballCount * 3 -> [x, y, rotation] in meters / rad */
  ballData: Float32Array;
  /** frame * ballCount -> opacity 0..1 */
  ballOpacity: Float32Array;
  /** frame * ballCount -> scale 0..1 */
  ballScale: Float32Array;
  /** shatterFrames * fragmentCount * 3 -> [x, y, rotation] in meters / rad */
  fragmentData: Float32Array;
  /** frame * 3 -> [x, y, rotation] in meters / rad */
  gateData: Float32Array;
  /** frame -> angle in radians */
  slope2Angles: Float32Array;
  /** frame -> released count */
  releasedCount: Uint8Array;
  recordDurationMs: number;
}

export type StageWorkerMessage =
  | { type: "complete"; recording: StageRecording }
  | { type: "error"; message: string };
