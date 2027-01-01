/// <reference lib="webworker" />

import RAPIER from "@dimforge/rapier2d-compat";
import { LAB_CONFIG } from "./config";
import {
  createRampBall,
  createRampWorld,
  easeInOutCubic,
  localToWorld,
} from "@/lib/ramp-physics";
import type { LabRecording, SimWorkerMessage } from "./types";

async function runSimulation(): Promise<LabRecording> {
  const startTime = performance.now();
  await RAPIER.init();

  const cfg = LAB_CONFIG;
  const dt = 1 / cfg.fps;
  const maxFrames = Math.floor(cfg.fps * cfg.maxDurationSeconds);
  const ramp = createRampWorld(RAPIER, cfg, dt);
  const { world, gateBody, slope2Body, gateClosedN, slope1: s1, slope2: s2, gate: g } = ramp;

  const balls: Array<RAPIER.RigidBody | null> = Array.from(
    { length: cfg.ballCount },
    () => null
  );
  const ballReleased = new Array<boolean>(cfg.ballCount).fill(false);

  const cos1 = Math.cos(s1.angle);
  const sin1 = Math.sin(s1.angle);
  const spawnS = -s1.halfLength + 0.55;
  const spawnN = s1.halfThickness + cfg.ballRadius + 0.06;
  const spawnPos = localToWorld(s1.x, s1.y, s1.angle, spawnS, spawnN);

  const spawnIntervalFrames = 12;
  const lastSpawnFrame = (cfg.ballCount - 1) * spawnIntervalFrames;
  const collectCompleteFrame = lastSpawnFrame + 140;

  type GatePhase = "collect" | "open_for_one" | "close_wait";
  let gatePhase: GatePhase = "collect";
  let activeLeadBallIdx = -1;
  let waitFramesLeft = 0;
  let releasedTotal = 0;
  let allReleasedFrame = -1;
  let steepenStartFrame = -1;
  let endFrame = maxFrames;
  let currentGateLift = 0;

  const ballData = new Float32Array(maxFrames * cfg.ballCount * 3);
  const ballVisible = new Uint8Array(maxFrames * cfg.ballCount);
  const gateData = new Float32Array(maxFrames * 3);
  const slope2Angles = new Float32Array(maxFrames);
  const releasedCount = new Uint8Array(maxFrames);

  let frame = 0;
  while (frame < endFrame && frame < maxFrames) {
    if (frame % spawnIntervalFrames === 0) {
      const idx = frame / spawnIntervalFrames;
      if (idx < cfg.ballCount && !balls[idx]) {
        const jitterX = (idx % 2 === 0 ? -1 : 1) * 0.015;
        balls[idx] = createRampBall(RAPIER, ramp, spawnPos.x + jitterX, spawnPos.y);
      }
    }

    const getSlope1S = (b: RAPIER.RigidBody): number => {
      const t = b.translation();
      return (t.x - s1.x) * cos1 + (t.y - s1.y) * sin1;
    };

    let targetGateLift = 0;
    if (gatePhase === "collect") {
      if (frame >= collectCompleteFrame) gatePhase = "open_for_one";
    } else if (gatePhase === "open_for_one") {
      if (activeLeadBallIdx === -1) {
        let bestS = -Infinity;
        for (let i = 0; i < cfg.ballCount; i++) {
          const b = balls[i];
          if (!b || ballReleased[i]) continue;
          const s = getSlope1S(b);
          if (s > bestS) {
            bestS = s;
            activeLeadBallIdx = i;
          }
        }
      }

      if (activeLeadBallIdx === -1) {
        gatePhase = "close_wait";
      } else {
        targetGateLift = g.openLift;
        const leadBody = balls[activeLeadBallIdx];
        if (leadBody && getSlope1S(leadBody) > g.sOffset + cfg.ballRadius * 0.45) {
          ballReleased[activeLeadBallIdx] = true;
          releasedTotal += 1;
          activeLeadBallIdx = -1;
          gatePhase = "close_wait";
          waitFramesLeft = 24;
          targetGateLift = 0;
          if (releasedTotal === 1 && steepenStartFrame === -1) {
            steepenStartFrame = frame + 45;
          }
          if (releasedTotal >= cfg.ballCount && allReleasedFrame === -1) {
            allReleasedFrame = frame;
            endFrame = Math.min(maxFrames, frame + 230);
          }
        }
      }
    } else if (gatePhase === "close_wait") {
      if (waitFramesLeft > 0) {
        waitFramesLeft -= 1;
      } else if (releasedTotal < cfg.ballCount) {
        gatePhase = "open_for_one";
      }
    }

    const maxLiftStep = targetGateLift < currentGateLift ? 0.14 : 0.08;
    if (currentGateLift < targetGateLift) {
      currentGateLift = Math.min(targetGateLift, currentGateLift + maxLiftStep);
    } else if (currentGateLift > targetGateLift) {
      currentGateLift = Math.max(targetGateLift, currentGateLift - maxLiftStep);
    }

    const gatePos = localToWorld(
      s1.x,
      s1.y,
      s1.angle,
      g.sOffset,
      gateClosedN + currentGateLift
    );
    gateBody.setNextKinematicTranslation(gatePos);
    gateBody.setNextKinematicRotation(s1.angle);

    let currentSlope2Angle = s2.startAngle;
    if (steepenStartFrame !== -1 && frame >= steepenStartFrame) {
      const rawT = (frame - steepenStartFrame) / 360;
      currentSlope2Angle = s2.startAngle + (s2.endAngle - s2.startAngle) * easeInOutCubic(rawT);
    }
    slope2Body.setNextKinematicRotation(currentSlope2Angle);

    world.step();

    const frameBallOffset = frame * cfg.ballCount * 3;
    const frameVisOffset = frame * cfg.ballCount;
    for (let i = 0; i < cfg.ballCount; i++) {
      const b = balls[i];
      if (!b) {
        ballVisible[frameVisOffset + i] = 0;
        continue;
      }
      const pos = b.translation();
      const rot = b.rotation();
      const out = frameBallOffset + i * 3;
      ballData[out] = pos.x;
      ballData[out + 1] = pos.y;
      ballData[out + 2] = rot;
      ballVisible[frameVisOffset + i] = 1;
    }

    const gOut = gateBody.translation();
    const gIdx = frame * 3;
    gateData[gIdx] = gOut.x;
    gateData[gIdx + 1] = gOut.y;
    gateData[gIdx + 2] = gateBody.rotation();

    slope2Angles[frame] = slope2Body.rotation();
    releasedCount[frame] = releasedTotal;
    frame += 1;
  }

  world.free();

  const recordedFrames = frame;
  return {
    fps: cfg.fps,
    frameCount: recordedFrames,
    ballCount: cfg.ballCount,
    ballData: ballData.slice(0, recordedFrames * cfg.ballCount * 3),
    ballVisible: ballVisible.slice(0, recordedFrames * cfg.ballCount),
    gateData: gateData.slice(0, recordedFrames * 3),
    slope2Angles: slope2Angles.slice(0, recordedFrames),
    releasedCount: releasedCount.slice(0, recordedFrames),
    recordDurationMs: Math.round(performance.now() - startTime),
  };
}

self.onmessage = async () => {
  try {
    const recording = await runSimulation();
    const message: SimWorkerMessage = { type: "complete", recording };
    self.postMessage(message, [
      recording.ballData.buffer,
      recording.ballVisible.buffer,
      recording.gateData.buffer,
      recording.slope2Angles.buffer,
      recording.releasedCount.buffer,
    ]);
  } catch (err) {
    const message: SimWorkerMessage = {
      type: "error",
      message: err instanceof Error ? err.message : "Simulation worker failed",
    };
    self.postMessage(message);
  }
};
