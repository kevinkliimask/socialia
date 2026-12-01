import { expect, test } from "bun:test";
import { readCappedBytes } from "@/lib/read-capped-body";

test("reads response bodies that stay within the byte cap", async () => {
  const response = new Response("socialia");
  const bytes = await readCappedBytes(response.body, 16);
  expect(new TextDecoder().decode(bytes)).toBe("socialia");
});

test("rejects declared and streamed bodies that exceed the byte cap", async () => {
  const declared = new Response("x", {
    headers: { "Content-Length": "99" },
  });
  await expect(
    readCappedBytes(declared.body, 8, declared.headers.get("content-length")),
  ).rejects.toThrow("Response too large");

  const streamed = new Response(
    new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(6));
        controller.enqueue(new Uint8Array(6));
        controller.close();
      },
    }),
  );
  await expect(readCappedBytes(streamed.body, 8)).rejects.toThrow(
    "Response too large",
  );
});
