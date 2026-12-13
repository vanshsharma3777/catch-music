import IORedis from "ioredis";

let redis: IORedis | null = null;

export function getRedis(): IORedis {
  if (redis) return redis;

 const redisUrl =
  process.env.NODE_ENV === "production"
    ? process.env.REDIS_URL
    : process.env.REDIS_URL_DEP;

  if (!redisUrl) {
    throw new Error("REDIS_URL is not defined");
  }

  redis = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
  });

  return redis;
}

export { redis };
