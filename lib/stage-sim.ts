import RAPIER from "@dimforge/rapier2d-compat";
import { STAGE_CONFIG, TOTAL_STAGE_FRAMES, phaseStart } from "@/content/design";
import {
  createRampBall,
  createRubbleWorld,
  createStageWorld,
  easeInOutCubic,
  localToWorld,
  rampSpawn,
  slope2CenterForAngle,
  type StageWorld,
} from "@/lib/ramp-physics";
import type { StageRecording, StageRequest } from "@/lib/stage-types";

const PPM = STAGE_CONFIG.pixelsPerMeter;

/** Bump on every choreography change so stale recordings are detectable. */
const STAGE_SIM_VERSION = 4;

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function nowMs(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

/**
 * Precomputes the entire physics story as a recording:
 *
 *   hold → float (gravity off) → slam → settle → accretion (rubble becomes
 *   spheres) → drain → ramp one (skills pile at the gate) → release
 *   (one by one onto ramp two) → steepen (pivot rotation, escape) →
 *   basin (corner pocket — the cast parks for the rest of the site).
 *
 * Scroll scrubs the recording afterwards, which makes playback perfectly
 * deterministic and reversible.
 */
export async function runStageSim(
  request: StageRequest,
  ballFamilies: Uint8Array
): Promise<StageRecording> {
  const started = nowMs();
  await RAPIER.init();

  const dt = 1 / STAGE_CONFIG.fps;
  const frameCount = TOTAL_STAGE_FRAMES;
  const pieceCount = request.pieces.length;
  const ballCount = request.ballCount;
  const rng = makeRng(20270101);

  const floatStart = phaseStart("float");
  const slamStart = phaseStart("slam");
  const accretionStart = phaseStart("accretion");
  const drainStart = phaseStart("drain");
  const slopeOneStart = phaseStart("slopeOne");
  const releaseStart = phaseStart("release");
  const steepenStart = phaseStart("steepen");
  const basinStart = phaseStart("basin");

  const pieceData = new Float32Array(frameCount * pieceCount * 3);
  const pieceOpacity = new Float32Array(frameCount * pieceCount);
  const ballData = new Float32Array(frameCount * ballCount * 3);
  const ballOpacity = new Float32Array(frameCount * ballCount);
  const ballScale = new Float32Array(frameCount * ballCount);
  const gateData = new Float32Array(frameCount * 3);
  const slope2Angles = new Float32Array(frameCount);

  // ---------------------------------------------------------------- rubble
  const rubble = createRubbleWorld(RAPIER, dt);
  const pieceBodies = request.pieces.map((p) => {
    const hw = Math.max(0.012, p.width / (PPM * 2));
    const hh = Math.max(0.012, p.height / (PPM * 2));
    const body = rubble.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(p.x / PPM, p.y / PPM)
        .setLinearDamping(0.18)
        .setAngularDamping(0.22)
    );
    rubble.createCollider(
      RAPIER.ColliderDesc.cuboid(hw, hh)
        .setDensity(0.6)
        .setFriction(0.65)
        .setRestitution(0.05),
      body
    );
    return body;
  });
  const pieceAlive = new Array<boolean>(pieceCount).fill(true);
  const pieceCaptureFrame = new Array<number>(pieceCount).fill(-1);
  const lastPiece = request.pieces.map((p) => ({ x: p.x / PPM, y: p.y / PPM, rot: 0 }));

  // ---------------------------------------------------------------- ramp
  const stage: StageWorld = createStageWorld(RAPIER, dt, request.mobile);
  const s1 = stage.slope1;
  const cos1 = Math.cos(s1.angle);
  const sin1 = Math.sin(s1.angle);
  const spawn = rampSpawn(stage);

  const ballBodies: Array<RAPIER.RigidBody | null> = new Array(ballCount).fill(null);
  const ballInRubble = new Array<boolean>(ballCount).fill(false);
  const captures = new Array<number>(ballCount).fill(0);
  const ballReleased = new Array<boolean>(ballCount).fill(false);
  const lastBall: Array<{ x: number; y: number; rot: number }> = Array.from(
    { length: ballCount },
    () => ({ x: spawn.x, y: spawn.y, rot: 0 })
  );
  const appearFrames: number[] = [];
  for (let i = 0; i < ballCount; i++) {
    appearFrames.push(
      slopeOneStart + Math.round(lerp(10, STAGE_CONFIG.slopeOneFrames - 60, i / (ballCount - 1)))
    );
  }
  const drainFadeStart = (i: number) => drainStart + i * 4;

  // Gate bookkeeping.
  let activeLead = -1;
  let currentGateLift = 0;
  let gateOpenPrev = false;
  let currentS2Angle = stage.slope2.startAngle;

  const targetPerBall = pieceCount / ballCount;
  const seedFor = (i: number): { x: number; y: number } => {
    if (pieceCount >= ballCount) {
      const p = request.pieces[Math.floor((i * pieceCount) / ballCount)];
      const x = clamp(p.x / PPM, -4.4, 4.4);
      return { x, y: p.y / PPM };
    }
    return { x: lerp(-3.4, 3.4, i / (ballCount - 1)), y: STAGE_CONFIG.floor.y + STAGE_CONFIG.ballRadius };
  };

  // Gate bookkeeping lives above; slope helpers here.
  const slope1S = (b: RAPIER.RigidBody): number => {
    const t = b.translation();
    return (t.x - s1.x) * cos1 + (t.y - s1.y) * sin1;
  };

  const rubbleGravity = (x: number, y: number) => {
    rubble.gravity = { x, y };
  };

  for (let frame = 0; frame < frameCount; frame++) {
    const inAccretion = frame >= accretionStart && frame < drainStart;
    const inDrain = frame >= drainStart && frame < slopeOneStart;
    const inRamp = frame >= slopeOneStart;

    // ---- gravity & phases for the rubble world
    if (frame === floatStart) {
      rubbleGravity(0, 2.2);
      for (const b of pieceBodies) {
        b.wakeUp();
        b.setAngvel((rng() - 0.5) * 1.4, true);
      }
    }
    if (frame === slamStart) {
      rubbleGravity(0, -16.5);
      for (const b of pieceBodies) b.wakeUp();
    }
    if (frame === slamStart + 45) rubbleGravity(0, -9.81);
    if (frame === accretionStart) rubbleGravity(0, -9.81);

    const rubbleStepping = frame >= floatStart && frame < slopeOneStart;
    if (rubbleStepping) rubble.step();

    // ---- accretion: pull living pieces toward their nearest ball
    if (inAccretion) {
      const ballPositions = ballBodies.map((b) => (b ? b.translation() : null));
      for (let p = 0; p < pieceCount; p++) {
        if (!pieceAlive[p]) continue;
        const body = pieceBodies[p];
        const t = body.translation();
        let best = -1;
        let bestD = Infinity;
        for (let i = 0; i < ballCount; i++) {
          const bp = ballPositions[i];
          if (!bp) continue;
          const d = (bp.x - t.x) ** 2 + (bp.y - t.y) ** 2;
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
        if (best === -1) continue;
        const bp = ballPositions[best]!;
        const dx = bp.x - t.x;
        const dy = bp.y - t.y;
        const d = Math.sqrt(bestD) || 1;
        const half = Math.max(
          request.pieces[p].width,
          request.pieces[p].height
        ) / (PPM * 2);
        if (d < STAGE_CONFIG.ballRadius + half * 0.55) {
          pieceAlive[p] = false;
          pieceCaptureFrame[p] = frame;
          captures[best] += 1;
          rubble.removeRigidBody(body);
          continue;
        }
        const m = body.mass();
        const k = Math.min(14, 3 + d * 2.2);
        body.resetForces(true);
        body.addForce({ x: (dx / d) * m * k, y: (dy / d) * m * k }, true);
      }
    }

    // ---- spawn the seeds
    if (frame === accretionStart) {
      for (let i = 0; i < ballCount; i++) {
        const seed = seedFor(i);
        const body = rubble.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(seed.x, seed.y)
            .setLinearDamping(0.3)
            .setAngularDamping(0.2)
        );
        rubble.createCollider(
          RAPIER.ColliderDesc.ball(STAGE_CONFIG.ballRadius)
            .setDensity(1.4)
            .setFriction(0.3)
            .setRestitution(0),
          body
        );
        ballBodies[i] = body;
        ballInRubble[i] = true;
        lastBall[i] = { x: seed.x, y: seed.y, rot: 0 };
      }
    }

    // ---- drain: balls dissolve back into the stage
    if (inDrain) {
      for (let i = 0; i < ballCount; i++) {
        const fadeAt = drainFadeStart(i) + 14;
        if (ballInRubble[i] && frame >= fadeAt) {
          ballInRubble[i] = false;
          if (ballBodies[i]) rubble.removeRigidBody(ballBodies[i]!);
          ballBodies[i] = null;
        }
      }
      // Force-capture any piece that never reached a seed so nothing
      // floats frozen mid-air for the rest of the site.
      if (frame === drainStart) {
        for (let p = 0; p < pieceCount; p++) {
          if (pieceAlive[p]) {
            pieceAlive[p] = false;
            pieceCaptureFrame[p] = frame;
            rubble.removeRigidBody(pieceBodies[p]);
          }
        }
      }
    }

    // ---- record pieces
    if (frame < floatStart) {
      for (let p = 0; p < pieceCount; p++) {
        const o = frame * pieceCount * 3 + p * 3;
        pieceData[o] = request.pieces[p].x;
        pieceData[o + 1] = request.pieces[p].y;
        pieceData[o + 2] = 0;
      }
      pieceOpacity.fill(1, frame * pieceCount, (frame + 1) * pieceCount);
    } else {
      for (let p = 0; p < pieceCount; p++) {
        const body = pieceBodies[p];
        let x = lastPiece[p].x;
        let y = lastPiece[p].y;
        let rot = lastPiece[p].rot;
        if (pieceAlive[p] && body) {
          const t = body.translation();
          x = t.x * PPM;
          y = t.y * PPM;
          rot = body.rotation();
          lastPiece[p] = { x, y, rot };
        }
        const o = frame * pieceCount * 3 + p * 3;
        pieceData[o] = x;
        pieceData[o + 1] = y;
        pieceData[o + 2] = rot;
        const captured = pieceCaptureFrame[p];
        const op =
          captured === -1
            ? 1
            : clamp(1 - (frame - captured) / 6, 0, 1);
        pieceOpacity[frame * pieceCount + p] = op;
      }
    }

    // ---- gate + slope two + ramp stepping
    if (inRamp) {
      // Metronome gate: cycles open/closed on a fixed cadence once the
      // release phase begins. When the gate opens, the queued lead ball
      // gets a scripted downhill nudge — a resting ball can't clear the
      // gate's own diameter inside one window on gravity alone.
      let targetLift = 0;
      const gateActive = frame >= releaseStart + 10 && frame < steepenStart + 20;
      if (gateActive) {
        targetLift = frame % 40 < 26 ? stage.gate.openLift : 0;
      }
      const step = 0.2;
      currentGateLift =
        targetLift > currentGateLift
          ? Math.min(targetLift, currentGateLift + step)
          : Math.max(targetLift, currentGateLift - step);
      // The gate takes ~4 frames to rise; nudge the lead ball only once
      // it is fully open, or the ball just slams into the half-open gate.
      const fullyOpen = currentGateLift >= stage.gate.openLift - 0.01;
      const gateJustOpened = fullyOpen && !gateOpenPrev;
      gateOpenPrev = fullyOpen;

      if (activeLead === -1) {
        let bestS = -Infinity;
        for (let i = 0; i < ballCount; i++) {
          const b = ballBodies[i];
          if (!b || ballReleased[i]) continue;
          const s = slope1S(b);
          if (s > bestS) {
            bestS = s;
            activeLead = i;
          }
        }
      }
      if (activeLead !== -1) {
        const lead = ballBodies[activeLead];
        if (lead) {
          if (gateJustOpened) {
            // A resting ball can't clear the gate's own diameter on gravity
            // alone inside one window — the mechanism carries it through.
            lead.wakeUp();
            lead.setLinvel(
              { x: 1.7 * Math.cos(s1.angle), y: 1.7 * Math.sin(s1.angle) },
              true
            );
          }
          if (slope1S(lead) > stage.gateS + STAGE_CONFIG.ballRadius * 0.45) {
            ballReleased[activeLead] = true;
            activeLead = -1;
          }
        }
      }
      const gatePos = localToWorld(
        s1.x,
        s1.y,
        s1.angle,
        stage.gateS,
        stage.gateClosedN + currentGateLift
      );
      stage.gateBody.setNextKinematicTranslation({ x: gatePos.x, y: gatePos.y });
      stage.gateBody.setNextKinematicRotation(s1.angle);

      if (frame >= steepenStart) {
        const duration = STAGE_CONFIG.steepenFrames * 0.9;
        currentS2Angle = lerp(
          stage.slope2.startAngle,
          stage.slope2.endAngle,
          easeInOutCubic((frame - steepenStart) / duration)
        );
      }
      const center = slope2CenterForAngle(stage, currentS2Angle);
      stage.slope2Body.setNextKinematicTranslation({ x: center.x, y: center.y });
      stage.slope2Body.setNextKinematicRotation(currentS2Angle);

      // Reborn balls enter ramp one.
      for (let i = 0; i < ballCount; i++) {
        if (frame === appearFrames[i]) {
          const jitter = (i % 2 === 0 ? -1 : 1) * 0.012;
          ballBodies[i] = createRampBall(RAPIER, stage, spawn.x + jitter, spawn.y, 0.6);
          ballInRubble[i] = false;
        }
      }

      stage.world.step();
    }

    // ---- record gate & slope two
    const gp = stage.gateBody.translation();
    gateData[frame * 3] = gp.x;
    gateData[frame * 3 + 1] = gp.y;
    gateData[frame * 3 + 2] = stage.gateBody.rotation();
    slope2Angles[frame] = currentS2Angle;

    // ---- record balls
    for (let i = 0; i < ballCount; i++) {
      const body = ballBodies[i];
      let x = lastBall[i].x;
      let y = lastBall[i].y;
      let rot = lastBall[i].rot;
      if (body) {
        const t = body.translation();
        x = t.x;
        y = t.y;
        rot = body.rotation();
        lastBall[i] = { x, y, rot };
      }
      const o = frame * ballCount * 3 + i * 3;
      ballData[o] = x;
      ballData[o + 1] = y;
      ballData[o + 2] = rot;

      let opacity = 0;
      let scale = 1;
      if (frame < drainStart) {
        const t = clamp((frame - accretionStart) / 10, 0, 1);
        opacity = t;
        scale = 0.3 + 0.7 * clamp(captures[i] / Math.max(1, targetPerBall), 0, 1);
      }
      if (inDrain) {
        const t = clamp((frame - drainFadeStart(i)) / 14, 0, 1);
        opacity = 1 - t;
        scale = 0.3 + 0.7 * clamp(captures[i] / Math.max(1, targetPerBall), 0, 1);
      }
      if (frame >= slopeOneStart) {
        const t = clamp((frame - appearFrames[i]) / 8, 0, 1);
        opacity = t;
        scale = 1;
      }
      ballOpacity[frame * ballCount + i] = opacity;
      ballScale[frame * ballCount + i] = scale;
    }
  }

  rubble.free();
  stage.world.free();

  return {
    fps: STAGE_CONFIG.fps,
    frameCount,
    pieceCount,
    ballCount,
    collapseStart: floatStart,
    slamStart,
    accretionStart,
    drainStart,
    slopeOneStart,
    releaseStart,
    steepenStart,
    basinStart,
    pieceData,
    pieceOpacity,
    ballData,
    ballOpacity,
    ballScale,
    gateData,
    slope2Angles,
    ballFamilies,
    simVersion: STAGE_SIM_VERSION,
    recordDurationMs: Math.round(nowMs() - started),
  };
}
