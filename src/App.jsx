import { useEffect, useMemo, useRef, useState } from "react";
import Scene from "./scene/Scene";
import { buildCardCanvas } from "./utils/cardCanvas";
import "./App.css";

const HISTORY_KEY = "oblique-history";
const HISTORY_IMAGE_KEY = "oblique-history-images";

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
  const [shuffleSignal, setShuffleSignal] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);
  const shuffleTimeoutRef = useRef(null);
  const aboutModalRef = useRef(null);
  const historyModalRef = useRef(null);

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
  };

  useEffect(() => {
    if (!isAboutOpen && !isHistoryOpen) return undefined;

    const modal = isAboutOpen ? aboutModalRef.current : historyModalRef.current;
    if (!modal) return undefined;

    const focusableSelector =
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusables = Array.from(modal.querySelectorAll(focusableSelector)).filter(
      (el) => !el.hasAttribute("disabled")
    );
    const firstFocusable = focusables[0];
    const lastFocusable = focusables[focusables.length - 1];

    if (firstFocusable) {
      firstFocusable.focus();
    } else {
      modal.focus();
    }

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

      if (event.key !== "Tab" || focusables.length === 0) return;

      if (event.shiftKey) {
        if (document.activeElement === firstFocusable) {
          event.preventDefault();
          lastFocusable.focus();
        }
        return;
      }

      if (document.activeElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    };

    modal.addEventListener("keydown", handleKeyDown);
    return () => {
      modal.removeEventListener("keydown", handleKeyDown);
    };
  }, [isAboutOpen, isHistoryOpen]);

  const handleCardDrawn = (card) => {
    if (!card) return;
    const bodyText = typeof card?.body === "string" ? card.body : "";
    const bulletItems = Array.isArray(card?.bullets) ? card.bullets : [];
    const cardKey = card?.id
      ? String(card.id)
      : `${bodyText}-${bulletItems.join("|")}`;
    setHistory((prev) => [
      { ...card, historyKey: cardKey },
      ...prev,
    ]);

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

  return (
    <div className={`app${isShuffling ? " is-shuffling" : ""}`}>
      <Scene
        overlayHeight={overlayHeight}
        shuffleSignal={shuffleSignal}
        isShuffling={isShuffling}
        isModalOpen={isAboutOpen || isHistoryOpen}
        onCardDrawn={handleCardDrawn}
      />

      <div className="ui">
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
              <button
                type="button"
                className="about-close"
                aria-label="Close About popup"
                onClick={handleCloseModals}
              >
                <img src="/icons/close.svg" alt="" aria-hidden="true" />
              </button>
              <div className="about-content">
                <div className="about-block about-title">
                  About Oblique Strategies Web App
                </div>
                <div className="about-block">
                  <div className="about-subheading">
                    What is Oblique Strategies?
                  </div>
                  <div className="about-body">
                    Oblique Strategies is a set of creative prompts conceived by
                    Brian Eno and Peter Schmidt, first published in 1975. Each
                    card offers a short prompt designed to break creative
                    blocks, disrupt habits, and encourage lateral thinking. Over
                    time, the deck evolved across multiple editions and became a
                    quiet influence in music, design, and other creative fields.
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-body">
                    You can read more about the history of Oblique Strategies on
                    Wikipedia:
                  </div>
                  <a
                    className="about-link"
                    href="https://en.wikipedia.org/wiki/Oblique_Strategies"
                    target="_blank"
                    rel="noreferrer"
                  >
                    https://en.wikipedia.org/wiki/Oblique_Strategies
                  </a>
                </div>
                <div className="about-block">
                  <div className="about-body">
                    You can buy the official deck (Fifth Ed., 2001) from Eno
                    Shop:
                  </div>
                  <a
                    className="about-link"
                    href="https://enoshop.co.uk/products/oblique-strategies"
                    target="_blank"
                    rel="noreferrer"
                  >
                    https://enoshop.co.uk/products/oblique-strategies
                  </a>
                </div>
                <div className="about-block">
                  <div className="about-subheading">How to use this app?</div>
                  <div className="about-body">
                    Tap or click the deck to draw a prompt. Read it, sit with
                    it, and apply it to whatever you're working on. Use it as a
                    nudge to change your perspective, make a decision, or
                    unblock a stuck idea. The value comes from interpretation:
                    There are no "correct" readings, only new directions and
                    possibilities.
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-subheading">
                    Credits and copyright disclaimer
                  </div>
                  <div className="about-body">
                    The original Oblique Strategies and all subsequent editions
                    were created by Brian Eno, Peter Schmidt, and their
                    collaborators. All rights to the original work belong to
                    the authors. This is an unofficial, non-commercial digital
                    adaptation and is not affiliated with or endorsed by the
                    original creators or rights holders.
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-subheading">Who built this app?</div>
                  <div className="about-body">
                    This app is a digital reproduction built by Iren Can
                    Kuyucu as a personal project to make Oblique Strategies more
                    accessible on the web.
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-body">
                    You can reach out to me at{" "}
                    <a
                      className="about-link"
                      href="mailto:icankuyucu@gmail.com"
                    >
                      icankuyucu@gmail.com
                    </a>
                    .
                  </div>
                </div>
                <div className="about-block">
                  <div className="about-body">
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
              <button
                type="button"
                className="about-close"
                aria-label="Close Draw History popup"
                onClick={handleCloseModals}
              >
                <img src="/icons/close.svg" alt="" aria-hidden="true" />
              </button>
              <div className="history-content">
                <div className="history-header">
                  <div className="history-title">Draw History</div>
                  <button
                    type="button"
                    className="history-clear"
                    onClick={handleClearHistory}
                  >
                    (<span className="history-clear-label">Clear</span>)
                  </button>
                </div>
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
