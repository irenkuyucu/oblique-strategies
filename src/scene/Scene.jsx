import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import Card from "./Card";
import * as THREE from "three";
import { RoundedBox, useTexture } from "@react-three/drei";
import {
  CARD_TEXTURE_SETTINGS,
  preloadCardTexture,
} from "../utils/cardTextureCache";

const TRAY_W = 3.4; // width (x)
const TRAY_D = 2.2; // depth (z)
const TRAY_H = 1.0; // wall height (y)
const TRAY_T = 0.1; // wall thickness
const TRAY_GAP = 0.02;
const OUTER_TRAY_H = (TRAY_H + TRAY_T) / 2;
const OUTER_TRAY_W = TRAY_W + 2 * TRAY_GAP;
const OUTER_TRAY_D = TRAY_D + 2 * TRAY_GAP;
const DECK_H = 0.7;
const DECK_TOP_Y = TRAY_T + DECK_H;
const DECK_W = 3.0;
const DECK_D = 1.85;
const LID_GAP = 0.05;
const LID_LIFT = 0.8;
const LID_OPEN_DURATION = 0.8;
const LID_SLIDE_DURATION = 1.0;
const LID_SLIDE_DISTANCE = 4.0;
const LID_H = OUTER_TRAY_H;
const LID_BOTTOM_Y = OUTER_TRAY_H + LID_GAP;
const LID_TOP_Y = LID_BOTTOM_Y + LID_H;
const LID_TEXT_Y = LID_BOTTOM_Y + LID_H / 2;

const INTRO_CARD = {
  id: "intro",
  intro: {
    title: "OBLIQUE STRATEGIES",
    subtitleLines: [
      "Over one hundred worthwhile dilemmas",
      "by BRIAN ENO and PETER SCHMIDT",
    ],
    bodyLines: [
      "Adapted January 2026 in an edition of ∞",
      "of which this is number: {count}",
    ],
  },
};

const easeOutSine = (t) => Math.sin((t * Math.PI) / 2);

const createDeck = async () => {
  const response = await fetch("/api/deck", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Failed to create deck (${response.status})`);
  }
  return response.json();
};

const drawDeckCard = async ({ deckId, allowRedraws }) => {
  const response = await fetch("/api/deck/draw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ deckId, allowRedraws }),
  });
  if (!response.ok) {
    throw new Error(`Failed to draw card (${response.status})`);
  }
  return response.json();
};

function TrayBox({ children, onDeckPointerDown, baseY = -2.5 }) {
  // Floor sits on y=0; walls rise up.
  const floorY = 0;
  const wallY = TRAY_H / 2;

  const leatherMap = useTexture("/textures/leather/Leather027_2K-JPG_Color.jpg");

  useEffect(() => {
    if (!leatherMap) return;
    leatherMap.colorSpace = THREE.SRGBColorSpace;
    leatherMap.wrapS = THREE.RepeatWrapping;
    leatherMap.wrapT = THREE.RepeatWrapping;
    leatherMap.repeat.set(0.7, 0.7);
    leatherMap.anisotropy = 8;
  }, [leatherMap]);

  const innerTint = useMemo(() => new THREE.Color(1.6, 1.6, 1.6), []);

  const wallMaterialProps = {
    map: leatherMap,
    color: innerTint,
  };

  return (
    <group position={[0, baseY, 0]}>
      {/* Floor */}
      <mesh position={[0, floorY, 0]}>
        <boxGeometry args={[TRAY_W, TRAY_T, TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, wallY, -(TRAY_D / 2) + TRAY_T / 2]}>
        <boxGeometry args={[TRAY_W, TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, wallY, -(TRAY_D / 2) + TRAY_T / 2]}>
        <boxGeometry args={[TRAY_W, TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Front wall */}
      <mesh position={[0, wallY, TRAY_D / 2 - TRAY_T / 2]}>
        <boxGeometry args={[TRAY_W, TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, wallY, TRAY_D / 2 - TRAY_T / 2]}>
        <boxGeometry args={[TRAY_W, TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-(TRAY_W / 2) + TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, TRAY_H, TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[-(TRAY_W / 2) + TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, TRAY_H, TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Right wall */}
      <mesh position={[TRAY_W / 2 - TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, TRAY_H, TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[TRAY_W / 2 - TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, TRAY_H, TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Deck slab inside */}
      <RoundedBox
        position={[0, TRAY_T + DECK_H / 2, 0]}
        args={[DECK_W, DECK_H, DECK_D]}
        radius={0.08}
        smoothness={4}
        onPointerDown={(event) => {
          const normalY = event.face?.normal?.y ?? 0;
          if (normalY < 0.9) return;
          onDeckPointerDown?.(event);
        }}
      >
        <meshBasicMaterial color="#f9f9f4" />
      </RoundedBox>
      {children}
    </group>
  );
}

function OuterTray() {
  // Floor sits on y=0; walls rise up.
  const floorY = 0;
  const wallY = OUTER_TRAY_H / 2;

  const leatherMap = useTexture("/textures/leather/Leather027_2K-JPG_Color.jpg");

  useEffect(() => {
    if (!leatherMap) return;
    leatherMap.colorSpace = THREE.SRGBColorSpace;
    leatherMap.wrapS = THREE.RepeatWrapping;
    leatherMap.wrapT = THREE.RepeatWrapping;
    leatherMap.repeat.set(0.7, 0.7);
    leatherMap.anisotropy = 8;
  }, [leatherMap]);

  const wallMaterialProps = {
    map: leatherMap,
    color: "#ffffff",
  };

  return (
    <group position={[0, -2.5, 0]}>
      {/* Floor */}
      <mesh position={[0, floorY, 0]}>
        <boxGeometry args={[OUTER_TRAY_W, TRAY_T, OUTER_TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, wallY, -(OUTER_TRAY_D / 2) + TRAY_T / 2]}>
        <boxGeometry args={[OUTER_TRAY_W, OUTER_TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, wallY, -(OUTER_TRAY_D / 2) + TRAY_T / 2]}>
        <boxGeometry args={[OUTER_TRAY_W, OUTER_TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Front wall */}
      <mesh position={[0, wallY, OUTER_TRAY_D / 2 - TRAY_T / 2]}>
        <boxGeometry args={[OUTER_TRAY_W, OUTER_TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, wallY, OUTER_TRAY_D / 2 - TRAY_T / 2]}>
        <boxGeometry args={[OUTER_TRAY_W, OUTER_TRAY_H, TRAY_T]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-(OUTER_TRAY_W / 2) + TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, OUTER_TRAY_H, OUTER_TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[-(OUTER_TRAY_W / 2) + TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, OUTER_TRAY_H, OUTER_TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>

      {/* Right wall */}
      <mesh position={[OUTER_TRAY_W / 2 - TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, OUTER_TRAY_H, OUTER_TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[OUTER_TRAY_W / 2 - TRAY_T / 2, wallY, 0]}>
        <boxGeometry args={[TRAY_T, OUTER_TRAY_H, OUTER_TRAY_D]} />
        <meshBasicMaterial {...wallMaterialProps} side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function TrayLid({
  introPhase,
  onLidPointerDown,
  onLidOpened,
  onLidSlid,
}) {
  const groupRef = useRef(null);
  const baseY = -2.5;
  const openProgressRef = useRef(0);
  const slideProgressRef = useRef(0);
  const openedNotifiedRef = useRef(false);
  const lidBottomY = LID_BOTTOM_Y;
  const lidWallY = LID_TEXT_Y;
  const lidCenterY = lidBottomY + LID_H / 2;
  const leatherMap = useTexture("/textures/leather/Leather027_2K-JPG_Color.jpg");

  const titleTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.CanvasTexture(canvas);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, "#ead287");
    gradient.addColorStop(0.35, "#d1a94c");
    gradient.addColorStop(0.5, "#d9bf73");
    gradient.addColorStop(0.65, "#c89a3b");
    gradient.addColorStop(1, "#ead287");

    const noiseCanvas = document.createElement("canvas");
    noiseCanvas.width = 64;
    noiseCanvas.height = 64;
    const noiseCtx = noiseCanvas.getContext("2d");
    if (noiseCtx) {
      const imageData = noiseCtx.createImageData(64, 64);
      for (let i = 0; i < imageData.data.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        imageData.data[i] = v;
        imageData.data[i + 1] = v;
        imageData.data[i + 2] = v;
        imageData.data[i + 3] = 24;
      }
      noiseCtx.putImageData(imageData, 0, 0);
    }

    ctx.textBaseline = "middle";
    ctx.textAlign = "center";

    const text = "OBLIQUE STRATEGIES";
    const spacing = 6;
    const paddingPx = 36;
    let fontSize = 88;
    let totalWidth = Infinity;

    while (fontSize >= 64) {
      ctx.font = `${fontSize}px Times New Roman, serif`;
      totalWidth = 0;
      for (const char of text) {
        totalWidth += ctx.measureText(char).width + spacing;
      }
      totalWidth -= spacing;
      if (totalWidth <= canvas.width - paddingPx * 2) break;
      fontSize -= 2;
    }

    let x = canvas.width / 2 - totalWidth / 2;
    const y = canvas.height / 2;

    ctx.fillStyle = "#ffffff";
    for (const char of text) {
      ctx.fillText(char, x + ctx.measureText(char).width / 2, y);
      x += ctx.measureText(char).width + spacing;
    }

    ctx.globalCompositeOperation = "source-in";
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (noiseCtx) {
      ctx.globalCompositeOperation = "source-atop";
      ctx.globalAlpha = 0.35;
      ctx.drawImage(noiseCanvas, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }

    ctx.globalCompositeOperation = "source-over";

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, []);

  const titleMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: titleTexture,
        transparent: true,
        alphaTest: 0.01,
        opacity: 1,
      }),
    [titleTexture]
  );

  const lidMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: leatherMap,
        color: "#ffffff",
        side: THREE.FrontSide,
        transparent: true,
        opacity: 1,
      }),
    [leatherMap]
  );

  const setLidOpacity = useCallback(
    (value) => {
      lidMaterial.opacity = value;
      titleMaterial.opacity = value;
    },
    [lidMaterial, titleMaterial]
  );

  useEffect(() => {
    return () => {
      titleTexture.dispose();
      titleMaterial.dispose();
      lidMaterial.dispose();
    };
  }, [lidMaterial, titleMaterial, titleTexture]);

  useEffect(() => {
    if (!leatherMap) return;
    leatherMap.colorSpace = THREE.SRGBColorSpace;
    leatherMap.wrapS = THREE.RepeatWrapping;
    leatherMap.wrapT = THREE.RepeatWrapping;
    leatherMap.repeat.set(0.7, 0.7);
    leatherMap.anisotropy = 8;
  }, [leatherMap]);

  useEffect(() => {
    if (introPhase !== "closed") return;
    openProgressRef.current = 0;
    openedNotifiedRef.current = false;
    slideProgressRef.current = 0;
    setLidOpacity(1);
    if (groupRef.current) {
      groupRef.current.position.y = baseY;
      groupRef.current.position.x = 0;
    }
  }, [baseY, introPhase, setLidOpacity]);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    if (introPhase === "opening") {
      const next = Math.min(
        1,
        openProgressRef.current + delta / LID_OPEN_DURATION
      );
      openProgressRef.current = next;
      group.position.y = baseY + LID_LIFT * easeOutSine(next);
      if (next >= 1 && !openedNotifiedRef.current) {
        openedNotifiedRef.current = true;
        onLidOpened?.();
      }
    }

    if (introPhase === "sliding") {
      const next = Math.min(
        1,
        slideProgressRef.current + delta / LID_SLIDE_DURATION
      );
      slideProgressRef.current = next;
      group.position.y = baseY + LID_LIFT;
      group.position.x = LID_SLIDE_DISTANCE * easeOutSine(next);
      setLidOpacity(1 - next);
      if (next >= 1) {
        onLidSlid?.();
      }
    }
  });

  return (
    <group
      ref={groupRef}
      position={[0, baseY, 0]}
      onPointerDown={(event) => {
        event.stopPropagation();
        if (introPhase !== "closed") return;
        onLidPointerDown?.();
      }}
    >
      <mesh position={[0, lidCenterY, 0]} material={lidMaterial}>
        <boxGeometry args={[OUTER_TRAY_W, LID_H, OUTER_TRAY_D]} />
      </mesh>

      <mesh
        position={[0, lidWallY, OUTER_TRAY_D / 2 + 0.001]}
        material={titleMaterial}
      >
        <planeGeometry
          args={[OUTER_TRAY_W * 0.92, (OUTER_TRAY_W * 0.92) / 4]}
        />
      </mesh>
    </group>
  );
}

function SceneContent({
  mode,
  currentCard,
  onDeckPointerDown,
  deckTopY,
  trayScale,
  overlayHeight,
  isMobile,
  introState,
  introPhase,
  onLidPointerDown,
  onLidOpened,
  onLidSlid,
  onBoxTopY,
  editionNumber,
}) {
  const { size, viewport, camera } = useThree();
  const worldPerPixel = viewport.height / size.height;
  const yOffset = isMobile ? overlayHeight * worldPerPixel : 0;

  useEffect(() => {
    if (!onBoxTopY) return;
    const worldY = yOffset + trayScale * (-2.5 + LID_TOP_Y);
    const projected = new THREE.Vector3(0, worldY, 0);
    projected.project(camera);
    const screenY = (1 - (projected.y + 1) / 2) * size.height;
    if (!Number.isNaN(screenY)) {
      onBoxTopY(screenY);
    }
  }, [camera, onBoxTopY, size.height, trayScale, yOffset]);

  return (
    <group position={[0, yOffset, 0]} scale={trayScale}>
      <OuterTray />
      <TrayBox onDeckPointerDown={onDeckPointerDown} baseY={-2.5 + TRAY_T}>
        <Card
          mode={mode}
          card={currentCard}
          deckTopY={deckTopY}
          isMobile={isMobile}
          introCount={editionNumber}
        />
      </TrayBox>
      {introState === "intro" && introPhase !== "card" ? (
        <TrayLid
          introPhase={introPhase}
          onLidPointerDown={onLidPointerDown}
          onLidOpened={onLidOpened}
          onLidSlid={onLidSlid}
        />
      ) : null}
    </group>
  );
}

export default function Scene({
  overlayHeight = 0,
  shuffleSignal = 0,
  isShuffling = false,
  isModalOpen = false,
  onCardDrawn,
  introState,
  introPhase,
  setIntroState,
  setIntroPhase,
  onBoxTopY,
  editionNumber,
}) {
  // Minimal state to drive Card pose
  const [mode, setMode] = useState("idle"); // "idle" | "presented"
  const [currentCard, setCurrentCard] = useState(null);
  const [deckId, setDeckId] = useState(null);
  const [isMobile, setIsMobile] = useState(false);
  const drawingRef = useRef(false);
  const prefetchedRef = useRef(null);
  const prefetchingRef = useRef(false);
  const prefetchEpochRef = useRef(0);
  const lastShuffleRef = useRef(0);

  const clearPrefetch = useCallback(() => {
    prefetchedRef.current = null;
    prefetchingRef.current = false;
  }, []);

  const drawCard = useCallback(async () => {
    if (drawingRef.current) return;
    drawingRef.current = true;
    prefetchEpochRef.current += 1;

    try {
      const prefetched = prefetchedRef.current;
      if (prefetched?.card) {
        prefetchedRef.current = null;
        if (prefetched.deckId && prefetched.deckId !== deckId) {
          setDeckId(prefetched.deckId);
        }
        setCurrentCard(prefetched.card);
        setMode("presented");
        onCardDrawn?.(prefetched.card);
        return;
      }

      if (!deckId) {
        const payload = await createDeck();
        if (!payload.card) return;
        setDeckId(payload.deckId);
        setCurrentCard(payload.card);
        setMode("presented");
        onCardDrawn?.(payload.card);
        return;
      }

      let payload = await drawDeckCard({ deckId, allowRedraws: false });
      if (payload.exhausted) {
        payload = await createDeck();
        setDeckId(payload.deckId);
      }
      if (!payload.card) return;
      setCurrentCard(payload.card);
      setMode("presented");
      onCardDrawn?.(payload.card);
    } catch (error) {
      console.error("Failed to draw card", error);
    } finally {
      drawingRef.current = false;
    }
  }, [deckId, onCardDrawn]);

  const handleLidPointerDown = useCallback(() => {
    if (introState !== "intro") return;
    if (introPhase !== "closed") return;
    setIntroPhase("opening");
  }, [introPhase, introState]);

  const handleLidOpened = useCallback(() => {
    if (introPhase !== "opening") return;
    setIntroPhase("sliding");
  }, [introPhase]);

  const handleLidSlid = useCallback(() => {
    if (introPhase !== "sliding") return;
    setIntroPhase("card");
    setCurrentCard(INTRO_CARD);
    setMode("presented");
  }, [introPhase]);

  const prefetchNext = useCallback(async () => {
    if (prefetchingRef.current) return;
    if (prefetchedRef.current) return;
    prefetchingRef.current = true;
    const requestEpoch = prefetchEpochRef.current;
    const primeTexture = (card) => {
      const bodyText = typeof card?.body === "string" ? card.body : "";
      const bulletItems = Array.isArray(card?.bullets) ? card.bullets : [];
      preloadCardTexture({
        bodyText,
        bulletItems,
        ...CARD_TEXTURE_SETTINGS,
      });
    };

    try {
      let activeDeckId = deckId;
      if (!activeDeckId) {
        const payload = await createDeck();
        if (!payload.card) return;
        if (prefetchEpochRef.current !== requestEpoch) return;
        activeDeckId = payload.deckId;
        setDeckId(activeDeckId);
        primeTexture(payload.card);
        prefetchedRef.current = {
          card: payload.card,
          deckId: activeDeckId,
          allowRedraws: false,
        };
        return;
      }

      let payload = await drawDeckCard({
        deckId: activeDeckId,
        allowRedraws: false,
      });
      if (prefetchEpochRef.current !== requestEpoch) return;
      if (payload.exhausted) {
        payload = await createDeck();
        if (!payload.card) return;
        if (prefetchEpochRef.current !== requestEpoch) return;
        activeDeckId = payload.deckId;
        setDeckId(activeDeckId);
      }
      if (!payload.card) return;
      primeTexture(payload.card);
      prefetchedRef.current = {
        card: payload.card,
        deckId: activeDeckId,
        allowRedraws: false,
      };
    } catch (error) {
      console.error("Failed to prefetch card", error);
    } finally {
      prefetchingRef.current = false;
    }
  }, [deckId]);

  const handlePrimaryAction = useCallback(() => {
    if (isShuffling || isModalOpen) return;
    if (introState === "intro") {
      if (introPhase !== "card") return;
      if (mode === "presented") {
        setMode("idle");
        return;
      }
      setIntroState("main");
      void drawCard();
      return;
    }
    if (mode === "presented") {
      setMode("idle");
      return;
    }
    void drawCard();
  }, [drawCard, introPhase, introState, isModalOpen, isShuffling, mode]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isShuffling || isModalOpen) return;
      if (e.repeat) return;
      if (e.code !== "Space") return;
      e.preventDefault();
      handlePrimaryAction();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handlePrimaryAction, isModalOpen, isShuffling]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 720px)");
    const handleChange = (event) => setIsMobile(event.matches);
    setIsMobile(media.matches);
    if (media.addEventListener) {
      media.addEventListener("change", handleChange);
      return () => media.removeEventListener("change", handleChange);
    }
    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, []);

  useEffect(() => {
    clearPrefetch();
    void prefetchNext();
  }, [clearPrefetch, prefetchNext]);

  useEffect(() => {
    if (!shuffleSignal || shuffleSignal === lastShuffleRef.current) return;
    lastShuffleRef.current = shuffleSignal;
    drawingRef.current = false;
    prefetchEpochRef.current += 1;
    clearPrefetch();
    setDeckId(null);
    setCurrentCard(null);
    setMode("idle");
    void prefetchNext();
  }, [shuffleSignal, clearPrefetch, prefetchNext]);

  useEffect(() => {
    if (mode === "presented") {
      void prefetchNext();
    }
  }, [mode, prefetchNext]);

  useEffect(() => {
    if (mode === "idle" && !currentCard) {
      void prefetchNext();
    }
  }, [currentCard, mode, prefetchNext]);

  const trayScale = isMobile ? 0.8 : 1;

  return (
    <Canvas
      camera={{ position: [0, 6.0, 11.0], fov: 35 }}
      style={{ width: "100vw", height: "100vh" }}
      onCreated={({ gl, scene }) => {
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.toneMapping = THREE.NoToneMapping;
        scene.background = new THREE.Color("#d8d2c7");
      }}
    >
      {/* Soft global lighting */}
      <ambientLight intensity={1.2} />
      <directionalLight position={[5, 6, 4]} intensity={1.0} />
      <directionalLight position={[-4, 3, 6]} intensity={0.5} />

      {/* Box */}
      <SceneContent
        mode={mode}
        currentCard={currentCard}
        onDeckPointerDown={handlePrimaryAction}
        deckTopY={DECK_TOP_Y}
        trayScale={trayScale}
        overlayHeight={overlayHeight}
        isMobile={isMobile}
        introState={introState}
        introPhase={introPhase}
        onLidPointerDown={handleLidPointerDown}
        onLidOpened={handleLidOpened}
        onLidSlid={handleLidSlid}
        onBoxTopY={onBoxTopY}
        editionNumber={editionNumber}
      />
    </Canvas>
  );
}
