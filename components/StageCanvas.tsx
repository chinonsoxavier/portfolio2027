"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { STAGE_CONFIG } from "@/content/design";
import { computeStageTransform } from "@/lib/stage-transform";
import type { StageRecording } from "@/lib/stage-types";

interface StageCanvasProps {
  recording: StageRecording;
  pieceTextures: HTMLCanvasElement[];
  textureScale: number;
  ballLabelTextures: THREE.CanvasTexture[];
  ballColors: string[];
  frameRef: React.MutableRefObject<number>;
  invalidateRef: React.MutableRefObject<(() => void) | null>;
  mobile: boolean;
}

const PPM = STAGE_CONFIG.pixelsPerMeter;
const CFG = {
  ballRadius: STAGE_CONFIG.ballRadius,
  slope1: STAGE_CONFIG.slope1,
  slope2: STAGE_CONFIG.slope2,
  gate: STAGE_CONFIG.gate,
};

function clampFrame(f: number, max: number) {
  return Math.max(0, Math.min(max, Math.round(f)));
}

function applyCamera(
  cam: THREE.OrthographicCamera,
  transform: ReturnType<typeof computeStageTransform>
) {
  cam.position.set(0, transform.camOffsetCssY / transform.zoom, 10);
  cam.zoom = transform.zoom;
  cam.updateProjectionMatrix();
}

function StageScene({
  recording,
  pieceTextures,
  textureScale,
  ballLabelTextures,
  ballColors,
  frameRef,
  invalidateRef,
  mobile,
}: StageCanvasProps) {
  const { camera, size, invalidate } = useThree();
  const pieceMeshes = useRef<Array<THREE.Mesh | null>>([]);
  const pieceMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const ballGroups = useRef<Array<THREE.Group | null>>([]);
  const ballLabelMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const fragmentMeshes = useRef<Array<THREE.Mesh | null>>([]);
  const fragmentMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const slope1Mesh = useRef<THREE.Mesh | null>(null);
  const slope1Mat = useRef<THREE.MeshBasicMaterial | null>(null);
  const slope2Mesh = useRef<THREE.Mesh | null>(null);
  const slope2Mat = useRef<THREE.MeshBasicMaterial | null>(null);
  const gateMesh = useRef<THREE.Mesh | null>(null);
  const gateMat = useRef<THREE.MeshBasicMaterial | null>(null);
  const guideMesh = useRef<THREE.Mesh | null>(null);
  const guideMat = useRef<THREE.MeshBasicMaterial | null>(null);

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
  const rampMap = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, "#2A2245");
      grad.addColorStop(1, "#141122");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 64);
      ctx.strokeStyle = "#8B5CF6";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 60);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);
  const fragMap = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const grad = ctx.createLinearGradient(0, 0, 64, 64);
      grad.addColorStop(0, "#A78BFA");
      grad.addColorStop(1, "#5B3FA8");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      ctx.strokeStyle = "#F5F3FF";
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, 60, 60);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    const transform = computeStageTransform(size.width, size.height, mobile);
    applyCamera(camera as THREE.OrthographicCamera, transform);
    invalidate();
  }, [camera, size.width, size.height, mobile, invalidate]);

  useEffect(() => {
    invalidateRef.current = invalidate;
    invalidate();
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidate, invalidateRef]);

  useEffect(() => {
    return () => {
      pieceMaps.forEach((t) => t.dispose());
      rampMap.dispose();
      fragMap.dispose();
    };
  }, [pieceMaps, rampMap, fragMap]);

  useFrame(() => {
    const frame = clampFrame(frameRef.current, recording.frameCount - 1);
    const { collapseStart, morphStart, shatterStart, pieceCount, ballCount, fragmentCount } =
      recording;

    for (let p = 0; p < pieceCount; p++) {
      const mesh = pieceMeshes.current[p];
      const mat = pieceMats.current[p];
      if (!mesh || !mat) continue;
      const op = frame < collapseStart ? 1 : recording.pieceOpacity[frame * pieceCount + p];
      const visible = frame >= collapseStart && op > 0.005;
      mesh.visible = visible;
      if (!visible) continue;
      const o = frame * pieceCount * 3 + p * 3;
      mesh.position.set(recording.pieceData[o], recording.pieceData[o + 1], 0.05);
      mesh.rotation.z = recording.pieceData[o + 2];
      const scale = frame >= morphStart ? 0.15 + 0.85 * op : 1;
      mesh.scale.set(
        (pieceTextures[p].width / textureScale) * scale,
        (pieceTextures[p].height / textureScale) * scale,
        1
      );
      mat.opacity = op;
    }

    const rampOpacity = Math.max(0, Math.min(1, (frame - morphStart + 10) / 45));
    const showRamp = frame >= morphStart && frame < shatterStart + 20;
    for (const mesh of [slope1Mesh.current, slope2Mesh.current, gateMesh.current, guideMesh.current]) {
      if (mesh) mesh.visible = showRamp;
    }
    for (const mat of [slope1Mat.current, slope2Mat.current, gateMat.current, guideMat.current]) {
      if (mat) mat.opacity = rampOpacity;
    }
    if (slope2Mesh.current) slope2Mesh.current.rotation.z = recording.slope2Angles[frame];
    if (gateMesh.current) {
      const go = frame * 3;
      gateMesh.current.position.set(
        recording.gateData[go] * PPM,
        recording.gateData[go + 1] * PPM,
        -0.04
      );
      gateMesh.current.rotation.z = recording.gateData[go + 2];
    }

    for (let i = 0; i < ballCount; i++) {
      const group = ballGroups.current[i];
      const labelMat = ballLabelMats.current[i];
      if (!group) continue;
      const op =
        frame < shatterStart
          ? recording.ballOpacity[frame * ballCount + i]
          : Math.max(0, 1 - (frame - shatterStart) / 6);
      const sc = frame < shatterStart ? recording.ballScale[frame * ballCount + i] : 1;
      const visible = op > 0.005 && sc > 0.005;
      group.visible = visible;
      if (!visible) continue;
      const o = frame * ballCount * 3 + i * 3;
      group.position.set(
        recording.ballData[o] * PPM,
        recording.ballData[o + 1] * PPM,
        0.2
      );
      group.rotation.z = recording.ballData[o + 2] * 0.35;
      group.scale.setScalar(CFG.ballRadius * PPM * sc);
      if (labelMat) labelMat.opacity = Math.min(1, op * 1.4);
    }

    const shatterActive = frame >= shatterStart;
    const shatterFade = Math.max(
      0,
      1 - Math.max(0, frame - (recording.frameCount - 45)) / 45
    );
    for (let j = 0; j < fragmentCount; j++) {
      const mesh = fragmentMeshes.current[j];
      const mat = fragmentMats.current[j];
      if (!mesh || !mat) continue;
      mesh.visible = shatterActive && shatterFade > 0.005;
      if (!mesh.visible) continue;
      const sf = Math.min(recording.frameCount - 1 - shatterStart, frame - shatterStart);
      const o = sf * fragmentCount * 3 + j * 3;
      mesh.position.set(
        recording.fragmentData[o] * PPM,
        recording.fragmentData[o + 1] * PPM,
        0.15
      );
      mesh.rotation.z = recording.fragmentData[o + 2];
      mat.opacity = shatterFade;
    }
  });

  const s1 = CFG.slope1;
  const s2 = CFG.slope2;
  const gate = CFG.gate;
  const guideX =
    (s1.x + (s1.halfLength + 0.68) * Math.cos(s1.angle) + 0.35 * Math.sin(s1.angle)) * PPM;
  const guideY =
    (s1.y + (s1.halfLength + 0.68) * Math.sin(s1.angle) - 0.35 * Math.cos(s1.angle)) * PPM;

  return (
    <>
      <ambientLight intensity={1.35} />
      <directionalLight position={[3, 6, 8]} intensity={1.2} color="#EDE9FE" />
      <pointLight position={[-4, 2, 5]} intensity={0.8} color="#8B5CF6" />

      <mesh
        ref={slope1Mesh}
        position={[s1.x * PPM, s1.y * PPM, -0.1]}
        rotation={[0, 0, s1.angle]}
        scale={[s1.halfLength * 2 * PPM, s1.halfThickness * 2 * PPM, 1]}
        visible={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={slope1Mat} map={rampMap} transparent opacity={0} />
      </mesh>
      <mesh
        ref={slope2Mesh}
        position={[s2.x * PPM, s2.y * PPM, -0.1]}
        rotation={[0, 0, s2.startAngle]}
        scale={[s2.halfLength * 2 * PPM, s2.halfThickness * 2 * PPM, 1]}
        visible={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={slope2Mat} map={rampMap} transparent opacity={0} />
      </mesh>
      <mesh ref={gateMesh} visible={false}>
        <planeGeometry args={[gate.halfWidth * 2 * PPM, gate.halfHeight * 2 * PPM]} />
        <meshBasicMaterial ref={gateMat} map={rampMap} transparent opacity={0} />
      </mesh>
      <mesh
        ref={guideMesh}
        position={[guideX, guideY, -0.1]}
        rotation={[0, 0, s1.angle]}
        scale={[0.16 * PPM, 2.7 * PPM, 1]}
        visible={false}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial ref={guideMat} map={rampMap} transparent opacity={0} />
      </mesh>

      {Array.from({ length: recording.pieceCount }, (_, p) => (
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

      {Array.from({ length: recording.ballCount }, (_, i) => (
        <group
          key={`ball-${i}`}
          ref={(el) => {
            ballGroups.current[i] = el;
          }}
          visible={false}
        >
          <mesh>
            <sphereGeometry args={[1, mobile ? 14 : 22, mobile ? 12 : 18]} />
            <meshStandardMaterial
              color={ballColors[i % ballColors.length]}
              roughness={0.22}
              metalness={0.16}
              emissive={ballColors[i % ballColors.length]}
              emissiveIntensity={0.12}
            />
          </mesh>
          <mesh position={[0, 0, 1.02]}>
            <planeGeometry args={[3.5, 0.9]} />
            <meshBasicMaterial
              ref={(el) => {
                ballLabelMats.current[i] = el;
              }}
              map={ballLabelTextures[i]}
              transparent
              depthWrite={false}
              depthTest={false}
            />
          </mesh>
        </group>
      ))}

      {Array.from({ length: recording.fragmentCount }, (_, j) => (
        <mesh
          key={`frag-${j}`}
          ref={(el) => {
            fragmentMeshes.current[j] = el;
          }}
          visible={false}
        >
          <planeGeometry args={[0.11 * PPM, 0.11 * PPM]} />
          <meshBasicMaterial
            ref={(el) => {
              fragmentMats.current[j] = el;
            }}
            map={fragMap}
            transparent
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

export default function StageCanvas(props: StageCanvasProps) {
  return (
    <Canvas
      orthographic
      flat
      camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 100 }}
      dpr={props.mobile ? [1, 1.25] : [1, 2]}
      gl={{ alpha: true, antialias: !props.mobile, powerPreference: "high-performance" }}
      frameloop="demand"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 10 }}
    >
      <StageScene {...props} />
    </Canvas>
  );
}
