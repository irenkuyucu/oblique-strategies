import { useState } from "react";
import Scene from "./scene/Scene";
import "./App.css";

export default function App() {
  const [allowRedraws, setAllowRedraws] = useState(false);

  return (
    <div className="app">
      <Scene allowRedraws={allowRedraws} />

      <div className="ui">
        <div className="bottom-ui">
          <div className="instruction-text">
            <span className="desktop-text">
              Press space to draw/return a card.
            </span>
            <span className="mobile-text">
              Tap on the deck to draw/return a card.
            </span>
          </div>
          <div className="redraw-toggle" aria-label="Redraws toggle">
            <span className="redraw-label">Redraws:</span>
            <button
              type="button"
              className={`toggle-button${allowRedraws ? " is-active" : ""}`}
              aria-pressed={allowRedraws}
              onClick={() => setAllowRedraws(true)}
            >
              On
            </button>
            <button
              type="button"
              className={`toggle-button${!allowRedraws ? " is-active" : ""}`}
              aria-pressed={!allowRedraws}
              onClick={() => setAllowRedraws(false)}
            >
              Off
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
