import { useCallback, useEffect, useRef, useState } from "react";
import {
  CARD_TEXTURE_SETTINGS,
  preloadCardTexture,
} from "../utils/cardTextureCache";

const createDeck = async () => {
  const response = await fetch("/api/deck", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Failed to create deck (${response.status})`);
  }
  return response.json();
};

const drawDeckCard = async ({ deckId, allowRedraws }) => {
  const response = await fetch("/api/deck/draw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify({ deckId, allowRedraws }),
  });
  if (!response.ok) {
    throw new Error(`Failed to draw card (${response.status})`);
  }
  return response.json();
};

const primeTexture = (card) => {
  const bodyText = typeof card?.body === "string" ? card.body : "";
  const bulletItems = Array.isArray(card?.bullets) ? card.bullets : [];
  preloadCardTexture({
    bodyText,
    bulletItems,
    ...CARD_TEXTURE_SETTINGS,
  });
};

export default function useDeckSession({ onCardDrawn, shuffleSignal = 0 }) {
  const [mode, setMode] = useState("idle");
  const [currentCard, setCurrentCard] = useState(null);
  const [deckId, setDeckId] = useState(null);
  const drawingRef = useRef(false);
  const prefetchedRef = useRef(null);
  const prefetchingRef = useRef(false);
  const prefetchEpochRef = useRef(0);
  const lastShuffleRef = useRef(0);

  const clearPrefetch = useCallback(() => {
    prefetchedRef.current = null;
    prefetchingRef.current = false;
  }, []);

  const presentCard = useCallback(
    (card, { trackDraw = false } = {}) => {
      if (!card) return;
      setCurrentCard(card);
      setMode("presented");
      if (trackDraw) {
        onCardDrawn?.(card);
      }
    },
    [onCardDrawn]
  );

  const hideCard = useCallback(() => {
    setMode("idle");
  }, []);

  const drawCard = useCallback(async () => {
    if (drawingRef.current) return;
    drawingRef.current = true;
    prefetchEpochRef.current += 1;

    try {
      const prefetched = prefetchedRef.current;
      if (prefetched?.card) {
        prefetchedRef.current = null;
        if (prefetched.deckId && prefetched.deckId !== deckId) {
          setDeckId(prefetched.deckId);
        }
        presentCard(prefetched.card, { trackDraw: true });
        return;
      }

      if (!deckId) {
        const payload = await createDeck();
        if (!payload.card) return;
        setDeckId(payload.deckId);
        presentCard(payload.card, { trackDraw: true });
        return;
      }

      let payload = await drawDeckCard({ deckId, allowRedraws: false });
      if (payload.exhausted) {
        payload = await createDeck();
        setDeckId(payload.deckId);
      }
      if (!payload.card) return;
      presentCard(payload.card, { trackDraw: true });
    } catch (error) {
      console.error("Failed to draw card", error);
    } finally {
      drawingRef.current = false;
    }
  }, [deckId, presentCard]);

  const prefetchNext = useCallback(async () => {
    if (prefetchingRef.current) return;
    if (prefetchedRef.current) return;
    prefetchingRef.current = true;
    const requestEpoch = prefetchEpochRef.current;

    try {
      let activeDeckId = deckId;
      if (!activeDeckId) {
        const payload = await createDeck();
        if (!payload.card) return;
        if (prefetchEpochRef.current !== requestEpoch) return;
        activeDeckId = payload.deckId;
        setDeckId(activeDeckId);
        primeTexture(payload.card);
        prefetchedRef.current = {
          card: payload.card,
          deckId: activeDeckId,
          allowRedraws: false,
        };
        return;
      }

      let payload = await drawDeckCard({
        deckId: activeDeckId,
        allowRedraws: false,
      });
      if (prefetchEpochRef.current !== requestEpoch) return;
      if (payload.exhausted) {
        payload = await createDeck();
        if (!payload.card) return;
        if (prefetchEpochRef.current !== requestEpoch) return;
        activeDeckId = payload.deckId;
        setDeckId(activeDeckId);
      }
      if (!payload.card) return;
      primeTexture(payload.card);
      prefetchedRef.current = {
        card: payload.card,
        deckId: activeDeckId,
        allowRedraws: false,
      };
    } catch (error) {
      console.error("Failed to prefetch card", error);
    } finally {
      prefetchingRef.current = false;
    }
  }, [deckId]);

  useEffect(() => {
    clearPrefetch();
    void prefetchNext();
  }, [clearPrefetch, prefetchNext]);

  useEffect(() => {
    if (!shuffleSignal || shuffleSignal === lastShuffleRef.current) return;
    lastShuffleRef.current = shuffleSignal;
    drawingRef.current = false;
    prefetchEpochRef.current += 1;
    clearPrefetch();
    setDeckId(null);
    setCurrentCard(null);
    setMode("idle");
    void prefetchNext();
  }, [shuffleSignal, clearPrefetch, prefetchNext]);

  useEffect(() => {
    if (mode === "presented") {
      void prefetchNext();
    }
  }, [mode, prefetchNext]);

  useEffect(() => {
    if (mode === "idle" && !currentCard) {
      void prefetchNext();
    }
  }, [currentCard, mode, prefetchNext]);

  return {
    mode,
    currentCard,
    drawCard,
    hideCard,
    presentCard,
  };
}
