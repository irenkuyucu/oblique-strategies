import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  CARD_TEXTURE_SETTINGS,
  getCardTexture,
} from "../utils/cardTextureCache";
import {
  buildIntroCardCanvas,
  CARD_CANVAS_HEIGHT,
  CARD_CANVAS_WIDTH,
} from "../utils/cardCanvas";

export default function Card({
  mode = "idle",
  card = null,
  deckTopY = 0.5,
  isMobile = false,
  introCount = null,
}) {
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
  const W = CARD_TEXTURE_SETTINGS.cardWidth; // width (x)
  const H = CARD_TEXTURE_SETTINGS.cardHeight; // height (y)
  const TH = 0.008; // thickness (z)
  const EDGE_RADIUS = CARD_TEXTURE_SETTINGS.edgeRadius;
  const BACKGROUND_COLOR = CARD_TEXTURE_SETTINGS.backgroundColor;
  const PRESENT_Y = isMobile ? 4.15 : 4.25;
  const IDLE_LIFT = 0.002;
  const TEXT_INSET = 0;
  const INTRO_FONT_SIZE = 48;
  const INTRO_BLOCK_GAP = 32;
  const INTRO_LINE_HEIGHT = Math.round(INTRO_FONT_SIZE * 1.5);

  const bodyText = useMemo(
    () => (typeof card?.body === "string" ? card.body : ""),
    [card?.body]
  );
  const bulletItems = useMemo(
    () => (Array.isArray(card?.bullets) ? card.bullets : []),
    [card?.bullets]
  );
  const isIntroCard = card?.id === "intro" && card?.intro;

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
    if (isIntroCard) return null;
    return getCardTexture({
      bodyText,
      bulletItems,
      edgeRadius: EDGE_RADIUS,
      cardWidth: W,
      cardHeight: H,
      backgroundColor: BACKGROUND_COLOR,
    });
  }, [BACKGROUND_COLOR, EDGE_RADIUS, H, W, bodyText, bulletItems, isIntroCard]);

  const introTex = useMemo(() => {
    if (!isIntroCard) return null;
    const intro = card?.intro || {};
    const resolvedCount = introCount ?? card?.introCount ?? "—";
    const bodyLines = Array.isArray(intro.bodyLines) ? intro.bodyLines : [];
    const subtitleLines = Array.isArray(intro.subtitleLines)
      ? intro.subtitleLines
      : [];
    const resolvedBody = bodyLines.map((line) =>
      typeof line === "string"
        ? line.replace("{count}", String(resolvedCount))
        : ""
    );
    const introBasePadding =
      Math.min(
        (EDGE_RADIUS / W) * CARD_CANVAS_WIDTH,
        (EDGE_RADIUS / H) * CARD_CANVAS_HEIGHT
      ) * 4;
    const canvas = buildIntroCardCanvas({
      title: intro.title || "",
      subtitleLines,
      bodyLines: resolvedBody,
      edgeRadius: EDGE_RADIUS,
      cardWidth: W,
      cardHeight: H,
      backgroundColor: BACKGROUND_COLOR,
      textColor: "#262626",
      fontSize: INTRO_FONT_SIZE,
      lineHeight: INTRO_LINE_HEIGHT,
      blockGap: INTRO_BLOCK_GAP,
      paddingPx: introBasePadding * 0.8,
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, [
    BACKGROUND_COLOR,
    EDGE_RADIUS,
    H,
    INTRO_BLOCK_GAP,
    INTRO_FONT_SIZE,
    INTRO_LINE_HEIGHT,
    W,
    card?.intro,
    card?.introCount,
    introCount,
    isIntroCard,
  ]);

  const matFrontWithText = useMemo(() => {
    const m = matFront.clone();
    m.map = isIntroCard ? introTex : textTex;
    m.transparent = true;
    m.alphaTest = 0.01;
    m.needsUpdate = true;
    return m;
  }, [introTex, isIntroCard, matFront, textTex]);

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
      matFrontWithText.dispose?.();
      bodyGeometry.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      introTex?.dispose?.();
    };
  }, [introTex]);

  // Poses
  const pose = useMemo(() => {
    const idle = {
      position: new THREE.Vector3(0, deckTopY + TH / 2 + IDLE_LIFT, 0),
      // With geometry upright (XY face), rotate -90° around X to lie flat (face up)
      rotation: new THREE.Euler(+Math.PI / 2, 0, 0),
      scale: new THREE.Vector3(1, 1, 1),
    };

    const presented = {
      position: new THREE.Vector3(0, PRESENT_Y, 0.6),
      rotation: new THREE.Euler(0, 0, 0), // unused in presented (camera-facing)
      scale: new THREE.Vector3(1.05, 1.05, 1.05),
    };

    return mode === "presented" ? presented : idle;
  }, [mode, deckTopY, PRESENT_Y]);

  useEffect(() => {
    if (groupRef.current && groupRef.current.userData.initialized) return;
    const g = groupRef.current;
    if (!g) return;
    g.position.copy(pose.position);
    g.scale.copy(pose.scale);
    g.rotation.copy(pose.rotation);
    g.userData.initialized = true;
  }, [pose]);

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
