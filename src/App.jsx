import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Scene from "./scene/Scene";
import { buildCardCanvas } from "./utils/cardCanvas";
import { useEditionNumber } from "./utils/useEditionNumber";
import "./App.css";

const HISTORY_KEY = "oblique-history";
const HISTORY_IMAGE_KEY = "oblique-history-images";
const INTRO_SEEN_KEY = "oblique-intro-seen";
const INTRO_COPY_EASE_DURATION = 0.8;
const easeOutSine = (t) => Math.sin((t * Math.PI) / 2);

function HistoryCard({ card }) {
  const imageSrc = useMemo(() => card?.imageSrc || "", [card?.imageSrc]);

  return (
    <div className="history-card">
      <img
        className="history-card-image"
        src={imageSrc}
        alt={card?.body || "Drawn card"}
      />
    </div>
  );
}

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

        <footer className="overlay footer-overlay">
          <div className="footer-left">© 1975 Brian Eno / Peter Schmidt</div>
          <div className="footer-links" aria-label="Footer links">
            <button
              type="button"
              className="footer-link"
              onClick={handleOpenAbout}
              disabled={isShuffling}
            >
              <span className="footer-link-label">About</span>
            </button>
            <button
              type="button"
              className={`footer-link footer-link--shuffle${
                isShuffling ? " is-shuffling" : ""
              }`}
              onClick={handleShuffle}
              disabled={isShuffling}
            >
              <span className="footer-link-label">
                {isShuffling ? "Shuffling..." : "Shuffle Deck"}
              </span>
            </button>
            <button
              type="button"
              className="footer-link"
              disabled={isShuffling}
              onClick={handleOpenHistory}
            >
              <span className="footer-link-label">History</span>
            </button>
          </div>
        </footer>

        {isAboutOpen ? (
          <div
            className="about-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={handleCloseModals}
          >
            <div
              className="about-modal"
              onClick={(event) => event.stopPropagation()}
              ref={aboutModalRef}
              tabIndex={-1}
            >
              <div className="modal-header">
                <div className="about-title">About Oblique Strategies</div>
                <button
                  type="button"
                  className="about-close"
                  aria-label="Close About popup"
                  onClick={handleCloseModals}
                >
                  <img src="/icons/close.svg" alt="" aria-hidden="true" />
                </button>
              </div>
              <div className="about-content">
                <div className="about-block">
                  <div className="about-subheading">
                    What is Oblique Strategies?
                  </div>
                  <div className="about-body">
                    Oblique Strategies is a set of creative prompts conceived by
                    Brian Eno and Peter Schmidt, first published in 1975. Each
                    card offers a brief, often cryptic instruction meant to jolt
                    you out of habitual thinking. The deck has been a quiet
                    companion to musicians, writers, designers, and others for
                    decades, helping them find unexpected paths forward in
                    creative pursuits.
                    <br />
                    <br />
                    Curious? Read more about the history of Oblique Strategies
                    on Wikipedia:
                    <br />
                    <a
                      className="about-link"
                      href="https://en.wikipedia.org/wiki/Oblique_Strategies"
                      target="_blank"
                      rel="noreferrer"
                    >
                      https://en.wikipedia.org/wiki/Oblique_Strategies
                    </a>
                    <br />
                    <br />
                    Want a real deck? You can buy the official Fifth Edition
                    here:
                    <br />
                    <a
                      className="about-link"
                      href="https://enoshop.co.uk/products/oblique-strategies"
                      target="_blank"
                      rel="noreferrer"
                    >
                      https://enoshop.co.uk/products/oblique-strategies
                    </a>
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-subheading">How to use this app?</div>
                  <div className="about-body">
                    Tap or click the deck to reveal a prompt. Sit with it for a
                    moment, and see how it might apply to what you're working
                    on. Use it as a nudge to shift your perspective, make a
                    choice, or get unstuck. If it doesn't spark anything, draw
                    again. There are no "correct" readings, only new directions
                    and possibilities.
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-subheading">
                    Credits and copyright
                  </div>
                  <div className="about-body">
                    All credit for the original Oblique Strategies and
                    subsequent editions goes to Brian Eno and Peter Schmidt.
                    This is an unofficial, non-commercial digital adaptation of
                    the First Edition and is not affiliated with or endorsed by
                    the original creators or rights holders.
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-subheading">Who built this app?</div>
                  <div className="about-body">
                    This app was built by Iren Can Kuyucu as a small passion
                    project. I came across the strategies a while back, and
                    wanted a simple, beautiful way to carry them with me.
                    <br />
                    <br />
                    Questions, thoughts, or just want to say hi? You can reach
                    me at{" "}
                    <a
                      className="about-link"
                      href="mailto:icankuyucu@gmail.com"
                    >
                      icankuyucu@gmail.com
                    </a>
                    .
                    <br />
                    <br />
                    Made with love in Istanbul, January 2026.
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {isHistoryOpen ? (
          <div
            className="about-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={handleCloseModals}
          >
            <div
              className="history-modal"
              onClick={(event) => event.stopPropagation()}
              ref={historyModalRef}
              tabIndex={-1}
            >
              <div className="modal-header">
                <div className="modal-header-left">
                  <div className="history-title">Draw History</div>
                  <button
                    type="button"
                    className="history-clear"
                    onClick={handleClearHistory}
                  >
                    (<span className="history-clear-label">Clear</span>)
                  </button>
                </div>
                <button
                  type="button"
                  className="about-close"
                  aria-label="Close Draw History popup"
                  onClick={handleCloseModals}
                >
                  <img src="/icons/close.svg" alt="" aria-hidden="true" />
                </button>
              </div>
              <div className="history-content">
                <div className="history-grid">
                  {history.length ? (
                    history.map((card, index) => (
                      <HistoryCard
                        card={{
                          ...card,
                          imageSrc:
                            historyImages[card.historyKey] ||
                            historyImages[String(card.id)] ||
                            "",
                        }}
                        key={`${card.historyKey || card.id}-${index}`}
                      />
                    ))
                  ) : (
                    <div className="history-empty about-body">
                      No cards to show. Your history will appear here after you
                      draw a card.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
