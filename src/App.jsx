import { useState } from "react";
import Scene from "./scene/Scene";
import "./App.css";

export default function App() {
  // Logical interaction mode only
  const [mode, setMode] = useState("idle");

  return (
    <div className="app">
      <Scene mode={mode} setMode={setMode} />

      {/* Bottom instruction text (always visible) */}
      <div className="ui">
        <div className="bottom-text">
          Press space to draw/return a card. Press R to allow/disallow redraws.
        </div>
      </div>
    </div>
  );
}
