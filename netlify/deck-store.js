import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import { getCardById, shuffledIds } from "./cards-logic.js";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const DECK_TTL_SECONDS = 60 * 60 * 24 * 7;

const deckKey = (deckId) => `deck:${deckId}`;

const createDeck = async () => {
  const deckId = randomUUID();
  const ids = shuffledIds();
  const [firstId, ...remaining] = ids;

  if (remaining.length) {
    await redis.rpush(deckKey(deckId), ...remaining);
  }
  await redis.expire(deckKey(deckId), DECK_TTL_SECONDS);

  const card = getCardById(firstId);
  return { deckId, card };
};

const drawFromDeck = async (deckId) => {
  const rawId = await redis.lpop(deckKey(deckId));
  if (!rawId) {
    return { exhausted: true };
  }

  const id = Number(rawId);
  const card = getCardById(id);
  if (!card) {
    return { exhausted: true };
  }

  return { card };
};

export { createDeck, drawFromDeck };
