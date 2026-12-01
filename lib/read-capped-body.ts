import { Buffer } from "node:buffer";
import type { Readable } from "node:stream";

export async function readCappedBytes(
  body: ReadableStream<Uint8Array> | Readable | null,
  maxBytes: number,
  contentLength?: string | null,
): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(contentLength) > maxBytes) {
    if (body && "destroy" in body) body.destroy();
    else await body?.cancel();
    throw new Error("Response too large");
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of body ?? []) {
    total += chunk.byteLength;
    if (total > maxBytes) throw new Error("Response too large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, total);
}
