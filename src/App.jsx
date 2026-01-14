import { useEffect, useRef, useState } from "react";
import Scene from "./scene/Scene";
import "./App.css";

export default function App() {
  const [allowRedraws, setAllowRedraws] = useState(false);
  const [overlayHeight, setOverlayHeight] = useState(0);
  const bottomUiRef = useRef(null);

  useEffect(() => {
    if (!bottomUiRef.current) return;
    const updateOverlay = () => {
      const height = bottomUiRef.current?.offsetHeight ?? 0;
      setOverlayHeight(height);
    };

    updateOverlay();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateOverlay);
      observer.observe(bottomUiRef.current);
      window.addEventListener("resize", updateOverlay);
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", updateOverlay);
      };
    }

    window.addEventListener("resize", updateOverlay);
    return () => window.removeEventListener("resize", updateOverlay);
  }, []);

  return (
    <div className="app">
      <Scene allowRedraws={allowRedraws} overlayHeight={overlayHeight} />

      <div className="ui">
        <div className="bottom-overlay" ref={bottomUiRef}>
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
    </div>
  );
}
