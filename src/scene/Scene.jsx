import { useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import Card from "./Card";
import { CARDS } from "../data/cards";
import * as THREE from "three";
import { RoundedBox } from "@react-three/drei";

function TrayBox({ children }) {
  // Rough proportions. We’ll tune until it matches your wireframe.
  const W = 3.6; // width (x)
  const D = 2.4; // depth (z)
  const H = 0.7; // wall height (y)
  const T = 0.12; // wall thickness

  // Floor sits on y=0; walls rise up.
  const floorY = 0;
  const wallY = H / 2;

  return (
    <group position={[0, -2.5, 0]}>
      {/* Floor */}
      <mesh position={[0, floorY, 0]}>
        <boxGeometry args={[W, T, D]} />
        <meshStandardMaterial color="#141414" roughness={0.97} metalness={0} />
      </mesh>

      {/* Back wall */}
      <mesh position={[0, wallY, -(D / 2) + T / 2]}>
        <boxGeometry args={[W, H, T]} />
        <meshStandardMaterial color="#141414" roughness={0.97} metalness={0} />
      </mesh>

      {/* Front wall */}
      <mesh position={[0, wallY, D / 2 - T / 2]}>
        <boxGeometry args={[W, H, T]} />
        <meshStandardMaterial color="#141414" roughness={0.97} metalness={0} />
      </mesh>

      {/* Left wall */}
      <mesh position={[-(W / 2) + T / 2, wallY, 0]}>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color="#141414" roughness={0.97} metalness={0} />
      </mesh>

      {/* Right wall */}
      <mesh position={[W / 2 - T / 2, wallY, 0]}>
        <boxGeometry args={[T, H, D]} />
        <meshStandardMaterial color="#141414" roughness={0.97} metalness={0} />
      </mesh>

      {/* Deck slab inside */}
      <RoundedBox
      position={[0, T + 0.18, 0]}
      args={[W - 2 * T - 0.15, 0.4, D - 2 * T - 0.15]} // width, height, depth
      radius={0.08}     // tweak this for more/less rounding
      smoothness={4}    // higher = smoother but heavier
      >
      <meshBasicMaterial color="#f9f9f4" />
      </RoundedBox>
      {children}
    </group>
  );
}

export default function Scene() {
  // Minimal state to drive Card pose
  const [mode, setMode] = useState("idle"); // "idle" | "presented"
  const [currentCardText, setCurrentCardText] = useState(null);
  const [allowRedraws, setAllowRedraws] = useState(false);
  const [remainingCards, setRemainingCards] = useState(() => [...CARDS]);

  useEffect(() => {
  const onKeyDown = (e) => {
    if (e.repeat) return;
    if (e.code === "KeyR") {
    e.preventDefault();
    setAllowRedraws((v) => !v);
    return;
    }
    if (e.code !== "Space") return;
    e.preventDefault();
    if (mode === "presented") {
    setMode("idle");
    return;
    }
    if (allowRedraws) {
    const i = Math.floor(Math.random() * CARDS.length);
    setCurrentCardText(CARDS[i]);
    setMode("presented");
    return;
    }
    setRemainingCards((prev) => {
    const deck = prev.length ? prev : [...CARDS];
    const i = Math.floor(Math.random() * deck.length);
    const picked = deck[i];
    setCurrentCardText(picked);
    setMode("presented");
    return deck.filter((_, idx) => idx !== i);
  });
};

  window.addEventListener("keydown", onKeyDown);
  return () => window.removeEventListener("keydown", onKeyDown);
}, [mode, allowRedraws]);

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
    {/* Soft-ish global lighting (slightly brighter for porcelain) */}
    <ambientLight intensity={1.2} />
    <directionalLight position={[5, 6, 4]} intensity={1.0} />
    <directionalLight position={[-4, 3, 6]} intensity={0.5} />

    {/* Box */}
    <TrayBox>
      <Card mode={mode} text={currentCardText} />
    </TrayBox>
  </Canvas>
);
}
