import { expect, test } from "bun:test";
import { GET } from "@/app/media/route";
import { rateLimit } from "@/lib/rate-limit";

test("the image proxy enforces its own quota before fetching upstream", async () => {
  const request = new Request("http://localhost/media");
  for (let i = 0; i < 240; i++) {
    expect((await GET(request)).status).toBe(400);
  }
  const limited = await GET(request);
  expect(limited.status).toBe(429);
  expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
  expect(await rateLimit(request, "profile")).toBeUndefined();
});
