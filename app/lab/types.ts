export interface SimConfig {
  stageWidth: number;
  stageHeight: number;
  pixelsPerMeter: number;
  fps: number;
  maxDurationSeconds: number;
  ballCount: number;
  ballRadius: number;
  slope1: {
    x: number;
    y: number;
    halfLength: number;
    halfThickness: number;
    angle: number;
  };
  slope2: {
    x: number;
    y: number;
    halfLength: number;
    halfThickness: number;
    startAngle: number;
    endAngle: number;
  };
  gate: {
    sOffset: number;
    halfWidth: number;
    halfHeight: number;
    openLift: number;
  };
}

export interface LabRecording {
  fps: number;
  frameCount: number;
  ballCount: number;
  /** Length = frameCount * ballCount * 3 -> [x, y, rotation] in physics meters/radians */
  ballData: Float32Array;
  /** Length = frameCount * ballCount -> 0 = not yet spawned, 1 = active */
  ballVisible: Uint8Array;
  /** Length = frameCount * 3 -> [x, y, rotation] in physics meters/radians */
  gateData: Float32Array;
  /** Length = frameCount -> angle in radians */
  slope2Angles: Float32Array;
  /** Length = frameCount -> number of balls released past the gate */
  releasedCount: Uint8Array;
  /** Wall-clock ms taken to record the simulation */
  recordDurationMs: number;
}

export interface SimWorkerResponse {
  type: "complete";
  recording: LabRecording;
}

export interface SimWorkerError {
  type: "error";
  message: string;
}

export type SimWorkerMessage = SimWorkerResponse | SimWorkerError;
