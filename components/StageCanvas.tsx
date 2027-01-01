"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { STAGE_CONFIG } from "@/content/design";
import { LEAD_BALLS, type ScrollDirector } from "@/lib/scroll-director";
import type { StageRecording } from "@/lib/stage-types";

const PPM = STAGE_CONFIG.pixelsPerMeter;

interface StageCanvasProps {
  recording: StageRecording;
  pieceTextures: HTMLCanvasElement[];
  textureScale: number;
  director: ScrollDirector;
  mobile: boolean;
}

const FAMILY_MATERIALS = [
  // core — graphite
  { color: "#33333E", metalness: 0.85, roughness: 0.34 },
  // frontend — violet satin
  { color: "#7C5CF0", metalness: 0.42, roughness: 0.26 },
  // backend — brushed steel
  { color: "#A7A9B8", metalness: 0.95, roughness: 0.22 },
  // systems — smoked glass
  { color: "#443A6E", metalness: 0.55, roughness: 0.1 },
] as const;

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function ease(t: number): number {
  return clamp(t, 0, 1) ** 2 * (3 - 2 * clamp(t, 0, 1));
}

interface BallVisual {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
}

function StageScene({
  recording,
  pieceTextures,
  textureScale,
  director,
  mobile,
}: StageCanvasProps) {
  const { camera, invalidate, gl, scene } = useThree();

  const pieceMeshes = useRef<Array<THREE.Mesh | null>>([]);
  const pieceMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const balls = useRef<BallVisual[]>([]);
  const rampGroups = useRef<Record<string, THREE.Group | null>>({});
  const coreMesh = useRef<THREE.Mesh | null>(null);
  const coreMat = useRef<THREE.MeshStandardMaterial | null>(null);
  const parallax = useRef({ x: 0, y: 0 });
  const ballScreen = useRef<Array<{ x: number; y: number; r: number; on: boolean }>>([]);

  const { pieceCount, ballCount } = recording;

  const pieceMaps = useMemo(
    () =>
      pieceTextures.map((canvas) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        return tex;
      }),
    [pieceTextures]
  );

  const ballMaterials = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    for (let i = 0; i < ballCount; i++) {
      const family = recording.ballFamilies[i] ?? 0;
      const spec = FAMILY_MATERIALS[family] ?? FAMILY_MATERIALS[0];
      list.push(
        new THREE.MeshStandardMaterial({
          color: spec.color,
          metalness: spec.metalness,
          roughness: spec.roughness,
          emissive: new THREE.Color("#8B5CF6"),
          emissiveIntensity: 0,
          transparent: true,
          envMapIntensity: family === 3 ? 1.35 : 1.0,
        })
      );
    }
    return list;
  }, [ballCount, recording.ballFamilies]);

  // Environment lighting — one-time PMREM room, no network fetches.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    return () => {
      scene.environment = null;
      envTexture.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(() => {
    return () => {
      pieceMaps.forEach((t) => t.dispose());
      ballMaterials.forEach((m) => m.dispose());
    };
  }, [pieceMaps, ballMaterials]);

  // Camera framing.
  useEffect(() => {
    const t = director.transform;
    const cam = camera as THREE.OrthographicCamera;
    cam.position.set(0, t.camOffsetCssY / t.zoom, 10);
    cam.zoom = t.zoom;
    cam.updateProjectionMatrix();
    invalidate();
  }, [camera, director, invalidate]);

  useEffect(() => {
    director.onUpdate = () => invalidate();
    invalidate();
    return () => {
      director.onUpdate = null;
    };
  }, [director, invalidate]);

  // Pointer: parallax target + ball hit test.
  useEffect(() => {
    if (mobile) return;
    const onMove = (e: PointerEvent) => {
      const s = director.state;
      s.pointer.nx = (e.clientX / window.innerWidth - 0.5) * 2;
      s.pointer.ny = (window.innerHeight - e.clientY) / window.innerHeight - 0.5;
      s.pointer.active = true;
      let hit = -1;
      const list = ballScreen.current;
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        if (!b.on) continue;
        if (Math.hypot(e.clientX - b.x, e.clientY - b.y) < b.r) {
          hit = i;
          break;
        }
      }
      if (hit !== s.hoverBall) {
        s.hoverBall = hit;
        window.dispatchEvent(new CustomEvent("stage:hover-ball", { detail: hit }));
      }
      invalidate();
    };
    const onLeave = () => {
      const s = director.state;
      s.pointer.active = false;
      if (s.hoverBall !== -1) {
        s.hoverBall = -1;
        window.dispatchEvent(new CustomEvent("stage:hover-ball", { detail: -1 }));
        invalidate();
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, [director, invalidate, mobile]);

  // Skills overlay pins a ball from its row.
  useEffect(() => {
    const onPin = (e: Event) => {
      director.state.pinnedBall = (e as CustomEvent<number>).detail ?? -1;
      invalidate();
    };
    window.addEventListener("stage:pin-ball", onPin);
    return () => window.removeEventListener("stage:pin-ball", onPin);
  }, [director, invalidate]);

  useFrame(() => {
    const s = director.state;
    const frame = clamp(s.frame, 0, recording.frameCount - 1);
    const lastFrame = recording.frameCount - 1;
    const t = director.transform;
    const par = parallax.current;
    par.x = lerp(par.x, s.pointer.active ? -s.pointer.nx * 14 : 0, 0.1);
    par.y = lerp(par.y, s.pointer.active ? s.pointer.ny * 10 : 0, 0.1);
    const cam = camera as THREE.OrthographicCamera;
    if (Math.abs(cam.position.x - par.x) > 0.01 || Math.abs(cam.position.y - (t.camOffsetCssY / t.zoom + par.y)) > 0.01) {
      cam.position.x = par.x;
      cam.position.y = t.camOffsetCssY / t.zoom + par.y;
      cam.updateProjectionMatrix();
    }

    // ---------------- pieces (the collapsed hero)
    const { collapseStart } = recording;
    for (let p = 0; p < pieceCount; p++) {
      const mesh = pieceMeshes.current[p];
      const mat = pieceMats.current[p];
      if (!mesh || !mat) continue;
      const op = frame < collapseStart ? 1 : recording.pieceOpacity[frame * pieceCount + p];
      const visible = op > 0.005;
      mesh.visible = visible;
      if (!visible) continue;
      const o = frame * pieceCount * 3 + p * 3;
      mesh.position.set(recording.pieceData[o], recording.pieceData[o + 1], 0.05);
      mesh.rotation.z = recording.pieceData[o + 2];
      mesh.scale.set(
        pieceTextures[p].width / textureScale,
        pieceTextures[p].height / textureScale,
        1
      );
      mat.opacity = op;
    }

    // ---------------- ramp visibility window
    const rampFade = 1 - clamp((frame - (recording.basinStart + 40)) / 40, 0, 1);
    const rampOn = frame >= recording.slopeOneStart - 30 && rampFade > 0.01;
    const groups = rampGroups.current;
    for (const key of Object.keys(groups)) {
      const g = groups[key];
      if (!g) continue;
      g.visible = rampOn;
      if (!rampOn) continue;
      g.traverse((child) => {
        const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
        if (mat && "opacity" in mat) {
          mat.transparent = true;
          mat.opacity = rampFade;
        }
      });
    }
    // Floor hairline grounds the rubble too.
    if (groups.floor) {
      groups.floor.visible = frame >= recording.collapseStart - 10;
    }
    // Ramp two rotates about its pivot — the mesh follows the physics body.
    if (groups.slope2) {
      const angle = recording.slope2Angles[frame];
      const pivotX = s2x - Math.cos(s2cfg.startAngle) * s2Len;
      const pivotY = s2cfg.y - Math.sin(s2cfg.startAngle) * s2Len;
      groups.slope2.position.set(
        (pivotX + Math.cos(angle) * s2Len) * PPM,
        (pivotY + Math.sin(angle) * s2Len) * PPM,
        -0.1
      );
      groups.slope2.rotation.z = angle;
    }
    if (groups.gate) {
      const g3 = frame * 3;
      groups.gate.position.set(recording.gateData[g3] * PPM, recording.gateData[g3 + 1] * PPM, -0.04);
      groups.gate.rotation.z = recording.gateData[g3 + 2];
    }

    // ---------------- balls
    const parkedO = lastFrame * ballCount * 3;
    const docked = s.dockProgress;
    const converge = s.convergeProgress;
    const coreStage = s.coreCenter;
    const screen = ballScreen.current;
    if (screen.length !== ballCount) screen.length = ballCount;

    for (let i = 0; i < ballCount; i++) {
      const ball = balls.current[i];
      if (!ball) continue;
      const recO = frame * ballCount * 3 + i * 3;
      // ballData is in meters — the stage is laid out in stage px.
      let x = recording.ballData[recO] * PPM;
      let y = recording.ballData[recO + 1] * PPM;
      let scale = recording.ballScale[frame * ballCount + i];
      let opacity = recording.ballOpacity[frame * ballCount + i];

      if (s.trackDone || frame === lastFrame) {
        // Post-track: parked in the pocket, docking, converging.
        const px = recording.ballData[parkedO + i * 3] * PPM;
        const py = recording.ballData[parkedO + i * 3 + 1] * PPM;
        const leadIdx = LEAD_BALLS.indexOf(i);
        let cx = px;
        let cy = py;
        let cScale = 1;
        if (leadIdx !== -1) {
          const target = s.dockTargets[leadIdx];
          if (target) {
            const dp = ease(clamp(docked * 1.5 - leadIdx * 0.16, 0, 1));
            cx = lerp(px, target.x, dp);
            cy = lerp(py, target.y, dp);
            cScale = lerp(1, 0.52, dp);
          }
        }
        const cp = ease(clamp(converge * 1.3 - (i / ballCount) * 0.28, 0, 1));
        if (coreStage && cp > 0) {
          cx = lerp(cx, coreStage.x, cp);
          cy = lerp(cy, coreStage.y, cp);
          cScale = lerp(cScale, 0.12, cp);
        }
        x = cx;
        y = cy;
        scale = cScale;
        opacity = 1;

        // Project card pulse (only while parked and not yet docking).
        if (leadIdx !== -1 && docked < 0.1 && converge < 0.05) {
          const pulse = s.projectPulse[leadIdx] ?? 0;
          scale *= 1 + pulse * 0.1;
          ball.material.emissiveIntensity = Math.max(
            ball.material.emissiveIntensity,
            pulse * 1.1
          );
        }
      }

      // Hover / pinned highlight.
      const highlighted = i === s.hoverBall || i === s.pinnedBall;
      ball.material.emissiveIntensity = lerp(
        ball.material.emissiveIntensity,
        highlighted ? 0.85 : 0.05,
        0.35
      );
      if (highlighted) scale *= 1.07;

      const visible = opacity > 0.005 && scale > 0.005;
      ball.mesh.visible = visible;
      if (!visible) {
        screen[i] = { x: -1, y: -1, r: 0, on: false };
        continue;
      }
      ball.mesh.position.set(x, y, 0.2);
      ball.mesh.scale.setScalar(STAGE_CONFIG.ballRadius * PPM * scale);
      ball.material.opacity = opacity;

      // Screen-space position for the pointer hit test.
      const sx = window.innerWidth / 2 + (x - par.x) * t.zoom;
      const sy = window.innerHeight / 2 - (y - par.y) * t.zoom + t.camOffsetCssY;
      screen[i] = {
        x: sx,
        y: sy,
        r: Math.max(10, STAGE_CONFIG.ballRadius * PPM * scale * t.zoom * 1.15),
        on: true,
      };
    }

    // ---------------- core
    const core = coreMesh.current;
    const coreMatRef = coreMat.current;
    if (core && coreMatRef) {
      const cp = ease(clamp(converge * 1.15, 0, 1));
      core.visible = cp > 0.01 && !!coreStage;
      if (core.visible && coreStage) {
        core.position.set(coreStage.x, coreStage.y, 0.15);
        core.rotation.z = converge * 4.2;
        core.scale.setScalar(lerp(0.15, 1, cp) * STAGE_CONFIG.finale.coreRadius * PPM);
        coreMatRef.opacity = cp;
      }
    }
  });

  const xs = mobile ? STAGE_CONFIG.mobileScaleX : 1;
  const s1x = STAGE_CONFIG.slope1.x * xs;
  const s1Len = STAGE_CONFIG.slope1.halfLength * xs;
  const s2cfg = STAGE_CONFIG.slope2;
  const s2x = s2cfg.x * xs;
  const s2Len = s2cfg.halfLength * xs;
  const fcfg = STAGE_CONFIG.funnel;
  const fx = fcfg.x * xs;
  const fLen = fcfg.halfLength * xs;

  const slabMaterial = (
    <meshStandardMaterial color="#151221" roughness={0.55} metalness={0.25} transparent opacity={1} />
  );

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 6, 8]} intensity={1.05} color="#EDE9FE" />
      <pointLight position={[-4, 2.5, 6]} intensity={0.7} color="#8B5CF6" />

      {/* Ramp one */}
      <group
        ref={(el) => {
          rampGroups.current.slope1 = el;
        }}
        position={[s1x * PPM, STAGE_CONFIG.slope1.y * PPM, -0.1]}
        rotation={[0, 0, STAGE_CONFIG.slope1.angle]}
      >
        <mesh>
          <planeGeometry args={[s1Len * 2 * PPM, STAGE_CONFIG.slope1.halfThickness * 2 * PPM]} />
          {slabMaterial}
        </mesh>
        <mesh position={[0, STAGE_CONFIG.slope1.halfThickness * PPM, 0.01]}>
          <planeGeometry args={[s1Len * 2 * PPM, 2.5]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.5} />
        </mesh>
      </group>

      {/* Ramp two — rotates about its pivot */}
      <group
        ref={(el) => {
          rampGroups.current.slope2 = el;
        }}
        visible={false}
      >
        <mesh>
          <planeGeometry args={[s2Len * 2 * PPM, s2cfg.halfThickness * 2 * PPM]} />
          {slabMaterial}
        </mesh>
        <mesh position={[0, s2cfg.halfThickness * PPM, 0.01]}>
          <planeGeometry args={[s2Len * 2 * PPM, 2.5]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.5} />
        </mesh>
        {/* Cup lip at the raised end */}
        <mesh position={[s2Len * PPM, 1.5 * PPM - s2cfg.halfThickness * PPM, 0]}>
          <planeGeometry args={[0.12 * 2 * PPM, 1.5 * 2 * PPM]} />
          {slabMaterial}
        </mesh>
        <mesh position={[s2Len * PPM - 0.12 * PPM, 1.5 * PPM - s2cfg.halfThickness * PPM, 0.01]}>
          <planeGeometry args={[2.5, 1.5 * 2 * PPM]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Gate */}
      <group
        ref={(el) => {
          rampGroups.current.gate = el;
        }}
        visible={false}
      >
        <mesh>
          <planeGeometry args={[STAGE_CONFIG.gate.halfWidth * 2 * PPM, STAGE_CONFIG.gate.halfHeight * 2 * PPM]} />
          {slabMaterial}
        </mesh>
        <mesh position={[0, -STAGE_CONFIG.gate.halfHeight * PPM, 0.01]}>
          <planeGeometry args={[STAGE_CONFIG.gate.halfWidth * 2 * PPM, 2.5]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Funnel + pocket */}
      <group
        ref={(el) => {
          rampGroups.current.funnel = el;
        }}
        position={[fx * PPM, fcfg.y * PPM, -0.1]}
        rotation={[0, 0, fcfg.angle]}
      >
        <mesh>
          <planeGeometry args={[fLen * 2 * PPM, fcfg.halfThickness * 2 * PPM]} />
          {slabMaterial}
        </mesh>
        <mesh position={[0, fcfg.halfThickness * PPM, 0.01]}>
          <planeGeometry args={[fLen * 2 * PPM, 2.5]} />
          <meshBasicMaterial color="#A78BFA" transparent opacity={0.4} />
        </mesh>
      </group>

      {/* Floor hairline */}
      <group
        ref={(el) => {
          rampGroups.current.floor = el;
        }}
      >
        <mesh position={[0, STAGE_CONFIG.floor.y * PPM, -0.05]}>
          <planeGeometry args={[STAGE_CONFIG.floor.halfWidth * 2 * PPM, 2]} />
          <meshBasicMaterial color="#57517A" transparent opacity={0.35} />
        </mesh>
      </group>

      {/* Hero pieces */}
      {Array.from({ length: pieceCount }, (_, p) => (
        <mesh
          key={`piece-${p}`}
          ref={(el) => {
            pieceMeshes.current[p] = el;
          }}
          visible={false}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            ref={(el) => {
              pieceMats.current[p] = el;
            }}
            map={pieceMaps[p]}
            transparent
            depthWrite={false}
            toneMapped={false}
            opacity={1}
          />
        </mesh>
      ))}

      {/* Skill balls */}
      {Array.from({ length: ballCount }, (_, i) => (
        <mesh
          key={`ball-${i}`}
          ref={(el) => {
            if (!el) return;
            balls.current[i] = {
              mesh: el,
              material: el.material as THREE.MeshStandardMaterial,
            };
          }}
          visible={false}
        >
          <sphereGeometry args={[1, mobile ? 16 : 24, mobile ? 12 : 18]} />
          <primitive object={ballMaterials[i]} attach="material" />
        </mesh>
      ))}

      {/* The core — where everything returns */}
      <mesh
        ref={coreMesh}
        visible={false}
      >
        <sphereGeometry args={[1, mobile ? 20 : 32, mobile ? 14 : 24]} />
        <meshStandardMaterial
          ref={coreMat}
          color="#8B5CF6"
          metalness={0.65}
          roughness={0.22}
          emissive="#6D28D9"
          emissiveIntensity={0.4}
          transparent
          opacity={0}
        />
      </mesh>
    </>
  );
}

export default function StageCanvas(props: StageCanvasProps) {
  return (
    <Canvas
      orthographic
      flat
      camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 100 }}
      dpr={props.mobile ? [1, 1.25] : [1, 1.75]}
      gl={{ alpha: true, antialias: !props.mobile, powerPreference: "high-performance" }}
      frameloop="demand"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 10 }}
    >
      <StageScene {...props} />
    </Canvas>
  );
}
