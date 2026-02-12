import test from "node:test";
import assert from "node:assert/strict";
import { CARDS } from "../cards-data.js";

const INTENTIONALLY_BLANK_CARD_IDS = new Set([114]);

test("card ids are unique", () => {
  const ids = CARDS.map((card) => card.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("card ids are contiguous starting from 1", () => {
  const ids = CARDS.map((card) => card.id).sort((a, b) => a - b);
  const expected = Array.from({ length: ids.length }, (_, index) => index + 1);
  assert.deepEqual(ids, expected);
});

test("card bodies are non-empty except for explicitly allowed blanks", () => {
  for (const card of CARDS) {
    const body = typeof card.body === "string" ? card.body.trim() : "";
    if (body.length === 0) {
      assert.equal(
        INTENTIONALLY_BLANK_CARD_IDS.has(card.id),
        true,
        `Card ${card.id} has an unexpected blank body`
      );
    }
  }
});
