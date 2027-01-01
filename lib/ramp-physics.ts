import type * as RAPIER_NS from "@dimforge/rapier2d-compat";
import { STAGE_CONFIG } from "@/content/design";

export type RapierModule = typeof import("@dimforge/rapier2d-compat").default;

export function localToWorld(
  cx: number,
  cy: number,
  angle: number,
  s: number,
  n: number
): { x: number; y: number } {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: cx + s * cos - n * sin,
    y: cy + s * sin + n * cos,
  };
}

export function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export interface StageWorld {
  world: RAPIER_NS.World;
  gateBody: RAPIER_NS.RigidBody;
  slope2Body: RAPIER_NS.RigidBody;
  gateClosedN: number;
  /** s-coordinate of the gate along ramp one (already x-scaled). */
  gateS: number;
  slope1: { x: number; y: number; halfLength: number; halfThickness: number; angle: number };
  slope2: { x: number; y: number; halfLength: number; halfThickness: number; startAngle: number; endAngle: number };
  gate: { sOffset: number; halfWidth: number; halfHeight: number; openLift: number };
  funnel: { x: number; y: number; halfLength: number; halfThickness: number; angle: number };
}

/** Ramp two rotates about its left tip, so the exit point above the pocket never moves. */
export function slope2Pivot(w: StageWorld): { x: number; y: number } {
  return localToWorld(
    w.slope2.x,
    w.slope2.y,
    w.slope2.startAngle,
    -w.slope2.halfLength,
    0
  );
}

export function slope2CenterForAngle(w: StageWorld, angle: number): { x: number; y: number } {
  const pivot = slope2Pivot(w);
  return localToWorld(pivot.x, pivot.y, angle, w.slope2.halfLength, 0);
}

/** The rubble world: floor + far guard walls. Hero pieces collapse and
 *  accrete here. Statics are attached to an explicit fixed body — parentless
 *  colliders depenetrate violently in some bundler-built workers. The guard
 *  walls sit beyond the widest hero piece so nothing ever spawns overlapped. */
export function createRubbleWorld(RAPIER: RapierModule, dt: number): RAPIER_NS.World {
  const world = new RAPIER.World({ x: 0, y: -9.81 });
  world.integrationParameters.dt = dt;
  world.integrationParameters.numSolverIterations = 4;
  const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const f = STAGE_CONFIG.floor;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(6.5, 0.1).setTranslation(0, f.y - 0.1).setFriction(0.75),
    ground
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 4.3).setTranslation(-6.5, 0).setFriction(0.4),
    ground
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 4.3).setTranslation(6.5, 0).setFriction(0.4),
    ground
  );
  return world;
}

/**
 * The ramp world: ramp one + gate, ramp two (pivot-rotating), catchers,
 * funnel and corner pocket — everything after the drain.
 */
export function createStageWorld(
  RAPIER: RapierModule,
  dt: number,
  mobile: boolean
): StageWorld {
  const xs = mobile ? STAGE_CONFIG.mobileScaleX : 1;
  const world = new RAPIER.World({ x: 0, y: -9.81 });
  world.integrationParameters.dt = dt;
  world.integrationParameters.numSolverIterations = 8;

  const cfg = STAGE_CONFIG;
  const s1 = {
    x: cfg.slope1.x * xs,
    y: cfg.slope1.y,
    halfLength: cfg.slope1.halfLength * xs,
    halfThickness: cfg.slope1.halfThickness,
    angle: cfg.slope1.angle,
  };
  const s2 = {
    x: cfg.slope2.x * xs,
    y: cfg.slope2.y,
    halfLength: cfg.slope2.halfLength * xs,
    halfThickness: cfg.slope2.halfThickness,
    startAngle: cfg.slope2.startAngle,
    endAngle: cfg.slope2.endAngle,
  };
  const g = {
    sOffset: cfg.gate.sOffset * xs,
    halfWidth: cfg.gate.halfWidth,
    halfHeight: cfg.gate.halfHeight,
    openLift: cfg.gate.openLift,
  };
  const funnel = {
    x: cfg.funnel.x * xs,
    y: cfg.funnel.y,
    halfLength: cfg.funnel.halfLength * xs,
    halfThickness: cfg.funnel.halfThickness,
    angle: cfg.funnel.angle,
  };

  // Ramp one — fixed, downhill to the right.
  const slope1Body = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(s1.x, s1.y).setRotation(s1.angle)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(s1.halfLength, s1.halfThickness)
      .setFriction(0.38)
      .setRestitution(0),
    slope1Body
  );
  // Backstop so spawned balls can't roll off the top of ramp one.
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 0.55)
      .setTranslation(-s1.halfLength + 0.08, s1.halfThickness + 0.55)
      .setFriction(0.4)
      .setRestitution(0.08),
    slope1Body
  );

  // The gate — kinematic bar that lifts to release one ball at a time.
  const gateClosedN = s1.halfThickness + g.halfHeight;
  const gateStart = localToWorld(s1.x, s1.y, s1.angle, g.sOffset, gateClosedN);
  const gateBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(gateStart.x, gateStart.y)
      .setRotation(s1.angle)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(g.halfWidth, g.halfHeight)
      .setFriction(0.25)
      .setRestitution(0.02),
    gateBody
  );

  // Ramp two — kinematic, rotates about its left tip.
  const slope2Body = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased()
      .setTranslation(s2.x, s2.y)
      .setRotation(s2.startAngle)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(s2.halfLength, s2.halfThickness)
      .setFriction(0.58)
      .setRestitution(0.06),
    slope2Body
  );
  // Tall cup lip at the far end — balls arriving from ramp one's tip at up
  // to ~5 m/s must never clear it. A raised lip also reads as a half-pipe.
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.12, 1.5)
      .setTranslation(s2.halfLength - 0.06, s2.halfThickness + 1.5)
      .setFriction(0.45)
      .setRestitution(0.06),
    slope2Body
  );

  // The funnel + corner pocket that balls settle in.
  const funnelBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(funnel.x, funnel.y).setRotation(funnel.angle)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(funnel.halfLength, funnel.halfThickness)
      .setFriction(0.15)
      .setRestitution(0.04),
    funnelBody
  );
  // Seal beneath the funnel's high end so nothing can slip behind it.
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.08, 0.55)
      .setTranslation(funnel.x + funnel.halfLength, funnel.y - 0.45)
      .setFriction(0.4),
    funnelBody
  );

  // Stage floor + walls (the left wall closes the pocket), on one fixed body.
  const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  const f = STAGE_CONFIG.floor;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(f.halfWidth, 0.1).setTranslation(0, f.y - 0.1).setFriction(0.75),
    ground
  );
  const w = STAGE_CONFIG.walls;
  const wallX = w.x * xs;
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, w.halfHeight).setTranslation(-wallX, 0).setFriction(0.4),
    ground
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, w.halfHeight).setTranslation(wallX, 0).setFriction(0.4),
    ground
  );

  const stage: StageWorld = {
    world,
    gateBody,
    slope2Body,
    gateClosedN,
    gateS: g.sOffset,
    slope1: s1,
    slope2: s2,
    gate: g,
    funnel,
  };

  // Park ramp two at its start angle.
  const startCenter = slope2CenterForAngle(stage, s2.startAngle);
  slope2Body.setNextKinematicTranslation({ x: startCenter.x, y: startCenter.y });
  slope2Body.setNextKinematicRotation(s2.startAngle);
  return stage;
}

export function createRampBall(
  RAPIER: RapierModule,
  stage: StageWorld,
  x: number,
  y: number,
  vx = 0
): RAPIER_NS.RigidBody {
  const body = stage.world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y)
      .setLinvel(vx, 0)
      .setCcdEnabled(true)
      .setCanSleep(false)
      .setLinearDamping(0.12)
      .setAngularDamping(0.12)
  );
  stage.world.createCollider(
    RAPIER.ColliderDesc.ball(STAGE_CONFIG.ballRadius)
      .setDensity(1.4)
      .setFriction(0.08)
      .setRestitution(0),
    body
  );
  return body;
}

/** Spawn point for balls entering ramp one (already x-scaled). */
export function rampSpawn(stage: StageWorld): { x: number; y: number } {
  const s = -stage.slope1.halfLength + 0.55;
  const n = stage.slope1.halfThickness + STAGE_CONFIG.ballRadius + 0.06;
  return localToWorld(stage.slope1.x, stage.slope1.y, stage.slope1.angle, s, n);
}
