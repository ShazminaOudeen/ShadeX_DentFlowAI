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
  front: { pos: [0, 0.2, 8.2], target: [0, 0, -1.05] },
  upper: { pos: [0, -5.8, 3.6], target: [0, 0.58, -1.1] },
  lower: { pos: [0, 5.8, 3.6], target: [0, -0.58, -1.1] },
  reset: { pos: [0.35, 0.85, 8.4], target: [0, 0, -1.05] },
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
  scale: [number, number, number];
}

// Realistic relative mesiodistal tooth widths (index 1..8)
const UPPER_WIDTHS = [0, 0.48, 0.39, 0.43, 0.41, 0.41, 0.58, 0.54, 0.48];
const LOWER_WIDTHS = [0, 0.34, 0.35, 0.4, 0.4, 0.41, 0.56, 0.52, 0.47];
const INTER_TOOTH_GAP = 0.05;
const MIDLINE_HALF_GAP = 0.025;

function getToothKind(posIndex: number): ToothKind {
  if (posIndex <= 2) return "incisor";
  if (posIndex === 3) return "canine";
  if (posIndex <= 5) return "premolar";
  return "molar";
}

function createHalfArchCurve(side: -1 | 1, isUpper: boolean): THREE.CatmullRomCurve3 {
  const w = isUpper ? 2.42 : 2.24;
  const d = isUpper ? 2.85 : 2.65;
  const pts: THREE.Vector3[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    // Continuous parabolic horseshoe: gentle anterior curve transitioning to nearly parallel posterior arms
    const x = side * w * Math.pow(Math.sin(t * Math.PI * 0.5), 0.78);
    const z = 1.05 - Math.pow(t, 1.38) * d;
    pts.push(new THREE.Vector3(x, 0, z));
  }
  return new THREE.CatmullRomCurve3(pts);
}

function buildAllToothPlacements(): ToothPlacement[] {
  const result: ToothPlacement[] = [];
  const upperY = 0.56;
  const lowerY = -0.56;

  const pushSide = (
    teethByMidlineFirst: number[],
    side: -1 | 1,
    isUpper: boolean,
    y: number
  ) => {
    const curve = createHalfArchCurve(side, isUpper);
    const totalLength = curve.getLength();
    const widths = isUpper ? UPPER_WIDTHS : LOWER_WIDTHS;

    // Walk exact arc length so front incisors and back molars sit evenly close together
    let cursor = MIDLINE_HALF_GAP;
    for (const fdi of teethByMidlineFirst) {
      const posIndex = fdi % 10;
      const w = widths[posIndex];
      const centerDist = cursor + w * 0.5;
      const u = Math.min(0.995, centerDist / totalLength);
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();

      // Outward labial/buccal normal in XZ plane so local +Z points away from tongue
      const nx = side === 1 ? -tan.z : tan.z;
      const nz = side === 1 ? tan.x : -tan.x;
      const rotationY = Math.atan2(nx, nz);

      // Slight anatomical scaling variations per specific tooth
      let scale: [number, number, number] = [1, 1, 1];
      if (posIndex === 1) {
        scale = isUpper ? [1.0, 1.04, 1.0] : [0.76, 0.92, 0.88];
      } else if (posIndex === 2) {
        scale = isUpper ? [0.84, 0.95, 0.92] : [0.78, 0.94, 0.88];
      } else if (posIndex === 3) {
        scale = isUpper ? [0.96, 1.05, 0.96] : [0.9, 1.0, 0.92];
      } else if (posIndex === 4) {
        scale = isUpper ? [0.94, 0.96, 0.94] : [0.9, 0.94, 0.9];
      } else if (posIndex === 5) {
        scale = isUpper ? [0.94, 0.94, 0.94] : [0.92, 0.92, 0.92];
      } else if (posIndex === 6) {
        scale = isUpper ? [1.04, 0.96, 1.04] : [1.02, 0.94, 1.0];
      } else if (posIndex === 7) {
        scale = isUpper ? [0.96, 0.92, 0.96] : [0.95, 0.9, 0.94];
      } else if (posIndex === 8) {
        scale = [0.86, 0.84, 0.86];
      }

      result.push({
        fdi,
        position: [pt.x, y, pt.z],
        rotationY,
        isUpper,
        posIndex,
        kind: getToothKind(posIndex),
        scale,
      });

      cursor += w + INTER_TOOTH_GAP;
    }
  };

  // Order from midline (pos 1) -> posterior molar (pos 8) for exact arc-length placement
  pushSide([...UPPER_RIGHT].reverse(), -1, true, upperY);
  pushSide(UPPER_LEFT, 1, true, upperY);
  pushSide([...LOWER_RIGHT].reverse(), -1, false, lowerY);
  pushSide(LOWER_LEFT, 1, false, lowerY);

  return result;
}

interface SharedToothGeometries {
  incisor: THREE.BufferGeometry;
  canine: THREE.BufferGeometry;
  premolar: THREE.BufferGeometry;
  molar: THREE.BufferGeometry;
  cusp: THREE.BufferGeometry;
  root: THREE.BufferGeometry;
}

function buildSharedGeometries(): SharedToothGeometries {
  // 1. Incisor: smooth beveled chisel crown, slightly tapered at cervical neck
  const incShape = new THREE.Shape();
  incShape.moveTo(-0.14, -0.22);
  incShape.quadraticCurveTo(-0.18, 0.02, -0.17, 0.21);
  incShape.quadraticCurveTo(0, 0.25, 0.17, 0.21);
  incShape.quadraticCurveTo(0.18, 0.02, 0.14, -0.22);
  incShape.quadraticCurveTo(0, -0.25, -0.14, -0.22);
  const incisor = new THREE.ExtrudeGeometry(incShape, {
    depth: 0.11,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 12,
  });
  incisor.center();

  // 2. Canine: smooth rounded teardrop/shield crown (no sharp spike!)
  const canShape = new THREE.Shape();
  canShape.moveTo(-0.14, -0.22);
  canShape.quadraticCurveTo(-0.19, 0.04, -0.14, 0.19);
  canShape.quadraticCurveTo(0, 0.34, 0.14, 0.19);
  canShape.quadraticCurveTo(0.19, 0.04, 0.14, -0.22);
  canShape.quadraticCurveTo(0, -0.25, -0.14, -0.22);
  const canine = new THREE.ExtrudeGeometry(canShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 14,
  });
  canine.center();

  // 3. Premolar: smooth rounded oval bicuspid base (oriented flat on occlusal plane, rotated X)
  const preShape = new THREE.Shape();
  preShape.absellipse(0, 0, 0.16, 0.19, 0, Math.PI * 2, false, 0);
  const premolar = new THREE.ExtrudeGeometry(preShape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 16,
  });
  premolar.rotateX(Math.PI / 2);
  premolar.center();

  // 4. Molar: wider rounded-square crown with soft bevels
  const molShape = new THREE.Shape();
  const rw = 0.21;
  const rd = 0.2;
  const r = 0.09;
  molShape.moveTo(-rw + r, -rd);
  molShape.lineTo(rw - r, -rd);
  molShape.quadraticCurveTo(rw, -rd, rw, -rd + r);
  molShape.lineTo(rw, rd - r);
  molShape.quadraticCurveTo(rw, rd, rw - r, rd);
  molShape.lineTo(-rw + r, rd);
  molShape.quadraticCurveTo(-rw, rd, -rw, rd - r);
  molShape.lineTo(-rw, -rd + r);
  molShape.quadraticCurveTo(-rw, -rd, -rw + r, -rd);
  const molar = new THREE.ExtrudeGeometry(molShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.065,
    bevelSegments: 4,
    curveSegments: 12,
  });
  molar.rotateX(Math.PI / 2);
  molar.center();

  // Shared soft low-poly cusp dome and tapered root collar
  const cusp = new THREE.SphereGeometry(0.115, 12, 10);
  const root = new THREE.CylinderGeometry(0.12, 0.095, 0.42, 12);

  return { incisor, canine, premolar, molar, cusp, root };
}

function getClinicalColor(codes: string[]): {
  hex: string;
  primaryCode: string | null;
  pillClass: string;
} {
  if (codes.length === 0) {
    return {
      hex: "#F5F3EE",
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
    const rightCurve = createHalfArchCurve(-1, isUpper);
    const leftCurve = createHalfArchCurve(1, isUpper);
    const y = isUpper ? 0.92 : -0.92;
    const pts: THREE.Vector3[] = [];

    // Continuous smooth arch from right posterior molar -> midline -> left posterior molar
    for (let i = 14; i >= 1; i -= 1) {
      const p = rightCurve.getPointAt(i / 14);
      pts.push(new THREE.Vector3(p.x * 0.985, y, p.z - 0.04));
    }
    pts.push(new THREE.Vector3(0, y, 1.01));
    for (let i = 1; i <= 14; i += 1) {
      const p = leftCurve.getPointAt(i / 14);
      pts.push(new THREE.Vector3(p.x * 0.985, y, p.z - 0.04));
    }

    const fullCurve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(fullCurve, 72, 0.34, 16, false);
  }, [isUpper]);

  useEffect(() => {
    return () => geometry.dispose();
  }, [geometry]);

  return (
    <mesh geometry={geometry} scale={[1, 1.15, 1]}>
      <meshStandardMaterial color="#E6B8B8" roughness={0.65} metalness={0.0} />
    </mesh>
  );
}

interface ToothMeshProps {
  placement: ToothPlacement;
  geometries: SharedToothGeometries;
  findings: ToothFinding[];
  isSelected: boolean;
  onSelect: (fdi: number) => void;
}

function ToothMesh({
  placement,
  geometries,
  findings,
  isSelected,
  onSelect,
}: ToothMeshProps) {
  const [hovered, setHovered] = useState(false);
  const codes = findings.map((f) => f.procedure_code);
  const hasFinding = codes.length > 0;
  const { hex, primaryCode, pillClass } = getClinicalColor(codes);

  // Occlusal direction: downward (-1) for upper teeth, upward (+1) for lower teeth
  const dir = placement.isUpper ? -1 : 1;

  const enamelColor = hasFinding
    ? hex
    : hovered
      ? "#DCEEF1"
      : "#F5F3EE";

  const materialProps = {
    color: enamelColor,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    emissive: isSelected
      ? "#0F4C5C"
      : hovered && !hasFinding
        ? "#0F4C5C"
        : "#000000",
    emissiveIntensity: isSelected ? 0.2 : hovered ? 0.06 : 0,
  };

  const labelOffsetY = placement.isUpper ? -0.46 : 0.46;
  const showPill = hasFinding || hovered || isSelected;
  const crownFlipX = placement.isUpper && (placement.kind === "incisor" || placement.kind === "canine") ? Math.PI : 0;

  return (
    <group
      position={placement.position}
      rotation={[0, placement.rotationY, 0]}
      scale={[
        placement.scale[0] * (isSelected ? 1.07 : hovered ? 1.03 : 1),
        placement.scale[1] * (isSelected ? 1.07 : hovered ? 1.03 : 1),
        placement.scale[2] * (isSelected ? 1.07 : hovered ? 1.03 : 1),
      ]}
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
      {/* Root tucked gently inside the coral-pink gum arch */}
      <mesh
        geometry={geometries.root}
        position={[0, -dir * 0.3, -0.02]}
        scale={
          placement.kind === "molar"
            ? [1.45, 1, 1.35]
            : placement.kind === "premolar"
              ? [1.15, 1, 1.1]
              : [0.95, 1, 0.85]
        }
      >
        <meshStandardMaterial color="#EBDAD0" roughness={0.58} metalness={0.0} />
      </mesh>

      {/* Smooth memoized anatomical crown */}
      {placement.kind === "molar" ? (
        <group>
          <mesh geometry={geometries.molar}>
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
          {/* 4 soft rounded occlusal dome cusps */}
          {[
            [-0.115, -0.105],
            [0.115, -0.105],
            [-0.115, 0.105],
            [0.115, 0.105],
          ].map(([cx, cz], idx) => (
            <mesh
              key={idx}
              geometry={geometries.cusp}
              position={[cx, dir * 0.19, cz]}
              scale={[1.08, 0.62, 1.04]}
            >
              <meshPhysicalMaterial {...materialProps} />
            </mesh>
          ))}
        </group>
      ) : placement.kind === "premolar" ? (
        <group>
          <mesh geometry={geometries.premolar}>
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
          {/* 2 soft rounded bicuspid cusps (buccal + lingual) */}
          <mesh
            geometry={geometries.cusp}
            position={[0, dir * 0.21, 0.085]}
            scale={[1.05, 0.68, 0.86]}
          >
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
          <mesh
            geometry={geometries.cusp}
            position={[0, dir * 0.19, -0.085]}
            scale={[0.98, 0.6, 0.82]}
          >
            <meshPhysicalMaterial {...materialProps} />
          </mesh>
        </group>
      ) : placement.kind === "canine" ? (
        <mesh geometry={geometries.canine} rotation={[crownFlipX, 0, 0]}>
          <meshPhysicalMaterial {...materialProps} />
        </mesh>
      ) : (
        <mesh geometry={geometries.incisor} rotation={[crownFlipX, 0, 0]}>
          <meshPhysicalMaterial {...materialProps} />
        </mesh>
      )}

      {/* Compact FDI pill (always visible on findings, hover, or selection) */}
      {showPill ? (
        <Html
          position={[0, labelOffsetY, 0.2]}
          center
          distanceFactor={8.0}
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
  const geometries = useMemo(() => buildSharedGeometries(), []);

  // Dispose shared geometries cleanly on unmount
  useEffect(() => {
    return () => {
      geometries.incisor.dispose();
      geometries.canine.dispose();
      geometries.premolar.dispose();
      geometries.molar.dispose();
      geometries.cusp.dispose();
      geometries.root.dispose();
      document.body.style.cursor = "auto";
    };
  }, [geometries]);

  const findingsByTooth = useMemo(() => {
    return findings.reduce<Record<number, ToothFinding[]>>((acc, item) => {
      if (!acc[item.tooth_fdi]) acc[item.tooth_fdi] = [];
      acc[item.tooth_fdi].push(item);
      return acc;
    }, {});
  }, [findings]);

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
        dpr={[1, 1.5]}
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

        {/* Lightweight 3-light studio rig (no expensive shadow maps) */}
        <ambientLight intensity={0.55} />
        <directionalLight position={[6, 8, 8]} intensity={1.1} />
        <directionalLight
          position={[-6, 4, -6]}
          intensity={0.6}
          color="#E0F2FE"
        />

        {/* Smooth coral-pink anatomical gum arches */}
        <GumArch isUpper={true} />
        <GumArch isUpper={false} />

        {/* All 32 smooth anatomical FDI teeth */}
        {placements.map((placement) => (
          <ToothMesh
            key={placement.fdi}
            placement={placement}
            geometries={geometries}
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
          target={[0, 0, -1.05]}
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
