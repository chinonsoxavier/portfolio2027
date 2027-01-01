/// <reference lib="webworker" />

import { runStageSim } from "@/lib/stage-sim";
import type { StageRequest, StageWorkerMessage } from "@/lib/stage-types";

self.onmessage = async (event: MessageEvent<StageRequest>) => {
  try {
    const recording = await runStageSim(event.data, event.data.ballFamilies);
    const message: StageWorkerMessage = { type: "complete", recording };
    self.postMessage(message, [
      recording.pieceData.buffer,
      recording.pieceOpacity.buffer,
      recording.ballData.buffer,
      recording.ballOpacity.buffer,
      recording.ballScale.buffer,
      recording.gateData.buffer,
      recording.slope2Angles.buffer,
      recording.ballFamilies.buffer,
    ]);
  } catch (err) {
    const message: StageWorkerMessage = {
      type: "error",
      message: err instanceof Error ? err.message : "Stage recording failed",
    };
    self.postMessage(message);
  }
};
