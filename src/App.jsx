import { useEffect, useRef, useState } from "react";
import Scene from "./scene/Scene";
import "./App.css";

export default function App() {
  const [allowRedraws, setAllowRedraws] = useState(false);
  const appRef = useRef(null);
  const bottomUiRef = useRef(null);

  useEffect(() => {
    if (!appRef.current || !bottomUiRef.current) return;
    const minSafe = 80;

    const updateSafeArea = () => {
      const height = bottomUiRef.current?.offsetHeight ?? 0;
      const safePx = Math.max(minSafe, height + 16);
      appRef.current?.style.setProperty("--ui-safe", `${safePx}px`);
    };

    updateSafeArea();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSafeArea);
      observer.observe(bottomUiRef.current);
      window.addEventListener("resize", updateSafeArea);
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", updateSafeArea);
      };
    }

    window.addEventListener("resize", updateSafeArea);
    return () => window.removeEventListener("resize", updateSafeArea);
  }, []);

  return (
    <div className="app" ref={appRef}>
      <div className="scene-wrap">
        <Scene allowRedraws={allowRedraws} />
      </div>

      <div className="ui">
        <div className="bottom-ui" ref={bottomUiRef}>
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
