import type * as RAPIER_NS from "@dimforge/rapier2d-compat";

export type RapierModule = typeof import("@dimforge/rapier2d-compat").default;

export interface RampConfig {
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

export interface RampWorld {
  world: RAPIER_NS.World;
  gateBody: RAPIER_NS.RigidBody;
  slope2Body: RAPIER_NS.RigidBody;
  gateClosedN: number;
  slope1: RampConfig["slope1"];
  slope2: RampConfig["slope2"];
  gate: RampConfig["gate"];
  ballRadius: number;
}

export function createRampWorld(
  RAPIER: RapierModule,
  cfg: RampConfig,
  dt: number
): RampWorld {
  const world = new RAPIER.World({ x: 0, y: -9.81 });
  world.integrationParameters.dt = dt;
  world.integrationParameters.numSolverIterations = 8;
  world.integrationParameters.maxCcdSubsteps = 4;

  const s1 = cfg.slope1;
  const slope1Body = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed()
      .setTranslation(s1.x, s1.y)
      .setRotation(s1.angle)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(s1.halfLength, s1.halfThickness)
      .setFriction(0.25)
      .setRestitution(0),
    slope1Body
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.1, 0.55)
      .setTranslation(-s1.halfLength + 0.08, s1.halfThickness + 0.55)
      .setFriction(0.4)
      .setRestitution(0.08),
    slope1Body
  );

  const g = cfg.gate;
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

  const s2 = cfg.slope2;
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
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.12, 0.65)
      .setTranslation(-s2.halfLength + 0.1, s2.halfThickness + 0.65)
      .setFriction(0.45)
      .setRestitution(0.06),
    slope2Body
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.12, 0.55)
      .setTranslation(s2.halfLength - 0.1, s2.halfThickness + 0.55)
      .setFriction(0.4)
      .setRestitution(0.05),
    slope2Body
  );

  const guidePos = localToWorld(s1.x, s1.y, s1.angle, s1.halfLength + 0.68, -0.35);
  const guideBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(guidePos.x, guidePos.y)
  );
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(0.08, 1.35)
      .setFriction(0.25)
      .setRestitution(0.05),
    guideBody
  );

  return {
    world,
    gateBody,
    slope2Body,
    gateClosedN,
    slope1: s1,
    slope2: s2,
    gate: g,
    ballRadius: cfg.ballRadius,
  };
}

export function createRampBall(
  RAPIER: RapierModule,
  ramp: RampWorld,
  x: number,
  y: number
): RAPIER_NS.RigidBody {
  const body = ramp.world.createRigidBody(
    RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(x, y)
      .setCcdEnabled(true)
      .setLinearDamping(0.12)
      .setAngularDamping(0.12)
  );
  ramp.world.createCollider(
    RAPIER.ColliderDesc.ball(ramp.ballRadius)
      .setDensity(1.4)
      .setFriction(0.25)
      .setRestitution(0),
    body
  );
  return body;
}
