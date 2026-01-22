import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const headers = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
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
    const editionNumber = await redis.incr("editionCounter");
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ editionNumber }),
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Failed to allocate edition number" }),
    };
  }
};
