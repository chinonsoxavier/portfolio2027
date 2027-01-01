"use client";

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { LAB_COLORS, LAB_CONFIG } from "./config";
import type { LabRecording } from "./types";

export interface HudSample {
  fps?: number;
  frame?: number;
  maxFrame?: number;
  released?: number;
  ballCount?: number;
  angleDeg?: string;
}

interface LabSceneProps {
  recording: LabRecording;
  progressRef: RefObject<number>;
  onHudUpdate: (sample: HudSample) => void;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function ResponsiveOrthoCamera() {
  const { get, size } = useThree();

  useEffect(() => {
    const cam = get().camera;
    if (!(cam instanceof THREE.OrthographicCamera)) return;
    const compact = size.width < 640;
    const topInset = compact ? 96 : 64;
    const bottomInset = compact ? 84 : 76;
    const padX = compact ? 1.03 : 1.08;
    const padY = compact ? 1.04 : 1.12;
    const zoomX = size.width / (LAB_CONFIG.stageWidth * padX);
    const zoomY =
      Math.max(120, size.height - topInset - bottomInset) /
      (LAB_CONFIG.stageHeight * padY);
    cam.zoom = Math.max(0.25, Math.min(zoomX, zoomY));
    cam.position.set(0, ((topInset - bottomInset) / 2) / cam.zoom, 500);
    cam.updateProjectionMatrix();
  }, [get, size.width, size.height]);

  return null;
}

function LabWorld({ recording, progressRef, onHudUpdate }: LabSceneProps) {
  const ppm = LAB_CONFIG.pixelsPerMeter;
  const ballRadiusPx = LAB_CONFIG.ballRadius * ppm;
  const s1 = LAB_CONFIG.slope1;
  const s2 = LAB_CONFIG.slope2;
  const gate = LAB_CONFIG.gate;

  const ballGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const gateRef = useRef<THREE.Mesh | null>(null);
  const slope2GroupRef = useRef<THREE.Group | null>(null);

  const fpsAccRef = useRef({ frames: 0, elapsed: 0 });
  const lastHudFrameRef = useRef(-1);

  const ballPalette = useMemo(
    () => [
      "#8B5CF6",
      "#9F7AEA",
      "#7C3AED",
      "#A78BFA",
      "#6D28D9",
      "#C4B5FD",
    ],
    []
  );

  const ballAssets = useMemo(() => {
    const segments = typeof window !== "undefined" && window.innerWidth < 640 ? 14 : 22;
    return {
      sphere: new THREE.SphereGeometry(ballRadiusPx, segments, segments),
      dot: new THREE.CircleGeometry(ballRadiusPx * 0.18, 10),
      line: new THREE.PlaneGeometry(ballRadiusPx * 0.14, ballRadiusPx * 1.1),
      materials: ballPalette.map(
        (color) =>
          new THREE.MeshStandardMaterial({
            color,
            metalness: 0.62,
            roughness: 0.22,
          })
      ),
      dotMaterial: new THREE.MeshBasicMaterial({ color: "#F5F3FF" }),
      lineMaterial: new THREE.MeshBasicMaterial({
        color: "#F5F3FF",
        transparent: true,
        opacity: 0.35,
      }),
    };
  }, [ballPalette, ballRadiusPx]);

  useEffect(() => {
    return () => {
      ballAssets.sphere.dispose();
      ballAssets.dot.dispose();
      ballAssets.line.dispose();
      ballAssets.dotMaterial.dispose();
      ballAssets.lineMaterial.dispose();
      ballAssets.materials.forEach((m) => m.dispose());
    };
  }, [ballAssets]);

  const frameEdges = useMemo(() => {
    const plane = new THREE.PlaneGeometry(
      LAB_CONFIG.stageWidth,
      LAB_CONFIG.stageHeight
    );
    const edges = new THREE.EdgesGeometry(plane);
    plane.dispose();
    return edges;
  }, []);

  useEffect(() => () => frameEdges.dispose(), [frameEdges]);

  // Subtle right guide wall matching the simulation collider
  const guideWorld = useMemo(() => {
    const cos = Math.cos(s1.angle);
    const sin = Math.sin(s1.angle);
    const localS = s1.halfLength + 0.68;
    const localN = -0.35;
    return {
      x: (s1.x + localS * cos - localN * sin) * ppm,
      y: (s1.y + localS * sin + localN * cos) * ppm,
    };
  }, [ppm, s1.angle, s1.halfLength, s1.x, s1.y]);

  useFrame((_, delta) => {
    // 1. Update FPS counter via direct DOM text mutation (no React state)
    const acc = fpsAccRef.current;
    acc.frames += 1;
    acc.elapsed += delta;
    if (acc.elapsed >= 0.25) {
      onHudUpdate({ fps: Math.round(acc.frames / acc.elapsed) });
      acc.frames = 0;
      acc.elapsed = 0;
    }

    // 2. Map scroll progress to fractional frame index
    const maxFrame = recording.frameCount - 1;
    if (maxFrame <= 0) return;

    const p = Math.max(0, Math.min(1, progressRef.current));
    const exactFrame = p * maxFrame;
    const f0 = Math.floor(exactFrame);
    const f1 = Math.min(maxFrame, f0 + 1);
    const alpha = exactFrame - f0;

    // 3. Interpolate & update all 12 ball meshes
    const count = recording.ballCount;
    const stride = count * 3;
    const bData = recording.ballData;
    const bVis = recording.ballVisible;

    for (let i = 0; i < count; i++) {
      const group = ballGroupRefs.current[i];
      if (!group) continue;

      const visible = bVis[f0 * count + i] === 1;
      group.visible = visible;
      if (!visible) continue;

      const o0 = f0 * stride + i * 3;
      const o1 = f1 * stride + i * 3;

      const x = bData[o0] + (bData[o1] - bData[o0]) * alpha;
      const y = bData[o0 + 1] + (bData[o1 + 1] - bData[o0 + 1]) * alpha;
      const rot = lerpAngle(bData[o0 + 2], bData[o1 + 2], alpha);

      group.position.set(x * ppm, y * ppm, 10 + i * 0.01);
      group.rotation.z = rot;
    }

    // 4. Interpolate & update moving gate
    if (gateRef.current) {
      const g0 = f0 * 3;
      const g1 = f1 * 3;
      const gx =
        recording.gateData[g0] +
        (recording.gateData[g1] - recording.gateData[g0]) * alpha;
      const gy =
        recording.gateData[g0 + 1] +
        (recording.gateData[g1 + 1] - recording.gateData[g0 + 1]) * alpha;
      const gr = lerpAngle(
        recording.gateData[g0 + 2],
        recording.gateData[g1 + 2],
        alpha
      );
      gateRef.current.position.set(gx * ppm, gy * ppm, 12);
      gateRef.current.rotation.z = gr;
    }

    // 5. Interpolate & update Slope 2 angle
    const angle = lerpAngle(
      recording.slope2Angles[f0],
      recording.slope2Angles[f1],
      alpha
    );
    if (slope2GroupRef.current) {
      slope2GroupRef.current.rotation.z = angle;
    }

    // 6. Update HUD readouts only when rounded frame changes (direct DOM write)
    const displayFrame = Math.round(exactFrame);
    if (displayFrame !== lastHudFrameRef.current) {
      lastHudFrameRef.current = displayFrame;
      onHudUpdate({
        frame: displayFrame,
        maxFrame,
        released: recording.releasedCount[displayFrame],
        ballCount: count,
        angleDeg: ((angle * 180) / Math.PI).toFixed(1),
      });
    }
  });

  return (
    <>
      <ResponsiveOrthoCamera />

      {/* Soft lighting for glossy violet/metal look */}
      <ambientLight intensity={0.85} color="#DDD6FE" />
      <directionalLight position={[280, 420, 400]} intensity={1.9} color="#F5F3FF" />
      <directionalLight position={[-320, -180, 260]} intensity={0.95} color="#8B5CF6" />

      {/* Subtle stage frame border for spatial reference */}
      <lineSegments position={[0, 0, -20]} geometry={frameEdges}>
        <lineBasicMaterial color={LAB_COLORS.border} transparent opacity={0.45} />
      </lineSegments>

      {/* Slope 1 (fixed) */}
      <group
        position={[s1.x * ppm, s1.y * ppm, 0]}
        rotation={[0, 0, s1.angle]}
      >
        <mesh>
          <boxGeometry
            args={[
              s1.halfLength * 2 * ppm,
              s1.halfThickness * 2 * ppm,
              28,
            ]}
          />
          <meshStandardMaterial
            color={LAB_COLORS.ramp}
            metalness={0.4}
            roughness={0.45}
          />
        </mesh>
        {/* Top edge highlight */}
        <mesh position={[0, s1.halfThickness * ppm, 1]}>
          <boxGeometry args={[s1.halfLength * 2 * ppm, 3, 29]} />
          <meshStandardMaterial
            color={LAB_COLORS.primary}
            emissive={LAB_COLORS.primary}
            emissiveIntensity={0.4}
          />
        </mesh>
        {/* Left backstop */}
        <mesh
          position={[
            (-s1.halfLength + 0.08) * ppm,
            (s1.halfThickness + 0.55) * ppm,
            0,
          ]}
        >
          <boxGeometry args={[20, 110, 28]} />
          <meshStandardMaterial
            color={LAB_COLORS.ramp}
            metalness={0.45}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* Drop guide wall (far right) */}
      <mesh position={[guideWorld.x, guideWorld.y, 0]}>
        <boxGeometry args={[16, 270, 24]} />
        <meshStandardMaterial
          color={LAB_COLORS.ramp}
          metalness={0.35}
          roughness={0.5}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Moving Gate */}
      <mesh ref={gateRef}>
        <boxGeometry
          args={[
            gate.halfWidth * 2 * ppm,
            gate.halfHeight * 2 * ppm,
            30,
          ]}
        />
        <meshStandardMaterial
          color={LAB_COLORS.gate}
          emissive={LAB_COLORS.primary}
          emissiveIntensity={0.35}
          metalness={0.55}
          roughness={0.25}
        />
      </mesh>

      {/* Slope 2 (rotates / steepens) */}
      <group
        ref={slope2GroupRef}
        position={[s2.x * ppm, s2.y * ppm, 0]}
        rotation={[0, 0, s2.startAngle]}
      >
        <mesh>
          <boxGeometry
            args={[
              s2.halfLength * 2 * ppm,
              s2.halfThickness * 2 * ppm,
              28,
            ]}
          />
          <meshStandardMaterial
            color={LAB_COLORS.ramp}
            metalness={0.4}
            roughness={0.45}
          />
        </mesh>
        {/* Top edge highlight */}
        <mesh position={[0, s2.halfThickness * ppm, 1]}>
          <boxGeometry args={[s2.halfLength * 2 * ppm, 3, 29]} />
          <meshStandardMaterial
            color={LAB_COLORS.secondary}
            emissive={LAB_COLORS.primary}
            emissiveIntensity={0.45}
          />
        </mesh>
        {/* Left stopper wall */}
        <mesh
          position={[
            (-s2.halfLength + 0.1) * ppm,
            (s2.halfThickness + 0.65) * ppm,
            0,
          ]}
        >
          <boxGeometry args={[24, 130, 28]} />
          <meshStandardMaterial
            color={LAB_COLORS.ramp}
            metalness={0.45}
            roughness={0.4}
          />
        </mesh>
        {/* Right safety wall */}
        <mesh
          position={[
            (s2.halfLength - 0.1) * ppm,
            (s2.halfThickness + 0.55) * ppm,
            0,
          ]}
        >
          <boxGeometry args={[24, 110, 28]} />
          <meshStandardMaterial
            color={LAB_COLORS.ramp}
            metalness={0.45}
            roughness={0.4}
          />
        </mesh>
      </group>

      {/* 12 Glossy Balls with subtle rotation indicator dot/bar */}
      {Array.from({ length: recording.ballCount }).map((_, idx) => {
        return (
          <group
            key={idx}
            ref={(el) => {
              ballGroupRefs.current[idx] = el;
            }}
            visible={false}
          >
            <mesh
              geometry={ballAssets.sphere}
              material={ballAssets.materials[idx % ballAssets.materials.length]}
            />
            <mesh
              position={[0, ballRadiusPx * 0.55, ballRadiusPx * 0.85]}
              geometry={ballAssets.dot}
              material={ballAssets.dotMaterial}
            />
            <mesh
              position={[0, 0, ballRadiusPx * 0.9]}
              geometry={ballAssets.line}
              material={ballAssets.lineMaterial}
            />
          </group>
        );
      })}
    </>
  );
}

export function LabScene({ recording, progressRef, onHudUpdate }: LabSceneProps) {
  const [maxDpr] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 1.25 : 2
  );

  return (
    <Canvas
      orthographic
      dpr={[1, maxDpr]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      }}
      camera={{ position: [0, 0, 500], near: 0.1, far: 1000, zoom: 1 }}
      onCreated={({ gl }) => {
        gl.setClearColor(new THREE.Color(LAB_COLORS.background));
      }}
      className="h-full w-full"
    >
      <LabWorld
        recording={recording}
        progressRef={progressRef}
        onHudUpdate={onHudUpdate}
      />
    </Canvas>
  );
}
