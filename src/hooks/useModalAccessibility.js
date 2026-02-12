import { useCallback, useEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

export default function useModalAccessibility({
  activeModal,
  setActiveModal,
  aboutModalRef,
  historyModalRef,
  uiRef,
}) {
  const pendingFocusResetRef = useRef(false);

  const requestCloseModal = useCallback(() => {
    setActiveModal(null);
    pendingFocusResetRef.current = true;
    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement) {
      activeElement.blur();
    }
  }, [setActiveModal]);

  useEffect(() => {
    if (!activeModal) return undefined;

    const modal =
      activeModal === "about" ? aboutModalRef.current : historyModalRef.current;
    if (!modal) return undefined;

    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement && !modal.contains(activeElement)) {
      activeElement.blur();
    }

    const getFocusables = () =>
      Array.from(modal.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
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
        requestCloseModal();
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
      const focusedElement = document.activeElement;
      const isInModal = modal.contains(focusedElement);

      if (event.shiftKey) {
        if (!isInModal || focusedElement === firstFocusable) {
          event.preventDefault();
          lastFocusable.focus();
        }
        return;
      }

      if (!isInModal || focusedElement === lastFocusable) {
        event.preventDefault();
        firstFocusable.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [aboutModalRef, activeModal, historyModalRef, requestCloseModal]);

  useEffect(() => {
    if (activeModal || !pendingFocusResetRef.current) {
      return undefined;
    }

    const uiRoot = uiRef.current;
    if (!uiRoot) return undefined;

    const teardown = () => {
      pendingFocusResetRef.current = false;
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("pointerdown", handlePointerDown, true);
    };

    const handleKeyDown = (event) => {
      if (event.key !== "Tab") return;
      const focusables = Array.from(
        uiRoot.querySelectorAll(FOCUSABLE_SELECTOR)
      ).filter((el) => !el.hasAttribute("disabled"));
      if (focusables.length) {
        event.preventDefault();
        focusables[0].focus();
      }
      teardown();
    };

    const handlePointerDown = () => {
      teardown();
    };

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("pointerdown", handlePointerDown, true);
    return teardown;
  }, [activeModal, uiRef]);

  return { requestCloseModal };
}
