import test from "node:test";
import assert from "node:assert/strict";
import { CARDS } from "../cards-data.js";
import { drawRandomCard, getCardById, shuffledIds } from "../cards-logic.js";

test("getCardById returns the matching card", () => {
  const card = getCardById(13);
  assert.ok(card);
  assert.equal(card.id, 13);
  assert.equal(card.body, "Bridges");
  assert.deepEqual(card.bullets, ["build", "burn"]);
});

test("getCardById returns null for unknown id", () => {
  assert.equal(getCardById(-1), null);
  assert.equal(getCardById(9999), null);
});

test("shuffledIds returns a full unique permutation of card ids", () => {
  const ids = shuffledIds();
  const expectedIds = CARDS.map((card) => card.id);
  const uniqueIds = new Set(ids);

  assert.equal(ids.length, expectedIds.length);
  assert.equal(uniqueIds.size, expectedIds.length);
  assert.deepEqual([...uniqueIds].sort((a, b) => a - b), expectedIds);
});

test("drawRandomCard always returns a card from the deck", () => {
  const validIds = new Set(CARDS.map((card) => card.id));

  for (let i = 0; i < 100; i += 1) {
    const card = drawRandomCard();
    assert.ok(card);
    assert.equal(validIds.has(card.id), true);
  }
});
