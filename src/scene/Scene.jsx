import { useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import Card from "./Card";
import * as THREE from "three";
import { RoundedBox, useTexture } from "@react-three/drei";
import {
  CARD_TEXTURE_SETTINGS,
  preloadCardTexture,
} from "../utils/cardTextureCache";

const TRAY_W = 3.6; // width (x)
const TRAY_D = 2.4; // depth (z)
const TRAY_H = 0.7; // wall height (y)
const TRAY_T = 0.12; // wall thickness
const DECK_THICKNESS = 0.4;
const DECK_Y = TRAY_T + 0.18;
const DECK_TOP_Y = DECK_Y + DECK_THICKNESS / 2;
const CARD_W = 3.0;
const CARD_D = 1.85;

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

function TrayBox({ children, onDeckPointerDown }) {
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

  const wallMaterialProps = {
    map: leatherMap,
    color: "#ffffff",
  };

  return (
    <group position={[0, -2.5, 0]}>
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
        position={[0, DECK_Y, 0]}
        args={[CARD_W, DECK_THICKNESS, CARD_D]}
        radius={0.08}
        smoothness={4}
        onPointerDown={onDeckPointerDown}
      >
        <meshBasicMaterial color="#f9f9f4" />
      </RoundedBox>
      {children}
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
}) {
  const { size, viewport } = useThree();
  const worldPerPixel = viewport.height / size.height;
  const yOffset = isMobile ? overlayHeight * worldPerPixel : 0;

  return (
    <group position={[0, yOffset, 0]} scale={trayScale}>
      <TrayBox onDeckPointerDown={onDeckPointerDown}>
        <Card
          mode={mode}
          card={currentCard}
          deckTopY={deckTopY}
          isMobile={isMobile}
        />
      </TrayBox>
    </group>
  );
}

export default function Scene({
  overlayHeight = 0,
  shuffleSignal = 0,
  isShuffling = false,
  isModalOpen = false,
  onCardDrawn,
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
    if (mode === "presented") {
      setMode("idle");
      return;
    }
    void drawCard();
  }, [drawCard, isModalOpen, isShuffling, mode]);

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
      />
    </Canvas>
  );
}
