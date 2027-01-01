"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { ToothFinding } from "@/lib/types";

interface Odontogram3DProps {
  findings: ToothFinding[];
  selectedTooth?: number | null;
  onSelectTooth?: (toothFdi: number) => void;
}

type CameraPreset = "front" | "upper" | "lower" | "reset";

const PRESET_VIEWS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  front: { pos: [0, 0.35, 9.2], target: [0, 0, -1.0] },
  upper: { pos: [0, -6.4, 3.8], target: [0, 0.68, -1.15] },
  lower: { pos: [0, 6.4, 3.8], target: [0, -0.68, -1.15] },
  reset: { pos: [0.4, 0.9, 9.4], target: [0, 0, -1.0] },
};

const UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
const UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
const LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

type ToothKind = "incisor" | "canine" | "premolar" | "molar";

interface ToothPlacement {
  fdi: number;
  position: [number, number, number];
  rotationY: number;
  isUpper: boolean;
  posIndex: number; // 1 (central incisor) .. 8 (third molar)
  kind: ToothKind;
}

function getToothKind(posIndex: number): ToothKind {
  if (posIndex <= 2) return "incisor";
  if (posIndex === 3) return "canine";
  if (posIndex <= 5) return "premolar";
  return "molar";
}

function buildArchPoint(
  side: -1 | 1,
  posIndex: number,
  isUpper: boolean
): { x: number; z: number; rotY: number } {
  // t: 0 (central incisor) -> 1 (third molar)
  const t = (posIndex - 0.55) / 7.45;
  const maxWidth = isUpper ? 2.95 : 2.7;
  const maxDepth = isUpper ? 2.7 : 2.48;
  // Smooth horseshoe parabola wider anteriorly, curving back posteriorly
  const angle = t * (Math.PI * 0.52);
  const x = side * (0.24 + Math.sin(angle) * (maxWidth - 0.24));
  const z = Math.cos(angle) * 0.85 - Math.pow(t, 1.55) * maxDepth;

  // Tangent approximation so buccal face aims outward along the arch
  const dt = 0.01;
  const t2 = Math.min(1.02, t + dt);
  const angle2 = t2 * (Math.PI * 0.52);
  const x2 = side * (0.24 + Math.sin(angle2) * (maxWidth - 0.24));
  const z2 = Math.cos(angle2) * 0.85 - Math.pow(t2, 1.55) * maxDepth;
  const dx = x2 - x;
  const dz = z2 - z;
  const rotY = Math.atan2(side * -dz, side * dx);

  return { x, z, rotY };
}

function buildAllToothPlacements(): ToothPlacement[] {
  const result: ToothPlacement[] = [];
  const upperY = 0.72;
  const lowerY = -0.72;

  const pushQuadrant = (
    teeth: number[],
    side: -1 | 1,
    isUpper: boolean,
    y: number
  ) => {
    teeth.forEach((fdi) => {
      const posIndex = fdi % 10;
      const { x, z, rotY } = buildArchPoint(side, posIndex, isUpper);
      result.push({
        fdi,
        position: [x, y, z],
        rotationY: rotY,
        isUpper,
        posIndex,
        kind: getToothKind(posIndex),
      });
    });
  };

  pushQuadrant(UPPER_RIGHT, -1, true, upperY);
  pushQuadrant(UPPER_LEFT, 1, true, upperY);
  pushQuadrant(LOWER_RIGHT, -1, false, lowerY);
  pushQuadrant(LOWER_LEFT, 1, false, lowerY);

  return result;
}

function getClinicalColor(codes: string[]): {
  hex: string;
  primaryCode: string | null;
  pillClass: string;
} {
  if (codes.length === 0) {
    return {
      hex: "#F8FAFC",
      primaryCode: null,
      pillClass: "border-border-strong bg-surface/95 text-ink-primary",
    };
  }
  const upper = codes.map((c) => c.toUpperCase());
  if (upper.includes("CAR")) {
    return {
      hex: "#DC2626",
      primaryCode: "CAR",
      pillClass: "border-red-300 bg-red-50 text-red-800",
    };
  }
  if (upper.includes("RCT") || upper.includes("CRN") || upper.includes("CBU")) {
    const code = upper.includes("RCT")
      ? "RCT"
      : upper.includes("CRN")
        ? "CRN"
        : "CBU";
    return {
      hex: "#D97706",
      primaryCode: code,
      pillClass: "border-amber-300 bg-amber-50 text-amber-800",
    };
  }
  if (upper.includes("SCL")) {
    return {
      hex: "#0D9488",
      primaryCode: "SCL",
      pillClass: "border-teal-300 bg-teal-50 text-teal-800",
    };
  }
  return {
    hex: "#475569",
    primaryCode: upper[0],
    pillClass: "border-slate-300 bg-slate-100 text-slate-800",
  };
}

function GumArch({ isUpper }: { isUpper: boolean }) {
  const geometry = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const y = isUpper ? 1.18 : -1.18;
    // Right molar (pos 8) -> midline -> Left molar (pos 8)
    for (let i = 8; i >= 1; i -= 1) {
      const p = buildArchPoint(-1, i, isUpper);
      pts.push(new THREE.Vector3(p.x * 0.96, y, p.z - 0.08));
    }
    for (let i = 1; i <= 8; i += 1) {
      const p = buildArchPoint(1, i, isUpper);
      pts.push(new THREE.Vector3(p.x * 0.96, y, p.z - 0.08));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 64, 0.36, 16, false);
  }, [isUpper]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#F1D5D5" roughness={0.78} metalness={0.0} />
    </mesh>
  );
}

interface ToothMeshProps {
  placement: ToothPlacement;
  findings: ToothFinding[];
  isSelected: boolean;
  onSelect: (fdi: number) => void;
}

function ToothMesh({
  placement,
  findings,
  isSelected,
  onSelect,
}: ToothMeshProps) {
  const [hovered, setHovered] = useState(false);
  const codes = findings.map((f) => f.procedure_code);
  const hasFinding = codes.length > 0;
  const { hex, primaryCode, pillClass } = getClinicalColor(codes);

  // Flip occlusal/cusp direction downward for upper arch, upward for lower arch
  const dir = placement.isUpper ? -1 : 1;

  const materialProps = {
    color: hasFinding ? hex : hovered ? "#E6F2F4" : "#F8FAFC",
    roughness: 0.25,
    metalness: 0.05,
    emissive: isSelected ? "#0F4C5C" : hovered && !hasFinding ? "#0F4C5C" : "#000000",
    emissiveIntensity: isSelected ? 0.25 : hovered ? 0.08 : 0,
  };

  const labelOffsetY = placement.isUpper ? -0.44 : 0.44;
  const showPill = hasFinding || hovered || isSelected;

  return (
    <group
      position={placement.position}
      rotation={[0, placement.rotationY, 0]}
      scale={isSelected ? 1.08 : hovered ? 1.04 : 1}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(placement.fdi);
      }}
    >
      {/* Root collar anchoring into gum */}
      <mesh position={[0, -dir * 0.26, 0]}>
        <cylinderGeometry
          args={[
            placement.kind === "molar" ? 0.24 : placement.kind === "premolar" ? 0.18 : 0.13,
            placement.kind === "molar" ? 0.2 : placement.kind === "premolar" ? 0.15 : 0.11,
            0.34,
            12,
          ]}
        />
        <meshStandardMaterial color="#EBDAD1" roughness={0.6} metalness={0.0} />
      </mesh>

      {/* Distinct procedural crown per tooth type */}
      {placement.kind === "molar" ? (
        <group>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.56, 0.52, 0.52]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
          {/* 4 subtle molar cusps */}
          {[
            [-0.14, -0.13],
            [0.14, -0.13],
            [-0.14, 0.13],
            [0.14, 0.13],
          ].map(([cx, cz], idx) => (
            <mesh key={idx} position={[cx, dir * 0.25, cz]}>
              <sphereGeometry args={[0.14, 10, 10]} />
              <meshStandardMaterial {...materialProps} />
            </mesh>
          ))}
        </group>
      ) : placement.kind === "premolar" ? (
        <group>
          <mesh castShadow receiveShadow scale={[1.0, 1.0, 0.92]}>
            <cylinderGeometry args={[0.22, 0.2, 0.52, 16]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
          {/* 2 subtle premolar cusps */}
          <mesh position={[0, dir * 0.26, 0.08]}>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
          <mesh position={[0, dir * 0.24, -0.08]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
        </group>
      ) : placement.kind === "canine" ? (
        <group>
          <mesh castShadow receiveShadow scale={[1.0, 1.0, 0.92]}>
            <cylinderGeometry args={[0.18, 0.16, 0.54, 14]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
          {/* Subtle pointed canine tip */}
          <mesh
            position={[0, dir * 0.34, 0]}
            rotation={[placement.isUpper ? Math.PI : 0, 0, 0]}
          >
            <coneGeometry args={[0.17, 0.22, 14]} />
            <meshStandardMaterial {...materialProps} />
          </mesh>
        </group>
      ) : (
        /* Incisor: narrower chisel-shaped crown */
        <mesh
          castShadow
          receiveShadow
          scale={[placement.posIndex === 1 ? 1.05 : 0.88, 1, 0.58]}
        >
          <boxGeometry args={[0.38, 0.6, 0.42]} />
          <meshStandardMaterial {...materialProps} />
        </mesh>
      )}

      {/* Compact FDI number pill (always visible on findings, hover, or selection) */}
      {showPill ? (
        <Html
          position={[0, labelOffsetY, 0.2]}
          center
          distanceFactor={8.5}
          zIndexRange={[10, 0]}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(placement.fdi);
            }}
            className={`clinical-num pointer-events-auto inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none whitespace-nowrap shadow-sm transition-transform hover:scale-105 ${pillClass} ${
              isSelected ? "ring-2 ring-brand ring-offset-1" : ""
            }`}
          >
            <span>{placement.fdi}</span>
            {primaryCode ? (
              <span className="font-bold">
                {findings.length > 1 ? `${primaryCode}+` : primaryCode}
              </span>
            ) : null}
          </button>
        </Html>
      ) : null}
    </group>
  );
}

function CameraController({
  preset,
  presetVersion,
  controlsRef,
}: {
  preset: CameraPreset;
  presetVersion: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const animatingRef = useRef(true);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const view = PRESET_VIEWS[preset];
    desiredPos.set(...view.pos);
    desiredTarget.set(...view.target);
    animatingRef.current = true;
  }, [preset, presetVersion, desiredPos, desiredTarget]);

  useFrame((_, delta) => {
    if (!animatingRef.current) return;
    const step = Math.min(1, delta * 7);
    camera.position.lerp(desiredPos, step);
    if (controlsRef.current) {
      controlsRef.current.target.lerp(desiredTarget, step);
      controlsRef.current.update();
    }
    if (camera.position.distanceTo(desiredPos) < 0.04) {
      animatingRef.current = false;
    }
  });

  return null;
}

export default function Odontogram3D({
  findings,
  selectedTooth = null,
  onSelectTooth,
}: Odontogram3DProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [preset, setPreset] = useState<CameraPreset>("reset");
  const [presetVersion, setPresetVersion] = useState(0);
  const [contextLost, setContextLost] = useState(false);

  const placements = useMemo(() => buildAllToothPlacements(), []);

  const findingsByTooth = useMemo(() => {
    return findings.reduce<Record<number, ToothFinding[]>>((acc, item) => {
      if (!acc[item.tooth_fdi]) acc[item.tooth_fdi] = [];
      acc[item.tooth_fdi].push(item);
      return acc;
    }, {});
  }, [findings]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "auto";
    };
  }, []);

  const triggerPreset = (next: CameraPreset) => {
    setPreset(next);
    setPresetVersion((v) => v + 1);
  };

  if (contextLost) {
    return (
      <div className="flex h-[380px] items-center justify-center rounded-lg border border-border bg-muted-surface px-6 text-center text-sm text-ink-secondary">
        WebGL context was lost on this device. Switch back to{" "}
        <span className="mx-1 font-semibold text-ink-primary">2D Chart</span> to
        continue charting.
      </div>
    );
  }

  return (
    <div className="relative h-[400px] w-full overflow-hidden rounded-lg border border-border bg-[#F1F5F9]">
      {/* Camera preset buttons */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1 rounded-md border border-border bg-surface/95 p-1">
        {(
          [
            { key: "front", label: "Front" },
            { key: "upper", label: "Upper" },
            { key: "lower", label: "Lower" },
            { key: "reset", label: "Reset" },
          ] as const
        ).map((btn) => (
          <button
            key={btn.key}
            type="button"
            onClick={() => triggerPreset(btn.key)}
            className={`h-8 rounded px-2.5 text-xs font-medium transition-colors ${
              preset === btn.key
                ? "bg-brand text-white"
                : "text-ink-secondary hover:bg-muted-surface hover:text-ink-primary"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* Subtle bottom hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-md border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-ink-muted">
        Drag to rotate &middot; Scroll to zoom &middot; Click tooth to inspect
      </div>

      {/* Affected tooth count pill */}
      <div className="pointer-events-none absolute right-3 top-3 z-20 rounded-md border border-border bg-surface/95 px-2.5 py-1 text-[11px] font-medium text-ink-secondary">
        <span className="clinical-num font-semibold text-ink-primary">
          {Object.keys(findingsByTooth).length}
        </span>{" "}
        / 32 flagged
      </div>

      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: PRESET_VIEWS.reset.pos, fov: 36 }}
        onCreated={({ gl }) => {
          gl.setClearColor("#F1F5F9", 1);
          gl.domElement.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            setContextLost(true);
          });
        }}
      >
        <color attach="background" args={["#F1F5F9"]} />

        {/* Clean studio lighting */}
        <ambientLight intensity={0.85} />
        <directionalLight position={[6, 8, 10]} intensity={1.1} castShadow />
        <directionalLight position={[-6, 3, -5]} intensity={0.45} />
        <directionalLight position={[0, -5, 4]} intensity={0.3} />

        {/* Soft pink anatomical gum arches */}
        <GumArch isUpper={true} />
        <GumArch isUpper={false} />

        {/* All 32 procedural FDI teeth */}
        {placements.map((placement) => (
          <ToothMesh
            key={placement.fdi}
            placement={placement}
            findings={findingsByTooth[placement.fdi] ?? []}
            isSelected={selectedTooth === placement.fdi}
            onSelect={(fdi) => onSelectTooth?.(fdi)}
          />
        ))}

        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          minDistance={6}
          maxDistance={18}
          target={[0, 0, -1.0]}
        />
        <CameraController
          preset={preset}
          presetVersion={presetVersion}
          controlsRef={controlsRef}
        />
      </Canvas>
    </div>
  );
}
