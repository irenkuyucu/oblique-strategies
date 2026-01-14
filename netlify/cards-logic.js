import { CARDS } from "./cards-data.js";

const cardsById = new Map(CARDS.map((card) => [card.id, card]));

const getCardById = (id) => cardsById.get(id) ?? null;

const drawRandomCard = () => {
  if (!CARDS.length) return null;
  const index = Math.floor(Math.random() * CARDS.length);
  return CARDS[index];
};

const shuffledIds = () => {
  const ids = CARDS.map((card) => card.id);
  for (let i = ids.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
};

export { drawRandomCard, getCardById, shuffledIds };
