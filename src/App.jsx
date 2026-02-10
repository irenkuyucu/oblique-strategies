import { useCallback, useEffect, useRef, useState } from "react";
import Scene from "./scene/Scene";
import AboutModal from "./components/AboutModal";
import FooterNav from "./components/FooterNav";
import HistoryModal from "./components/HistoryModal";
import { buildCardCanvas } from "./utils/cardCanvas";
import { useEditionNumber } from "./utils/useEditionNumber";
import "./App.css";

const HISTORY_KEY = "oblique-history";
const HISTORY_IMAGE_KEY = "oblique-history-images";
const INTRO_SEEN_KEY = "oblique-intro-seen";
const INTRO_COPY_EASE_DURATION = 0.8;
const easeOutSine = (t) => Math.sin((t * Math.PI) / 2);

export default function App() {
  // const [allowRedraws, setAllowRedraws] = useState(false);
  const overlayHeight = 80;
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyImages, setHistoryImages] = useState({});
  const [introState, setIntroState] = useState("intro");
  const [introPhase, setIntroPhase] = useState("closed");
  const [introCopyTop, setIntroCopyTop] = useState(null);
  const [introCopyEase, setIntroCopyEase] = useState(0);
  const introSeenRef = useRef(false);
  const introCopyAnimRef = useRef(null);
  const introCopyProgressRef = useRef(0);
  const introCopyLastTimeRef = useRef(null);
  const introCopyModeRef = useRef(null);
  const { editionNumber } = useEditionNumber();
  const [shuffleSignal, setShuffleSignal] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);
  const shuffleTimeoutRef = useRef(null);
  const aboutModalRef = useRef(null);
  const historyModalRef = useRef(null);
  const uiRef = useRef(null);
  const pendingFocusResetRef = useRef(false);

  useEffect(() => {
    return () => {
      if (shuffleTimeoutRef.current) {
        clearTimeout(shuffleTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        setHistory(parsed);
      }
    } catch (error) {
      console.warn("Failed to load history", error);
    }
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(INTRO_SEEN_KEY);
      introSeenRef.current = stored === "true";
    } catch (error) {
      console.warn("Failed to read intro flag", error);
    }
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_IMAGE_KEY);
      if (!stored) return;
      const parsed = JSON.parse(stored);
      if (parsed && typeof parsed === "object") {
        setHistoryImages(parsed);
      }
    } catch (error) {
      console.warn("Failed to load history images", error);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (error) {
      console.warn("Failed to persist history", error);
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_IMAGE_KEY, JSON.stringify(historyImages));
    } catch (error) {
      console.warn("Failed to persist history images", error);
    }
  }, [historyImages]);

  useEffect(() => {
    if (introState !== "main") return;
    try {
      localStorage.setItem(INTRO_SEEN_KEY, "true");
      introSeenRef.current = true;
    } catch (error) {
      console.warn("Failed to persist intro flag", error);
    }
  }, [introState]);

  const handleShuffle = () => {
    setShuffleSignal((value) => value + 1);
    setIsShuffling(true);
    if (shuffleTimeoutRef.current) {
      clearTimeout(shuffleTimeoutRef.current);
    }
    shuffleTimeoutRef.current = setTimeout(() => {
      setIsShuffling(false);
    }, 800);
  };

  const handleOpenAbout = () => {
    setIsHistoryOpen(false);
    setIsAboutOpen(true);
  };

  const handleOpenHistory = () => {
    setIsAboutOpen(false);
    setIsHistoryOpen(true);
  };

  const handleCloseModals = () => {
    setIsAboutOpen(false);
    setIsHistoryOpen(false);
    pendingFocusResetRef.current = true;
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      activeElement.blur();
    }
  };

  useEffect(() => {
    if (!isAboutOpen && !isHistoryOpen) return undefined;

    const modal = isAboutOpen ? aboutModalRef.current : historyModalRef.current;
    if (!modal) return undefined;

    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement && !modal.contains(activeElement)) {
      activeElement.blur();
    }

    const focusableSelector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const getFocusables = () =>
      Array.from(modal.querySelectorAll(focusableSelector)).filter(
        (el) => !el.hasAttribute("disabled")
      );

    const handleKeyDown = (event) => {
      if (event.code === "Space" || event.key === " ") {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        handleCloseModals();
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = getFocusables();
      if (focusables.length === 0) {
        event.preventDefault();
        modal.focus();
        return;
      }

      const firstFocusable = focusables[0];
      const lastFocusable = focusables[focusables.length - 1];
      const activeElement = document.activeElement;
      const isInModal = modal.contains(activeElement);

      if (event.shiftKey) {
        if (!isInModal || activeElement === firstFocusable) {
          event.preventDefault();
          lastFocusable.focus();
        }
        return;
      }

      if (!isInModal || activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isAboutOpen, isHistoryOpen]);

  useEffect(() => {
    if (isAboutOpen || isHistoryOpen || !pendingFocusResetRef.current) {
      return undefined;
    }

    const focusableSelector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const uiRoot = uiRef.current;
    if (!uiRoot) return undefined;

    const handleKeyDown = (event) => {
      if (event.key !== "Tab") return;
      const focusables = Array.from(uiRoot.querySelectorAll(focusableSelector)).filter(
        (el) => !el.hasAttribute("disabled")
      );
      if (focusables.length) {
        event.preventDefault();
        focusables[0].focus();
      }
      pendingFocusResetRef.current = false;
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };

    const handlePointerDown = () => {
      pendingFocusResetRef.current = false;
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [isAboutOpen, isHistoryOpen]);

  const handleCardDrawn = (card) => {
    if (!card) return;
    const bodyText = typeof card?.body === "string" ? card.body : "";
    const bulletItems = Array.isArray(card?.bullets) ? card.bullets : [];
    const cardKey = card?.id
      ? String(card.id)
      : `${bodyText}-${bulletItems.join("|")}`;
    setHistory((prev) => {
      const next = [{ ...card, historyKey: cardKey }, ...prev].slice(0, 50);
      setHistoryImages((prevImages) => {
        const allowedKeys = new Set(next.map((item) => item.historyKey));
        const nextImages = {};
        Object.keys(prevImages).forEach((key) => {
          if (allowedKeys.has(key)) {
            nextImages[key] = prevImages[key];
          }
        });
        return nextImages;
      });
      return next;
    });

    setHistoryImages((prev) => {
      if (prev[cardKey]) return prev;
      const canvas = buildCardCanvas({
        bodyText,
        bulletItems,
        backgroundColor: "#ece9e3",
        width: 1024,
        height: 640,
      });
      return {
        ...prev,
        [cardKey]: canvas.toDataURL("image/png"),
      };
    });
  };

  const handleClearHistory = () => {
    setHistory([]);
    setHistoryImages({});
  };

  const handleBoxTopY = useCallback(
    (boxTopY) => {
      const headerBottom = overlayHeight;
      if (typeof boxTopY !== "number") return;
      const midPoint = headerBottom + (boxTopY - headerBottom) / 2;
      setIntroCopyTop(midPoint);
    },
    [overlayHeight]
  );

  const startIntroCopyAnimation = useCallback((mode) => {
    introCopyModeRef.current = mode;
    introCopyProgressRef.current = 0;
    introCopyLastTimeRef.current = null;
    if (introCopyAnimRef.current) {
      cancelAnimationFrame(introCopyAnimRef.current);
      introCopyAnimRef.current = null;
    }

    const step = (now) => {
      if (introCopyLastTimeRef.current == null) {
        introCopyLastTimeRef.current = now;
      }
      const delta = (now - introCopyLastTimeRef.current) / 1000;
      introCopyLastTimeRef.current = now;
      const next = Math.min(
        1,
        introCopyProgressRef.current + delta / INTRO_COPY_EASE_DURATION
      );
      introCopyProgressRef.current = next;
      const eased = easeOutSine(next);
      setIntroCopyEase(mode === "out" ? 1 - eased : eased);
      if (next < 1) {
        introCopyAnimRef.current = requestAnimationFrame(step);
      }
    };

    introCopyAnimRef.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const shouldShow =
      introState === "intro" && typeof introCopyTop === "number";

    if (!shouldShow) {
      setIntroCopyEase(0);
      introCopyModeRef.current = null;
      introCopyProgressRef.current = 0;
      introCopyLastTimeRef.current = null;
      if (introCopyAnimRef.current) {
        cancelAnimationFrame(introCopyAnimRef.current);
        introCopyAnimRef.current = null;
      }
      return;
    }

    if (introPhase === "closed" && introCopyModeRef.current !== "in") {
      startIntroCopyAnimation("in");
      return;
    }

    if (introPhase === "opening" && introCopyModeRef.current !== "out") {
      startIntroCopyAnimation("out");
      return;
    }

    if (introPhase !== "closed" && introPhase !== "opening") {
      setIntroCopyEase(0);
      introCopyModeRef.current = null;
      introCopyProgressRef.current = 0;
      introCopyLastTimeRef.current = null;
      if (introCopyAnimRef.current) {
        cancelAnimationFrame(introCopyAnimRef.current);
        introCopyAnimRef.current = null;
      }
    }
  }, [introCopyTop, introPhase, introState, startIntroCopyAnimation]);

  return (
    <div className={`app${isShuffling ? " is-shuffling" : ""}`}>
      <Scene
        overlayHeight={overlayHeight}
        shuffleSignal={shuffleSignal}
        isShuffling={isShuffling}
        isModalOpen={isAboutOpen || isHistoryOpen}
        onCardDrawn={handleCardDrawn}
        introState={introState}
        introPhase={introPhase}
        setIntroState={setIntroState}
        setIntroPhase={setIntroPhase}
        onBoxTopY={handleBoxTopY}
        editionNumber={editionNumber}
      />

      <div className="ui" ref={uiRef}>
        {introState === "intro" &&
        (introPhase === "closed" || introPhase === "opening") ? (
          <div
            className="intro-copy"
            style={{
              top: introCopyTop ? `${introCopyTop}px` : "50%",
              opacity: introCopyTop ? introCopyEase : 0,
            }}
          >
            <div className="intro-copy-line intro-copy-line--strong">
              IN CASE OF CREATIVE EMERGENCY
            </div>
            <div className="intro-copy-line">OPEN THE BOX</div>
          </div>
        ) : null}
        <header className="overlay header-overlay">
          <div className="header-title">Oblique Strategies</div>
        </header>

        <FooterNav
          isShuffling={isShuffling}
          onOpenAbout={handleOpenAbout}
          onShuffle={handleShuffle}
          onOpenHistory={handleOpenHistory}
        />

        <AboutModal
          isOpen={isAboutOpen}
          onClose={handleCloseModals}
          modalRef={aboutModalRef}
        />

        <HistoryModal
          isOpen={isHistoryOpen}
          onClose={handleCloseModals}
          onClearHistory={handleClearHistory}
          history={history}
          historyImages={historyImages}
          modalRef={historyModalRef}
        />
      </div>
    </div>
  );
}
