import test from "node:test";
import assert from "node:assert/strict";
import { handler as deckHandler } from "../functions/deck.js";
import { handler as drawHandler } from "../functions/deck-draw.js";

test("deck handler rejects non-POST methods", async () => {
  const response = await deckHandler({ httpMethod: "GET" });
  assert.equal(response.statusCode, 405);
  assert.deepEqual(JSON.parse(response.body), { error: "Method not allowed" });
});

test("deck-draw handler rejects non-POST methods", async () => {
  const response = await drawHandler({ httpMethod: "GET" });
  assert.equal(response.statusCode, 405);
  assert.deepEqual(JSON.parse(response.body), { error: "Method not allowed" });
});

test("deck-draw handler validates invalid JSON payload", async () => {
  const response = await drawHandler({
    httpMethod: "POST",
    body: "{not valid json}",
  });
  assert.equal(response.statusCode, 400);
  assert.deepEqual(JSON.parse(response.body), { error: "Invalid JSON" });
});

test("deck-draw handler requires deckId when redraws are disabled", async () => {
  const response = await drawHandler({
    httpMethod: "POST",
    body: JSON.stringify({ allowRedraws: false }),
  });
  assert.equal(response.statusCode, 400);
  assert.deepEqual(JSON.parse(response.body), { error: "Missing deckId" });
});
