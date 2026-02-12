import { useEffect, useRef, useState } from "react";
import Scene from "./scene/Scene";
import AboutModal from "./components/AboutModal";
import FooterNav from "./components/FooterNav";
import HistoryModal from "./components/HistoryModal";
import useHistoryStore from "./hooks/useHistoryStore";
import useIntroCopyAnimation from "./hooks/useIntroCopyAnimation";
import useModalAccessibility from "./hooks/useModalAccessibility";
import { useEditionNumber } from "./utils/useEditionNumber";
import "./App.css";

const INTRO_SEEN_KEY = "oblique-intro-seen";

export default function App() {
  // const [allowRedraws, setAllowRedraws] = useState(false);
  const overlayHeight = 80;
  const [activeModal, setActiveModal] = useState(null);
  const [introState, setIntroState] = useState("intro");
  const [introPhase, setIntroPhase] = useState("closed");
  const { editionNumber } = useEditionNumber();
  const [shuffleSignal, setShuffleSignal] = useState(0);
  const [isShuffling, setIsShuffling] = useState(false);

  const introSeenRef = useRef(false);
  const shuffleTimeoutRef = useRef(null);
  const aboutModalRef = useRef(null);
  const historyModalRef = useRef(null);
  const uiRef = useRef(null);

  const { history, historyImages, handleCardDrawn, clearHistory } =
    useHistoryStore();

  const { introCopyTop, introCopyEase, handleBoxTopY } = useIntroCopyAnimation({
    introState,
    introPhase,
    overlayHeight,
  });

  const { requestCloseModal } = useModalAccessibility({
    activeModal,
    setActiveModal,
    aboutModalRef,
    historyModalRef,
    uiRef,
  });

  useEffect(() => {
    return () => {
      if (shuffleTimeoutRef.current) {
        clearTimeout(shuffleTimeoutRef.current);
      }
    };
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
    setActiveModal("about");
  };

  const handleOpenHistory = () => {
    setActiveModal("history");
  };

  const isAboutOpen = activeModal === "about";
  const isHistoryOpen = activeModal === "history";

  return (
    <div className={`app${isShuffling ? " is-shuffling" : ""}`}>
      <Scene
        overlayHeight={overlayHeight}
        shuffleSignal={shuffleSignal}
        isShuffling={isShuffling}
        isModalOpen={activeModal !== null}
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
          onClose={requestCloseModal}
          modalRef={aboutModalRef}
        />

        <HistoryModal
          isOpen={isHistoryOpen}
          onClose={requestCloseModal}
          onClearHistory={clearHistory}
          history={history}
          historyImages={historyImages}
          modalRef={historyModalRef}
        />
      </div>
    </div>
  );
}
