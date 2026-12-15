
const allowedOrigins = [
  "http://localhost:3002",
  "http://localhost:3001",
  process.env.JIO_SAVAAN_WORKER,
].filter(Boolean);

export function getCorsHeaders(request) {
  const origin = request.headers.get("origin");

  const headers = {
    "Access-Control-Allow-Methods":
      "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };

  if (allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }

  return headers;
}
