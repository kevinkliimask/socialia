import { expect, type Locator, type Page, test } from "@playwright/test";

const themeFonts = {
  win98: /^"?MS Sans Serif/i,
  winxp: /^Tahoma/i,
  win7: /^"?Segoe UI/i,
};
const enabledThemes = [
  ...new Set(
    (process.env.ENABLED_WINDOWS_STYLES ?? "win98")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  ),
] as (keyof typeof themeFonts)[];

function artwork(page: Page, handle = "aero.archive") {
  return page.getByRole("img", {
    name: `Retro Instagram profile artwork for ${handle}`,
    exact: true,
  });
}

function bounds(locator: Locator) {
  return locator.evaluate((element) => {
    const { top, bottom, left, right, width, height } =
      element.getBoundingClientRect();
    return { top, bottom, left, right, width, height };
  });
}

function testClientIp(
  testInfo: { project: { name: string }; workerIndex: number },
  slot: number,
) {
  const browser = testInfo.project.name === "webkit" ? 100 : 0;
  return `198.51.100.${browser + slot + testInfo.workerIndex}`;
}

async function importProfile(
  page: Page,
  handle = "aero.archive",
  clientIp = "198.51.100.10",
) {
  await page.setExtraHTTPHeaders({ "x-test-client-ip": clientIp });
  const field = page.getByRole("textbox", { name: "Instagram profile" });
  await field.fill(handle);
  await field.press("Enter");
  await expect(artwork(page, handle)).toBeVisible();
  await expect(page.getByRole("status")).toBeEmpty();
}

test("recovers from invalid and private profiles and imports a profile URL", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Instagram profile" });
  await expect(field).toHaveAccessibleDescription(/public profiles only/i);
  await field.fill("private.demo");
  await field.press("Enter");
  await expect(page.getByRole("status")).toContainText(/private/i);
  await expect(artwork(page)).toBeVisible();

  await field.fill("not a handle");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(field).toHaveAccessibleDescription(/username/i);
  await expect(page.getByText(/that profile is private/i)).toHaveCount(0);

  await field.fill("https://www.instagram.com/noname.demo/");
  await field.press("Enter");
  const imported = artwork(page, "noname.demo");
  await expect(imported).toBeVisible();
  await expect(imported).toHaveAccessibleDescription(
    /48 posts.*followers.*following/i,
  );
  await expect(imported.getByText("noname.demo", { exact: true })).toHaveCount(
    1,
  );
  await expect(imported.getByText("Aero Archive", { exact: true })).toHaveCount(
    0,
  );
  expect(await context.cookies()).toEqual([]);
});

test("keeps the previous preview when a handle is unavailable in mock mode", async ({
  page,
}, testInfo) => {
  await page.setExtraHTTPHeaders({
    "x-test-client-ip": `203.0.113.${testInfo.workerIndex + 1}`,
  });
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Instagram profile" });
  await field.fill("few.demo");
  await field.press("Enter");
  await expect(artwork(page, "few.demo")).toBeVisible();

  await field.fill("unknown_handle");
  await field.press("Enter");
  await expect(page.getByRole("status")).toContainText(
    "Mock mode only imports demo profiles. Try @aero.archive.",
  );
  await expect(artwork(page, "few.demo")).toBeVisible();

  await field.fill("@Aero.Archive");
  await field.press("Enter");
  await expect(artwork(page)).toBeVisible();
  await expect(page.getByRole("status")).toBeEmpty();
});

test("enforces the profile quota and keeps the preview available", async ({
  page,
}, testInfo) => {
  const headers = { "x-test-client-ip": `192.0.2.${testInfo.workerIndex + 1}` };
  await page.setExtraHTTPHeaders(headers);
  for (let i = 0; i < 10; i++) {
    expect((await page.request.get("/api/profile", { headers })).status()).toBe(
      400,
    );
  }
  const limited = await page.request.get("/api/profile", { headers });
  expect(limited.status()).toBe(429);
  expect(Number(limited.headers()["retry-after"])).toBeGreaterThan(0);
  expect(limited.headers()["cache-control"]).toContain("no-store");
  await page.goto("/");
  await page
    .getByRole("textbox", { name: "Instagram profile" })
    .fill("aero.archive");
  await page.getByRole("button", { name: "Import", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Too many profile imports",
  );
  await expect(artwork(page)).toBeVisible();
});

test("offers the configured Windows styles and previews the selected background", async ({
  page,
}) => {
  await page.goto("/");
  const picker = page.getByRole("combobox", { name: "Windows style" });
  const preview = artwork(page);
  if (enabledThemes.length === 1) {
    await expect(picker).toHaveCount(0);
    await expect(preview).toHaveCSS(
      "font-family",
      themeFonts[enabledThemes[0]],
    );
  } else {
    expect(
      await picker
        .locator("option")
        .evaluateAll((options) =>
          options.map((option) => (option as HTMLOptionElement).value),
        ),
    ).toEqual(enabledThemes);
    for (const theme of enabledThemes) {
      await picker.selectOption(theme);
      await expect(preview).toHaveCSS("font-family", themeFonts[theme]);
    }
  }
  const gradient = page.getByRole("checkbox", { name: "Gradient background" });
  await expect(gradient).not.toBeChecked();
  await page.getByRole("radio", { name: "Rose" }).check();
  await expect(preview).toHaveCSS("background-image", "none");
  await gradient.check();
  await expect(preview).toHaveCSS("background-image", /gradient\(/);
  await page.getByRole("radio", { name: "Transparent" }).check();
  await expect(gradient).toBeDisabled();
  await expect(preview).toHaveCSS("background-image", "none");
});

test("fills three grid rows and peeks the top third of a fourth", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.goto("/");
  const posts = artwork(page).locator('img[src*="/demo/post-"]');
  await expect(posts).toHaveCount(12);
  const [first, third, fourth, ninth, tenth] = await Promise.all([
    bounds(posts.first()),
    bounds(posts.nth(2)),
    bounds(posts.nth(3)),
    bounds(posts.nth(8)),
    bounds(posts.nth(9)),
  ]);
  expect(third.top).toBeCloseTo(first.top, 0);
  expect(fourth.top).toBeGreaterThan(first.top);
  expect(tenth.top).toBeGreaterThan(ninth.top);
  await expect(posts.nth(8)).toBeInViewport({ ratio: 0.98 });
  async function fourthRowPeek(post: Locator) {
    return post.evaluate((image) => {
      const tile = image.getBoundingClientRect();
      // Skip the tile itself (it also clips); the grid frame is further up.
      let clip: HTMLElement | null = image.parentElement?.parentElement ?? null;
      while (clip && getComputedStyle(clip).overflow !== "hidden") {
        clip = clip.parentElement;
      }
      const frame = (clip ?? image).getBoundingClientRect();
      const visible =
        Math.min(tile.bottom, frame.bottom) - Math.max(tile.top, frame.top);
      return Math.max(0, visible) / tile.height;
    });
  }
  const visibleFourth = await fourthRowPeek(posts.nth(9));
  expect(visibleFourth).toBeGreaterThan(0.25);
  expect(visibleFourth).toBeLessThan(0.45);

  const field = page.getByRole("textbox", { name: "Instagram profile" });
  await field.fill("dense.demo");
  await field.press("Enter");
  const dense = artwork(page, "dense.demo").locator('img[src*="/demo/post-"]');
  await expect(dense).toHaveCount(12);
  expect((await bounds(dense.first())).top).toBeGreaterThan(first.top);
  await expect(dense.nth(8)).toBeInViewport({ ratio: 0.98 });
  const densePeek = await fourthRowPeek(dense.nth(9));
  expect(densePeek).toBeGreaterThan(0.25);
  expect(densePeek).toBeLessThan(0.45);
});

test("keeps empty, short, long and crowded profiles inside the window", async ({
  page,
}, testInfo) => {
  await page.setExtraHTTPHeaders({
    "x-test-client-ip": `198.51.100.${testInfo.project.name === "webkit" ? 2 : 1}`,
  });
  await page.setViewportSize({ width: 1280, height: 1400 });
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Instagram profile" });
  async function load(handle: string) {
    await field.fill(handle);
    await field.press("Enter");
    const preview = artwork(page, handle);
    await expect(preview).toBeVisible();
    return preview;
  }
  const windowRatio = (preview: Locator) =>
    preview.evaluate((canvas) => {
      const { width, height } = (
        canvas.lastElementChild as HTMLElement
      ).getBoundingClientRect();
      return width / height;
    });
  const firstPostTop = async (preview: Locator) =>
    (await bounds(preview.locator('img[src*="/demo/post-"]').first())).top;
  const defaultTop = await firstPostTop(artwork(page));

  const empty = await load("empty.demo");
  await expect(empty.getByText("No posts yet", { exact: true })).toBeVisible();
  await expect(empty.locator('img[src*="/demo/post-"]')).toHaveCount(0);

  const few = await load("few.demo");
  await expect(few.locator('img[src*="/demo/post-"]')).toHaveCount(2);
  expect(await firstPostTop(few)).toBeCloseTo(defaultTop, 0);

  const crowded = await load("highlights.demo");
  const covers = crowded.locator('img[src*="/demo/highlight-"]');
  await expect(covers).toHaveCount(8);
  const [firstCover, lastCover, frame] = await Promise.all([
    bounds(covers.first()),
    bounds(covers.last()),
    crowded.evaluate((canvas) =>
      (canvas.lastElementChild as HTMLElement).getBoundingClientRect().toJSON(),
    ),
  ]);
  expect(lastCover.width).toBeCloseTo(firstCover.width, 1);
  expect(lastCover.left).toBeGreaterThan(frame.right);

  const long = await load("long.demo");
  await expect(long.getByText("they/them", { exact: true })).toBeVisible();
  expect(await windowRatio(long)).toBeCloseTo(1206 / 2622, 2);
});

test("draws accented artwork text with the Windows 98 bitmap fonts", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium reports drawn fonts.");
  await page.setExtraHTTPHeaders({ "x-test-client-ip": "198.51.100.3" });
  await page.goto("/");
  const field = page.getByRole("textbox", { name: "Instagram profile" });
  await field.fill("intl.demo");
  await field.press("Enter");
  const preview = artwork(page, "intl.demo");
  await expect(preview.getByText("Ülle Õunapuu-Šimkūnaitė")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const texts = await preview.evaluate((canvas) => {
    const found: string[] = [];
    for (const element of canvas.querySelectorAll("*")) {
      const text = [...element.childNodes]
        .filter((node) => node.nodeType === Node.TEXT_NODE)
        .map((node) => node.textContent ?? "")
        .join("")
        .trim();
      if (!text) continue;
      element.setAttribute("data-font-probe", String(found.length));
      found.push(text);
    }
    return found;
  });
  expect(texts).toContain("Ålborg");
  const session = await page.context().newCDPSession(page);
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  const { root } = await session.send("DOM.getDocument", { depth: -1 });
  const fallbacks: string[] = [];
  for (const [index, text] of texts.entries()) {
    const { nodeId } = await session.send("DOM.querySelector", {
      nodeId: root.nodeId,
      selector: `[data-font-probe="${index}"]`,
    });
    const { fonts } = await session.send("CSS.getPlatformFontsForNode", {
      nodeId,
    });
    for (const { familyName } of fonts) {
      if (!/^MS Sans Serif( 10| 12)?$/.test(familyName)) {
        fallbacks.push(`${text}: ${familyName}`);
      }
    }
  }
  expect(fallbacks).toEqual([]);
});

test("keeps the footer at the bottom of short pages", async ({ page }) => {
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/credits");
    const footer = await bounds(page.getByRole("contentinfo"));
    expect(footer.bottom).toBeCloseTo(height, 0);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBe(height);
  }
});

test("centers the home card on tall desktops", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/");
  const card = await bounds(
    page.getByRole("region", { name: "Retro profile image generator" }),
  );
  const footer = await bounds(page.getByRole("contentinfo"));
  const cardMid = (card.top + card.bottom) / 2;
  const mainMid = footer.top / 2;
  expect(Math.abs(cardMid - mainMid)).toBeLessThan(48);
});

test("keeps download disabled until a profile is imported", async ({
  page,
}, testInfo) => {
  await page.setExtraHTTPHeaders({
    "x-test-client-ip": testClientIp(testInfo, 40),
  });
  await page.goto("/");
  const download = page.getByRole("button", { name: "Download PNG" });
  await expect(download).toBeDisabled();
  await expect(page.getByRole("status")).toBeEmpty();

  await page.route("**/api/profile?**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 400));
    await route.continue();
  });
  await page
    .getByRole("textbox", { name: "Instagram profile" })
    .fill("few.demo");
  await page.getByRole("button", { name: "Import" }).click();
  await expect(page.getByRole("button", { name: "Loading…" })).toBeVisible();
  await expect(download).toBeDisabled();
  await expect(page.getByRole("status")).toBeEmpty();
  await expect(page.getByText("Loading profile")).toHaveCount(0);
  await expect(artwork(page, "few.demo")).toBeVisible();
  await expect(download).toBeEnabled();
});

for (const [width, height, stacked] of [
  [320, 900, true],
  [844, 390, true],
  [1280, 900, false],
] as const) {
  test(`lays out the input, preview and download action at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await importProfile(page, "aero.archive", testClientIp(testInfo, 50));
    const input = page.getByRole("textbox", { name: "Instagram profile" });
    const download = page.getByRole("button", { name: "Download PNG" });
    await expect(download).toHaveCount(1);
    const [field, prefix, preview, button] = await Promise.all([
      bounds(input),
      bounds(page.getByText("@", { exact: true })),
      bounds(artwork(page)),
      bounds(download),
    ]);
    expect(prefix.top).toBeGreaterThanOrEqual(field.top);
    expect(prefix.bottom).toBeLessThanOrEqual(field.bottom);
    expect(preview.width / preview.height).toBeCloseTo(9 / 16, 2);
    if (stacked) {
      expect(button.top).toBeGreaterThanOrEqual(preview.bottom);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(width);
    } else {
      expect(button.right).toBeLessThanOrEqual(preview.left);
    }
  });
}

for (const [quality, color, width, height, alpha] of [
  ["standard", "Black", 1080, 1920, 255],
  ["high", "Transparent", 2160, 3840, 0],
] as const) {
  test(`exports a ${quality} PNG with its ${color.toLowerCase()} background and post artwork`, async ({
    page,
  }, testInfo) => {
    await page.goto("/");
    await importProfile(page, "aero.archive", testClientIp(testInfo, 60));
    await page.getByRole("radio", { name: color }).check();
    await page
      .getByRole("combobox", { name: "Output quality" })
      .selectOption(quality);
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download PNG" }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toBe(
      `socialia-aero.archive-${enabledThemes[0]}-${width}x${height}.png`,
    );
    const path = testInfo.outputPath("profile.png");
    await download.saveAs(path);
    await page.route("**/download-under-test.png", (route) =>
      route.fulfill({ path, contentType: "image/png" }),
    );

    const png = await artwork(page).evaluate(async (preview) => {
      const file = await (await fetch("/download-under-test.png")).blob();
      const bitmap = await createImageBitmap(file);
      const post = preview.querySelector<HTMLImageElement>(
        'img[src$="/post-2.svg"]',
      );
      const ctx = new OffscreenCanvas(32, 32).getContext("2d");
      if (!post || !ctx) throw new Error("Could not sample the demo post");
      ctx.drawImage(post, 0, 0, 32, 32);
      const sourcePost = Array.from(ctx.getImageData(16, 16, 1, 1).data);
      const pixel = (x: number, y: number) => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.drawImage(bitmap, Math.floor(x), Math.floor(y), 1, 1, 0, 0, 1, 1);
        return Array.from(ctx.getImageData(0, 0, 1, 1).data);
      };
      const frame = preview.getBoundingClientRect();
      const tile = post.getBoundingClientRect();
      return {
        signature: await file.slice(1, 4).text(),
        size: [bitmap.width, bitmap.height],
        corner: pixel(1, 1),
        sourcePost,
        exportedPost: pixel(
          ((tile.left + tile.width / 2 - frame.left) / frame.width) *
            bitmap.width,
          ((tile.top + tile.height / 2 - frame.top) / frame.height) *
            bitmap.height,
        ),
      };
    });
    expect(png.signature).toBe("PNG");
    expect(png.size).toEqual([width, height]);
    expect(png.corner).toEqual([0, 0, 0, alpha]);
    expect(png.sourcePost[3]).toBe(255);
    expect(png.exportedPost).toEqual(png.sourcePost);
  });
}

test("publishes page-specific search and sharing metadata", async ({
  page,
  request,
}) => {
  const indexable =
    process.env.NEXT_PUBLIC_INDEXING_ENABLED === undefined
      ? process.env.VERCEL_ENV !== "preview"
      : process.env.NEXT_PUBLIC_INDEXING_ENABLED === "true";
  const shareImages = new Set<string>();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Repository" })).toHaveAttribute(
    "href",
    "https://github.com/kevinkliimask/socialia",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "sizes",
    "180x180",
  );
  const application = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  expect(JSON.parse(application ?? "null")).toMatchObject({
    "@type": "WebApplication",
    url: page.url(),
  });
  for (const [path, title] of [
    ["/", /instagram/i],
    ["/credits", /credits/i],
  ] as const) {
    if (path === "/credits")
      await page.getByRole("link", { name: "Credits", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(
      page.getByRole("main").getByRole("heading", { level: 1 }),
    ).toHaveCount(1);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveJSProperty(
      "href",
      page.url(),
    );
    const meta = await page
      .locator("head meta")
      .evaluateAll((tags: HTMLMetaElement[]) =>
        Object.fromEntries(
          tags.map((tag) => [
            tag.name || tag.getAttribute("property"),
            tag.content,
          ]),
        ),
      );
    expect(new URL(meta["og:url"]).href).toBe(page.url());
    expect(meta).toMatchObject({
      description: expect.stringMatching(/\S/),
      robots: expect.stringMatching(indexable ? /\bindex\b/i : /\bnoindex\b/i),
      "og:title": expect.stringMatching(title),
      "og:description": meta.description,
      "og:image:alt": expect.stringMatching(/\S/),
      "twitter:card": "summary_large_image",
      "twitter:title": expect.stringMatching(title),
      "twitter:description": meta.description,
      "twitter:image": meta["og:image"],
    });
    expect(new URL(meta["og:image"]).origin).toBe(new URL(page.url()).origin);
    shareImages.add(meta["og:image"]);
  }
  expect(shareImages.size).toBe(1);
  const size = await page.evaluate(
    async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight];
    },
    [...shareImages][0],
  );
  expect(size).toEqual([1200, 630]);

  const origin = new URL(page.url()).origin;
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toMatch(indexable ? /^Allow: \/$/im : /^Disallow: \/$/im);
  if (indexable) {
    expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`);
    expect(robots).toContain("Disallow: /api/");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(
      [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)]
        .map(([, url]) => new URL(url).href)
        .sort(),
    ).toEqual([`${origin}/`, `${origin}/credits`]);
  }
  expect((await request.get("/privacy")).status()).toBe(404);
  await expect(
    page.getByRole("link", { name: "MS Sans Serif" }),
  ).toHaveAttribute("href", "/third-party-notices.txt");
  const notice = await request.get("/third-party-notices.txt");
  expect(notice.status()).toBe(200);
  expect(await notice.text()).toContain("licensed under CC BY-SA 3.0");
});
