/// <reference lib="webworker" />

import RAPIER from "@dimforge/rapier2d-compat";
import { STAGE_CONFIG, TOTAL_STAGE_FRAMES } from "@/content/design";
import {
  createRampBall,
  createRampWorld,
  easeInOutCubic,
  localToWorld,
} from "@/lib/ramp-physics";
import type { StageRecording, StageRequest, StageWorkerMessage } from "@/lib/stage-types";

const PPM = STAGE_CONFIG.pixelsPerMeter;
const CFG = {
  ballRadius: 0.21,
  slope1: STAGE_CONFIG.slope1,
  slope2: STAGE_CONFIG.slope2,
  gate: STAGE_CONFIG.gate,
};

const collapseStart = STAGE_CONFIG.holdFrames;
const morphStart = collapseStart + STAGE_CONFIG.collapseFrames;
const slopeOneStart = morphStart + STAGE_CONFIG.morphFrames;
const slopeTwoStart = slopeOneStart + STAGE_CONFIG.slopeOneFrames;
const shatterStart = slopeTwoStart + STAGE_CONFIG.slopeTwoFrames;
const frameCount = TOTAL_STAGE_FRAMES;
const shatterFrames = STAGE_CONFIG.shatterFrames;

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x));
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

async function run(request: StageRequest): Promise<StageRecording> {
  const startTime = performance.now();
  await RAPIER.init();

  const dt = 1 / STAGE_CONFIG.fps;
  const pieceCount = request.pieces.length;
  const ballCount = request.ballCount;
  const fragmentCount = ballCount * request.fragmentsPerBall;

  const pieceData = new Float32Array(frameCount * pieceCount * 3);
  const pieceOpacity = new Float32Array(frameCount * pieceCount);
  const ballData = new Float32Array(frameCount * ballCount * 3);
  const ballOpacity = new Float32Array(frameCount * ballCount);
  const ballScale = new Float32Array(frameCount * ballCount);
  const fragmentData = new Float32Array(shatterFrames * fragmentCount * 3);
  const gateData = new Float32Array(frameCount * 3);
  const slope2Angles = new Float32Array(frameCount);
  const releasedCount = new Uint8Array(frameCount);

  const ramp = createRampWorld(RAPIER, CFG, dt);
  const { world: rampWorld, gateBody, slope2Body, gateClosedN, slope1: s1, slope2: s2, gate: g } = ramp;
  gateBody.setNextKinematicTranslation(
    localToWorld(s1.x, s1.y, s1.angle, g.sOffset, gateClosedN)
  );
  gateBody.setNextKinematicRotation(s1.angle);
  slope2Body.setNextKinematicRotation(s2.startAngle);

  const rubbleWorld = new RAPIER.World({ x: 0, y: -9.81 });
  rubbleWorld.integrationParameters.dt = dt;
  rubbleWorld.integrationParameters.numSolverIterations = 4;
  rubbleWorld.createCollider(
    RAPIER.ColliderDesc.cuboid(5.2, 0.1).setTranslation(0, -3.42).setFriction(0.75).setRestitution(0.04)
  );
  rubbleWorld.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 4.2).setTranslation(-4.92, 0).setFriction(0.4)
  );
  rubbleWorld.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 4.2).setTranslation(4.92, 0).setFriction(0.4)
  );

  const rubbleBodies: RAPIER.RigidBody[] = request.pieces.map((p) => {
    const hw = Math.max(0.012, p.width / (PPM * 2));
    const hh = Math.max(0.012, p.height / (PPM * 2));
    const body = rubbleWorld.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(p.x / PPM, p.y / PPM)
        .setLinearDamping(0.18)
        .setAngularDamping(0.22)
    );
    rubbleWorld.createCollider(
      RAPIER.ColliderDesc.cuboid(hw, hh)
        .setDensity(0.6)
        .setFriction(0.65)
        .setRestitution(0.05),
      body
    );
    return body;
  });

  const appearFrames: number[] = [];
  for (let i = 0; i < ballCount; i++) {
    if (i < 3) {
      appearFrames.push(morphStart + i * 16);
    } else {
      const t = (i - 3) / Math.max(1, ballCount - 4);
      appearFrames.push(
        Math.round(slopeOneStart + t * (slopeTwoStart - 60 - slopeOneStart))
      );
    }
  }
  const collectCompleteFrame = slopeTwoStart - 20;

  const cos1 = Math.cos(s1.angle);
  const sin1 = Math.sin(s1.angle);
  const spawnS = -s1.halfLength + 0.55;
  const spawnN = s1.halfThickness + CFG.ballRadius + 0.06;
  const spawnPos = localToWorld(s1.x, s1.y, s1.angle, spawnS, spawnN);

  const balls: Array<RAPIER.RigidBody | null> = Array.from(
    { length: ballCount },
    () => null
  );
  const ballReleased = new Array<boolean>(ballCount).fill(false);
  type GatePhase = "collect" | "open_for_one" | "close_wait";
  let gatePhase: GatePhase = "collect";
  let activeLeadBallIdx = -1;
  let waitFramesLeft = 0;
  let releasedTotal = 0;
  let steepenStartFrame = -1;
  let currentGateLift = 0;

  const getSlope1S = (b: RAPIER.RigidBody): number => {
    const t = b.translation();
    return (t.x - s1.x) * cos1 + (t.y - s1.y) * sin1;
  };

  for (let frame = 0; frame < frameCount; frame++) {
    if (frame >= collapseStart && frame < morphStart && frame > collapseStart) {
      rubbleWorld.step();
    }
    if (frame >= collapseStart) {
      for (let p = 0; p < pieceCount; p++) {
        const pos = rubbleBodies[p].translation();
        const rot = rubbleBodies[p].rotation();
        const o = frame * pieceCount * 3 + p * 3;
        pieceData[o] = pos.x * PPM;
        pieceData[o + 1] = pos.y * PPM;
        pieceData[o + 2] = rot;
      }
    } else {
      for (let p = 0; p < pieceCount; p++) {
        const o = frame * pieceCount * 3 + p * 3;
        pieceData[o] = request.pieces[p].x;
        pieceData[o + 1] = request.pieces[p].y;
        pieceData[o + 2] = 0;
      }
    }

    if (frame < morphStart) {
      pieceOpacity.fill(1, frame * pieceCount, (frame + 1) * pieceCount);
    }

    if (frame >= morphStart && frame < shatterStart) {
      const fadeFrames = 18;
      for (let i = 0; i < ballCount; i++) {
        const appear = appearFrames[i];
        if (frame >= appear && !balls[i]) {
          const jitter = (i % 2 === 0 ? -1 : 1) * 0.012;
          balls[i] = createRampBall(RAPIER, ramp, spawnPos.x + jitter, spawnPos.y);
        }
        const t = clamp01((frame - appear) / fadeFrames);
        const eased = easeInOutCubic(t);
        ballOpacity[frame * ballCount + i] = eased;
        ballScale[frame * ballCount + i] = t === 0 ? 0 : 0.25 + 0.75 * eased;
      }

      for (let p = 0; p < pieceCount; p++) {
        const assigned = p % ballCount;
        const t = clamp01((frame - appearFrames[assigned]) / fadeFrames);
        pieceOpacity[frame * pieceCount + p] = 1 - easeInOutCubic(t);
      }

      let targetGateLift = 0;
      if (gatePhase === "collect") {
        if (frame >= collectCompleteFrame) gatePhase = "open_for_one";
      } else if (gatePhase === "open_for_one") {
        if (activeLeadBallIdx === -1) {
          let bestS = -Infinity;
          for (let i = 0; i < ballCount; i++) {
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
          const lead = balls[activeLeadBallIdx];
          if (lead && getSlope1S(lead) > g.sOffset + CFG.ballRadius * 0.45) {
            ballReleased[activeLeadBallIdx] = true;
            releasedTotal += 1;
            activeLeadBallIdx = -1;
            gatePhase = "close_wait";
            waitFramesLeft = 8;
            targetGateLift = 0;
            if (steepenStartFrame === -1) steepenStartFrame = frame + 20;
          }
        }
      } else if (gatePhase === "close_wait") {
        if (waitFramesLeft > 0) {
          waitFramesLeft -= 1;
        } else if (releasedTotal < ballCount) {
          gatePhase = "open_for_one";
        }
      }

      const liftStep = targetGateLift < currentGateLift ? 0.22 : 0.13;
      if (currentGateLift < targetGateLift) {
        currentGateLift = Math.min(targetGateLift, currentGateLift + liftStep);
      } else if (currentGateLift > targetGateLift) {
        currentGateLift = Math.max(targetGateLift, currentGateLift - liftStep);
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

      let angle = s2.startAngle;
      if (steepenStartFrame !== -1 && frame >= steepenStartFrame) {
        const duration = Math.max(120, shatterStart - 40 - steepenStartFrame);
        angle = s2.startAngle + (s2.endAngle - s2.startAngle) * easeInOutCubic((frame - steepenStartFrame) / duration);
      }
      slope2Body.setNextKinematicRotation(angle);

      if (frame > morphStart) rampWorld.step();

      for (let i = 0; i < ballCount; i++) {
        const b = balls[i];
        if (!b) continue;
        const pos = b.translation();
        const rot = b.rotation();
        const o = frame * ballCount * 3 + i * 3;
        ballData[o] = pos.x;
        ballData[o + 1] = pos.y;
        ballData[o + 2] = rot;
      }

      const gp = gateBody.translation();
      gateData[frame * 3] = gp.x;
      gateData[frame * 3 + 1] = gp.y;
      gateData[frame * 3 + 2] = gateBody.rotation();
      slope2Angles[frame] = slope2Body.rotation();
      releasedCount[frame] = releasedTotal;
    } else if (frame < morphStart) {
      const gp = gateBody.translation();
      gateData[frame * 3] = gp.x;
      gateData[frame * 3 + 1] = gp.y;
      gateData[frame * 3 + 2] = gateBody.rotation();
      slope2Angles[frame] = s2.startAngle;
    }

    if (frame >= shatterStart) {
      const sf = frame - shatterStart;
      for (let p = 0; p < pieceCount; p++) pieceOpacity[frame * pieceCount + p] = 0;
      for (let i = 0; i < ballCount; i++) {
        ballOpacity[frame * ballCount + i] = 0;
        ballScale[frame * ballCount + i] = 0;
      }
      gateData[frame * 3] = gateData[(shatterStart - 1) * 3];
      gateData[frame * 3 + 1] = gateData[(shatterStart - 1) * 3 + 1];
      gateData[frame * 3 + 2] = gateData[(shatterStart - 1) * 3 + 2];
      slope2Angles[frame] = slope2Angles[shatterStart - 1];
      releasedCount[frame] = releasedCount[shatterStart - 1];

      if (sf === 0) {
        const rng = makeRng(20261225);
        const shatterWorld = new RAPIER.World({ x: 0, y: -9.81 });
        shatterWorld.integrationParameters.dt = dt;
        shatterWorld.createCollider(
          RAPIER.ColliderDesc.cuboid(5.2, 0.1).setTranslation(0, -3.42)
        );
        const perBall = request.fragmentsPerBall;
        const fragBodies: RAPIER.RigidBody[] = [];
        for (let i = 0; i < ballCount; i++) {
          const b = balls[i];
          const pos = b ? b.translation() : spawnPos;
          for (let j = 0; j < perBall; j++) {
            const a = (j / perBall) * Math.PI * 2 + rng() * 0.4;
            const speed = 2.4 + rng() * 1.6;
            const body = shatterWorld.createRigidBody(
              RAPIER.RigidBodyDesc.dynamic()
                .setTranslation(pos.x, pos.y)
                .setLinvel(Math.cos(a) * speed, Math.sin(a) * speed + 1.2)
                .setAngvel((rng() - 0.5) * 10)
                .setLinearDamping(0.1)
            );
            shatterWorld.createCollider(
              RAPIER.ColliderDesc.cuboid(0.055, 0.055)
                .setDensity(0.8)
                .setRestitution(0.25),
              body
            );
            fragBodies.push(body);
          }
        }
        for (let j = 0; j < fragBodies.length; j++) {
          const p = fragBodies[j].translation();
          const r = fragBodies[j].rotation();
          const o = j * 3;
          fragmentData[o] = p.x;
          fragmentData[o + 1] = p.y;
          fragmentData[o + 2] = r;
        }
        for (let s = 1; s < shatterFrames; s++) {
          shatterWorld.step();
          for (let j = 0; j < fragBodies.length; j++) {
            const p = fragBodies[j].translation();
            const r = fragBodies[j].rotation();
            const o = s * fragmentCount * 3 + j * 3;
            fragmentData[o] = p.x;
            fragmentData[o + 1] = p.y;
            fragmentData[o + 2] = r;
          }
        }
        shatterWorld.free();
      }
    }
  }

  rubbleWorld.free();
  rampWorld.free();

  return {
    fps: STAGE_CONFIG.fps,
    frameCount,
    pieceCount,
    ballCount,
    fragmentCount,
    collapseStart,
    morphStart,
    slopeOneStart,
    slopeTwoStart,
    shatterStart,
    pieceData,
    pieceOpacity,
    ballData,
    ballOpacity,
    ballScale,
    fragmentData,
    gateData,
    slope2Angles,
    releasedCount,
    recordDurationMs: Math.round(performance.now() - startTime),
  };
}

self.onmessage = async (event: MessageEvent<StageRequest>) => {
  try {
    const recording = await run(event.data);
    const message: StageWorkerMessage = { type: "complete", recording };
    self.postMessage(message, [
      recording.pieceData.buffer,
      recording.pieceOpacity.buffer,
      recording.ballData.buffer,
      recording.ballOpacity.buffer,
      recording.ballScale.buffer,
      recording.fragmentData.buffer,
      recording.gateData.buffer,
      recording.slope2Angles.buffer,
      recording.releasedCount.buffer,
    ]);
  } catch (err) {
    const message: StageWorkerMessage = {
      type: "error",
      message: err instanceof Error ? err.message : "Stage recording failed",
    };
    self.postMessage(message);
  }
};
