import { RESOLUTIONS, type RenderSettings } from "@/lib/schemas/settings";

async function verifyBlob(blob: Blob, width: number, height: number) {
  const header = new Uint8Array(await blob.slice(0, 24).arrayBuffer());
  const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
  const isPng = pngSignature.every((byte, index) => header[index] === byte);
  const isIhdr = new TextDecoder().decode(header.slice(12, 16)) === "IHDR";
  if (!isPng || !isIhdr || header.byteLength < 24) {
    throw new Error("The browser did not create a valid PNG.");
  }
  const view = new DataView(header.buffer);
  const actualWidth = view.getUint32(16);
  const actualHeight = view.getUint32(20);
  if (actualWidth !== width || actualHeight !== height) {
    throw new Error(
      `The browser created ${actualWidth}×${actualHeight}, not ${width}×${height}.`,
    );
  }
}

export async function downloadStory(
  canvas: HTMLElement,
  username: string,
  { resolution, theme }: Pick<RenderSettings, "resolution" | "theme">,
) {
  const target = RESOLUTIONS[resolution];
  try {
    const [{ domToBlob }] = await Promise.all([
      import("modern-screenshot"),
      document.fonts.ready,
    ]);
    const blob = await domToBlob(canvas, {
      width: RESOLUTIONS.standard.width,
      height: RESOLUTIONS.standard.height,
      scale: target.scale,
      backgroundColor: null,
    });
    await verifyBlob(blob, target.width, target.height);
    const url = URL.createObjectURL(blob);
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = `socialia-${username}-${theme}-${target.width}x${target.height}.png`;
      document.body.append(link);
      link.click();
      link.remove();
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    }
  } catch (error) {
    if (resolution !== "standard") {
      const lower = resolution === "ultra" ? "High or Standard" : "Standard";
      throw new Error(
        `This browser may not have enough memory for ${target.width}×${target.height}. Try ${lower} resolution.`,
        { cause: error },
      );
    }
    throw error;
  }
}
