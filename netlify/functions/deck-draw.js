import { drawRandomCard } from "../cards-logic.js";
import { drawFromDeck } from "../deck-store.js";

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

export const handler = async (event) => {
  if (event?.httpMethod && event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  let body = {};
  if (event?.body) {
    try {
      body = JSON.parse(event.body);
    } catch (error) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Invalid JSON" }),
      };
    }
  }

  const { deckId, allowRedraws } = body;

  try {
    if (allowRedraws) {
      const card = drawRandomCard();
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ card }),
      };
    }

    if (!deckId) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: "Missing deckId" }),
      };
    }

    const payload = await drawFromDeck(deckId);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(payload),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Failed to draw card" }),
    };
  }
};
