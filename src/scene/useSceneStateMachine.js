import { useCallback } from "react";

export default function useSceneStateMachine({
  introState,
  introPhase,
  setIntroState,
  setIntroPhase,
  isShuffling,
  isModalOpen,
  mode,
  drawCard,
  onHideCard,
  onShowIntroCard,
}) {
  const handleLidPointerDown = useCallback(() => {
    if (introState !== "intro") return;
    if (introPhase !== "closed") return;
    setIntroPhase("opening");
  }, [introPhase, introState, setIntroPhase]);

  const handleLidOpened = useCallback(() => {
    if (introPhase !== "opening") return;
    setIntroPhase("sliding");
  }, [introPhase, setIntroPhase]);

  const handleLidSlid = useCallback(() => {
    if (introPhase !== "sliding") return;
    setIntroPhase("card");
    onShowIntroCard?.();
  }, [introPhase, onShowIntroCard, setIntroPhase]);

  const handlePrimaryAction = useCallback(() => {
    if (isShuffling || isModalOpen) return;
    if (introState === "intro") {
      if (introPhase !== "card") return;
      if (mode === "presented") {
        onHideCard?.();
        return;
      }
      setIntroState("main");
      void drawCard();
      return;
    }
    if (mode === "presented") {
      onHideCard?.();
      return;
    }
    void drawCard();
  }, [
    drawCard,
    introPhase,
    introState,
    isModalOpen,
    isShuffling,
    mode,
    onHideCard,
    setIntroState,
  ]);

  return {
    handleLidPointerDown,
    handleLidOpened,
    handleLidSlid,
    handlePrimaryAction,
  };
}
