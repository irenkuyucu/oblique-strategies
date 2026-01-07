import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";

export default function Card({
  mode = "idle",
  text = "Some text displayed on the card",
}) {
  const groupRef = useRef(null);
  const tiltRef = useRef(null);
  
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });

  // how “strong” the rotation feels
  const ROT_SENS = 0.007;

  // clamp limits (radians)
  const MAX_PITCH = 0.55; // up/down tilt
  const MAX_YAW = 0.75;   // left/right yaw

  const { camera } = useThree();

  // Geometry proportions
  const W = 3.0; // width (x)
  const H = 1.85; // height (y)
  const TH = 0.03; // thickness (z)  <-- IMPORTANT: thickness is Z
  const PRESENT_Y = 4.35;

  const safeText = typeof text === "string" ? text : "";

  // Base materials
  const matFront = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
      }),
    []
  );

  const matBack = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#f9f9f4",
      }),
    []
  );

  // Canvas texture for the front
  const textTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      const fallback = new THREE.Texture();
      fallback.needsUpdate = true;
      return fallback;
    }

    // Background
    ctx.fillStyle = "#f9f9f4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Text
    ctx.fillStyle = "#262626";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "56px system-ui, -apple-system, Segoe UI, Roboto, Arial";

    // Word wrap
    const maxWidth = canvas.width * 0.78;
    const words = safeText.trim().length ? safeText.split(/\s+/) : [""];

    const lines = [];
    let line = "";
    for (let i = 0; i < words.length; i++) {
      const test = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(test).width <= maxWidth) {
        line = test;
      } else {
        if (line) lines.push(line);
        line = words[i];
      }
    }
    if (line) lines.push(line);

    const lineHeight = 72;
    const totalHeight = lines.length * lineHeight;
    let y = canvas.height / 2 - totalHeight / 2 + lineHeight / 2;

    for (const l of lines.slice(0, 6)) {
      ctx.fillText(l, canvas.width / 2, y);
      y += lineHeight;
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter; // helps keep text visible/stable
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [safeText]);

  const matFrontWithText = useMemo(() => {
    const m = matFront.clone();
    m.map = textTex;
    m.needsUpdate = true;
    return m;
  }, [matFront, textTex]);

  useEffect(() => {
    return () => {
      matFront.dispose();
      matBack.dispose();
      textTex.dispose();
      matFrontWithText.dispose?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poses
  const pose = useMemo(() => {
    const idle = {
      position: new THREE.Vector3(0, 0.49, 0),
      // With geometry upright (XY face), rotate -90° around X to lie flat (face up)
      rotation: new THREE.Euler(+Math.PI / 2, 0, 0),
      scale: new THREE.Vector3(1, 1, 1),
    };

    const presented = {
      position: new THREE.Vector3(0, PRESENT_Y, 0.35),
      rotation: new THREE.Euler(0, 0, 0), // unused in presented (camera-facing)
      scale: new THREE.Vector3(1.05, 1.05, 1.05),
    };

    return mode === "presented" ? presented : idle;
  }, [mode]);

  useFrame((_, delta) => {
  const g = groupRef.current;
  if (!g) return;

  const ease = 1 - Math.pow(0.01, delta);

  // position + scale
  g.position.lerp(pose.position, ease);
  g.scale.lerp(pose.scale, ease);

  if (mode === "presented") {
    // Base orientation: match camera so card becomes screen-orthogonal
    g.quaternion.slerp(camera.quaternion, ease);

    // Apply tactile tilt on top (inner group)
    const t = tiltRef.current;
    if (t) {
      const targetYaw = t.userData.yaw ?? 0;
      const targetPitch = t.userData.pitch ?? 0;

      // Smooth tilt
      t.rotation.y = THREE.MathUtils.lerp(t.rotation.y, targetYaw, ease);
      t.rotation.x = THREE.MathUtils.lerp(t.rotation.x, targetPitch, ease);
      t.rotation.z = 0;

      // If not dragging, spring back to neutral
      if (!draggingRef.current) {
        const settle = ease * 0.25;
        t.userData.yaw = THREE.MathUtils.lerp(targetYaw, 0, ease);
        t.userData.pitch = THREE.MathUtils.lerp(targetPitch, 0, ease);
      }
    }
  } else {
    // Idle: return to box-aligned rotation
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, pose.rotation.x, ease);
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, pose.rotation.y, ease);
    g.rotation.z = THREE.MathUtils.lerp(g.rotation.z, pose.rotation.z, ease);

    // Idle: ensure tactile tilt is reset (otherwise it pollutes idle)
    const t = tiltRef.current;
    if (t) {
      t.rotation.x = THREE.MathUtils.lerp(t.rotation.x, 0, ease);
      t.rotation.y = THREE.MathUtils.lerp(t.rotation.y, 0, ease);
      t.rotation.z = 0;

      t.userData.yaw = THREE.MathUtils.lerp(t.userData.yaw ?? 0, 0, ease);
      t.userData.pitch = THREE.MathUtils.lerp(t.userData.pitch ?? 0, 0, ease);
    }

    // Also force dragging off in idle
    draggingRef.current = false;
  }
});

  return (
  <group ref={groupRef}>
    <group ref={tiltRef}>
      <mesh
      material={[matBack, matBack, matBack, matBack, matFrontWithText, matBack]}
        onPointerDown={(e) => {
        console.log("pointer down on card");
          if (mode !== "presented") return;
          e.stopPropagation();

          // capture pointer so dragging continues even if cursor leaves mesh
          e.target.setPointerCapture?.(e.pointerId);

          draggingRef.current = true;
          lastPtrRef.current.x = e.clientX;
          lastPtrRef.current.y = e.clientY;
        }}
        onPointerUp={(e) => {
          if (mode !== "presented") return;
          e.stopPropagation();
          draggingRef.current = false;
          e.target.releasePointerCapture?.(e.pointerId);
        }}
        onPointerCancel={(e) => {
          draggingRef.current = false;
          e.target.releasePointerCapture?.(e.pointerId);
        }}
        onPointerLeave={() => {
          // if capture is supported, leave won't matter, but keep this safe
          draggingRef.current = false;
        }}
        onPointerMove={(e) => {
          if (mode !== "presented") return;
          if (!draggingRef.current) return;
          e.stopPropagation();

          const dx = e.clientX - lastPtrRef.current.x;
          const dy = e.clientY - lastPtrRef.current.y;
          lastPtrRef.current.x = e.clientX;
          lastPtrRef.current.y = e.clientY;

          const t = tiltRef.current;
          if (!t) return;

          const curYaw = t.userData.yaw ?? 0;
          const curPitch = t.userData.pitch ?? 0;

          let nextYaw = curYaw + dx * ROT_SENS;
          let nextPitch = curPitch - dy * ROT_SENS;

          nextYaw = THREE.MathUtils.clamp(nextYaw, -MAX_YAW, MAX_YAW);
          nextPitch = THREE.MathUtils.clamp(nextPitch, -MAX_PITCH, MAX_PITCH);

          t.userData.yaw = nextYaw;
          t.userData.pitch = nextPitch;
        }}
      >
        <boxGeometry args={[W, H, TH]} />
      </mesh>
    </group>
  </group>
);
}
