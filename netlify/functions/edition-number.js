import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const EDITION_COUNTER_KEY = "editionCounter";
const EDITION_EPOCH_KEY = "editionEpoch";

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};

const formatEpoch = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");

const ensureEditionEpoch = async () => {
  const existing = await redis.get(EDITION_EPOCH_KEY);
  if (typeof existing === "string" && existing.length) {
    return existing;
  }

  const nextEpoch = formatEpoch();
  await redis.set(EDITION_EPOCH_KEY, nextEpoch);
  return nextEpoch;
};

export const handler = async (event) => {
  const method = event?.httpMethod ?? "GET";
  if (method !== "POST" && method !== "GET") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: "Method not allowed" }),
    };
  }

  try {
    const editionEpoch = await ensureEditionEpoch();
    if (method === "GET") {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ editionEpoch }),
      };
    }

    const editionNumber = await redis.incr(EDITION_COUNTER_KEY);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ editionNumber, editionEpoch }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Failed to allocate edition number" }),
    };
  }
};
