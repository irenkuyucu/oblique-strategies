import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export default function Card({ mode = "idle", card = null, deckTopY = 0.5 }) {
  const groupRef = useRef(null);
  const tiltRef = useRef(null);
  
  const draggingRef = useRef(false);
  const lastPtrRef = useRef({ x: 0, y: 0 });

  // how “strong” the rotation feels
  const ROT_SENS = 0.007;

  // clamp limits (radians)
  const MAX_PITCH = 0.75; // up/down tilt
  const MAX_YAW = 0.75;   // left/right yaw

  const { camera } = useThree();

  // Geometry proportions
  const W = 3.0; // width (x)
  const H = 1.85; // height (y)
  const TH = 0.008; // thickness (z)  <-- IMPORTANT: thickness is Z
  const EDGE_RADIUS = Math.min(0.08, W * 0.04, H * 0.06);
  const PRESENT_Y = 4.35;
  const IDLE_LIFT = 0.002;
  const TEXT_INSET = 0;

  const bodyText = typeof card?.body === "string" ? card.body : "";
  const bulletItems = Array.isArray(card?.bullets) ? card.bullets : [];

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

    const radiusPx = Math.min(
      (EDGE_RADIUS / W) * canvas.width,
      (EDGE_RADIUS / H) * canvas.height
    );
    const basePadding = radiusPx * 4;
    const padding = bulletItems.length ? basePadding * 1.2 : basePadding;

    const roundedRectPath = (context, x, y, width, height, radius) => {
      const r = Math.max(0, Math.min(radius, width / 2, height / 2));
      context.beginPath();
      context.moveTo(x + r, y);
      context.lineTo(x + width - r, y);
      context.arcTo(x + width, y, x + width, y + r, r);
      context.lineTo(x + width, y + height - r);
      context.arcTo(x + width, y + height, x + width - r, y + height, r);
      context.lineTo(x + r, y + height);
      context.arcTo(x, y + height, x, y + height - r, r);
      context.lineTo(x, y + r);
      context.arcTo(x, y, x + r, y, r);
      context.closePath();
    };

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    roundedRectPath(ctx, 0, 0, canvas.width, canvas.height, radiusPx);
    ctx.clip();

    ctx.fillStyle = "#f9f9f4";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Text
    ctx.fillStyle = "#262626";
    ctx.textBaseline = "middle";
    ctx.font = "48px system-ui, -apple-system, Segoe UI, Roboto, Arial";

    const maxWidth = Math.max(0, canvas.width - padding * 2);
    const wrapText = (value, width) => {
      if (!value) return [""];
      const words = value.trim().length ? value.split(/\s+/) : [""];
      const lines = [];
      let line = "";
      for (let i = 0; i < words.length; i++) {
        const test = line ? `${line} ${words[i]}` : words[i];
        if (ctx.measureText(test).width <= width) {
          line = test;
        } else {
          if (line) lines.push(line);
          line = words[i];
        }
      }
      if (line) lines.push(line);
      return lines;
    };

    const bodySegments = bodyText.split("\n");
    const bodyLines = [];
    for (const segment of bodySegments) {
      if (segment === "") {
        bodyLines.push("");
        continue;
      }
      bodyLines.push(...wrapText(segment, maxWidth));
    }

    const bulletPrefix = "• ";
    const bulletIndent = ctx.measureText(bulletPrefix).width;
    const bulletLines = [];
    for (const item of bulletItems) {
      const wrapped = wrapText(
        item,
        Math.max(0, maxWidth - bulletIndent)
      );
      wrapped.forEach((lineText, index) => {
        bulletLines.push({
          text: lineText,
          hasBullet: index === 0,
        });
      });
    }

    const bodyMaxWidth = bodyLines.length
      ? Math.max(...bodyLines.map((l) => ctx.measureText(l).width))
      : 0;
    const bulletBlockWidth = bulletLines.length
      ? Math.max(
          ...bulletLines.map(
            (line) => bulletIndent + ctx.measureText(line.text).width
          )
        )
      : 0;

    const hasBullets = bulletLines.length > 0;

    const lineHeight = 72;
    const totalLines = bodyLines.length + bulletLines.length;
    const totalHeight = totalLines * lineHeight;
    let y = canvas.height / 2 - totalHeight / 2 + lineHeight / 2;

    if (!hasBullets) {
      const isSingleLine = bodyLines.length <= 1;
      ctx.textAlign = isSingleLine ? "center" : "left";
      const bodyTextX = isSingleLine
        ? canvas.width / 2
        : Math.max(padding, (canvas.width - bodyMaxWidth) / 2);
      for (const l of bodyLines) {
        ctx.fillText(l, bodyTextX, y);
        y += lineHeight;
      }
    } else {
      ctx.textAlign = "left";
      const bodyTextX = padding;
      for (const l of bodyLines) {
        ctx.fillText(l, bodyTextX, y);
        y += lineHeight;
      }

      const bulletX = Math.max(
        padding,
        canvas.width - padding - bulletBlockWidth
      );
      for (const line of bulletLines) {
        if (line.hasBullet) {
          ctx.fillText("•", bulletX, y);
        }
        ctx.fillText(line.text, bulletX + bulletIndent, y);
        y += lineHeight;
      }
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [EDGE_RADIUS, H, W, bodyText, bulletItems]);

  const matFrontWithText = useMemo(() => {
    const m = matFront.clone();
    m.map = textTex;
    m.transparent = true;
    m.alphaTest = 0.01;
    m.needsUpdate = true;
    return m;
  }, [matFront, textTex]);

  const bodyGeometry = useMemo(() => {
    const r = Math.min(EDGE_RADIUS, W / 2, H / 2);
    const shape = new THREE.Shape();
    shape.moveTo(r, 0);
    shape.lineTo(W - r, 0);
    shape.absarc(W - r, r, r, -Math.PI / 2, 0, false);
    shape.lineTo(W, H - r);
    shape.absarc(W - r, H - r, r, 0, Math.PI / 2, false);
    shape.lineTo(r, H);
    shape.absarc(r, H - r, r, Math.PI / 2, Math.PI, false);
    shape.lineTo(0, r);
    shape.absarc(r, r, r, Math.PI, Math.PI * 1.5, false);

    const body = new THREE.ExtrudeGeometry(shape, {
      depth: TH,
      bevelEnabled: false,
      steps: 1,
    });
    body.translate(-W / 2, -H / 2, -TH / 2);
    return body;
  }, [W, H, TH, EDGE_RADIUS]);

  useEffect(() => {
    return () => {
      matFront.dispose();
      matBack.dispose();
      textTex.dispose();
      matFrontWithText.dispose?.();
      bodyGeometry.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poses
  const pose = useMemo(() => {
    const idle = {
      position: new THREE.Vector3(0, deckTopY + TH / 2 + IDLE_LIFT, 0),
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
  }, [mode, deckTopY]);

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
        geometry={bodyGeometry}
        material={matBack}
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
          let nextPitch = curPitch + dy * ROT_SENS;

          nextYaw = THREE.MathUtils.clamp(nextYaw, -MAX_YAW, MAX_YAW);
          nextPitch = THREE.MathUtils.clamp(nextPitch, -MAX_PITCH, MAX_PITCH);

          t.userData.yaw = nextYaw;
          t.userData.pitch = nextPitch;
        }}
      />
      <mesh position={[0, 0, TH / 2 + 0.0005]} material={matFrontWithText}>
        <planeGeometry args={[W - TEXT_INSET * 2, H - TEXT_INSET * 2]} />
      </mesh>
    </group>
  </group>
);
}
