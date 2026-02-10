import { useEffect, useState } from "react";
import { buildCardCanvas } from "../utils/cardCanvas";

const HISTORY_KEY = "oblique-history";
const HISTORY_IMAGE_KEY = "oblique-history-images";

export default function useHistoryStore() {
  const [history, setHistory] = useState([]);
  const [historyImages, setHistoryImages] = useState({});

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

  const clearHistory = () => {
    setHistory([]);
    setHistoryImages({});
  };

  return {
    history,
    historyImages,
    handleCardDrawn,
    clearHistory,
  };
}
