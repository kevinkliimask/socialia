import { isIP } from "node:net";
import { RateLimiterMemory, RateLimiterRes } from "rate-limiter-flexible";

const limits = {
  profile: new RateLimiterMemory({ points: 10, duration: 60 }),
  media: new RateLimiterMemory({ points: 240, duration: 60 }),
};

export async function rateLimit(
  request: Request,
  resource: keyof typeof limits,
) {
  const trustedHeader =
    process.env.VERCEL === "1"
      ? "x-vercel-forwarded-for"
      : process.env.RATE_LIMIT_IP_HEADER;
  const address = trustedHeader && request.headers.get(trustedHeader);
  const key = address && isIP(address) ? address : "shared";
  try {
    await limits[resource].consume(key);
  } catch (error) {
    if (!(error instanceof RateLimiterRes)) throw error;
    return Response.json(
      { message: "Too many requests. Try again in a minute." },
      {
        status: 429,
        headers: {
          "Retry-After": String(
            Math.max(1, Math.ceil(error.msBeforeNext / 1000)),
          ),
          "Cache-Control": "no-store",
        },
      },
    );
  }
}
