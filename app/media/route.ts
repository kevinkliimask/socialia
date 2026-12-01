import { lookup } from "node:dns";
import type { IncomingMessage } from "node:http";
import { Agent, get } from "node:https";
import { createBrotliDecompress, createUnzip } from "node:zlib";
import { isPublicAddress, mediaDestination } from "@/lib/instagram/media-hosts";
import { rateLimit } from "@/lib/rate-limit";
import { readCappedBytes } from "@/lib/read-capped-body";

const IMAGE_TYPES = new Set([
  "image/avif",
  "image/webp",
  "image/png",
  "image/jpeg",
  "image/gif",
]);
const IMAGE_ENCODINGS = new Map([
  ["br", createBrotliDecompress],
  ["gzip", createUnzip],
  ["deflate", createUnzip],
]);

const imageAgent = new Agent({
  keepAlive: true,
  lookup(hostname, options, done) {
    lookup(hostname, { ...options, all: true }, (error, addresses) => {
      if (
        error ||
        !addresses.length ||
        !addresses.every(({ address }) => isPublicAddress(address))
      ) {
        done(error ?? new Error("Non-public address"), "");
      } else if (options.all) {
        done(null, addresses);
      } else {
        done(null, addresses[0].address, addresses[0].family);
      }
    });
  },
});

function openImage(url: URL, signal: AbortSignal) {
  return new Promise<IncomingMessage>((resolve, reject) => {
    get(
      url,
      {
        agent: imageAgent,
        signal,
        headers: {
          Accept: [...IMAGE_TYPES].join(","),
          "Accept-Encoding": "br, gzip, deflate",
        },
      },
      resolve,
    ).on("error", reject);
  });
}

async function fetchImage(
  source: string,
  signal: AbortSignal,
): Promise<Response> {
  let destination = mediaDestination(source);
  for (let redirects = 0; ; redirects++) {
    const upstream = await openImage(destination, signal);
    const status = upstream.statusCode ?? 0;
    if (status >= 300 && status < 400) {
      upstream.destroy();
      const location = upstream.headers.location;
      if (!location || redirects === 2) throw new Error("Invalid redirect");
      destination = mediaDestination(location, destination);
      continue;
    }

    const mime = upstream.headers["content-type"]
      ?.split(";", 1)[0]
      .trim()
      .toLowerCase();
    const encoding = upstream.headers["content-encoding"]?.trim().toLowerCase();
    const decompress = encoding && IMAGE_ENCODINGS.get(encoding);
    if (
      status < 200 ||
      status >= 300 ||
      !mime ||
      !IMAGE_TYPES.has(mime) ||
      (encoding && encoding !== "identity" && !decompress)
    ) {
      upstream.destroy();
      throw new Error("Invalid image");
    }
    const bytes = await readCappedBytes(
      decompress ? upstream.compose(decompress()) : upstream,
      8_000_000,
      upstream.headers["content-length"],
    );
    return new Response(bytes, {
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "Content-Type": mime,
        "Content-Length": String(bytes.byteLength),
        "X-Content-Type-Options": "nosniff",
      },
    });
  }
}

export async function GET(request: Request) {
  const limited = await rateLimit(request, "media");
  if (limited) return limited;
  const source = new URL(request.url).searchParams.get("src");
  if (!source)
    return Response.json({ error: "Missing image source" }, { status: 400 });
  try {
    return await fetchImage(
      source,
      AbortSignal.any([request.signal, AbortSignal.timeout(6_000)]),
    );
  } catch {
    return Response.json({ error: "Image unavailable" }, { status: 400 });
  }
}
