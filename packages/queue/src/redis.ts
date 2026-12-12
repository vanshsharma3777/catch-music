import IORedis from "ioredis"

const redisUrl =
  process.env.NODE_ENV === "production"
    ? process.env.REDIS_URL
    : process.env.REDIS_URL_DEP;

if (!redisUrl) {
  throw new Error("Redis URL is missing in environment variables");
}

export const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null
})
