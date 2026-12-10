import { expect, test } from "bun:test";
import { parseAdapterProfile, readProfileBody } from "@/lib/instagram/response";

const profile = {
  username: "test.profile",
  displayName: "",
  biography: "A public profile.",
  profileImageUrl: "https://media.example/avatar.jpg",
  postCount: 30,
  followerCount: 1,
  followingCount: 2,
  isPrivate: false,
  media: Array.from({ length: 13 }, (_, index) => ({
    id: String(index),
    thumbnailUrl: `https://media.example/${index}.jpg`,
    type: "image" as const,
  })),
};

test("imports the requested public profile and retains its first twelve thumbnails", () => {
  const imported = parseAdapterProfile(
    { ...profile, media: [...profile.media.slice(0, 12), null], ignored: true },
    "Test.Profile",
  );
  expect(imported.media).toEqual(profile.media.slice(0, 12));
  expect(imported.postCount).toBe(30);
  expect(imported).not.toHaveProperty("ignored");
  expect(() => parseAdapterProfile(profile, "another.account")).toThrow(
    "usable public profile",
  );
  expect(() =>
    parseAdapterProfile({ ...profile, isPrivate: true }, profile.username),
  ).toThrow("private");
  expect(() =>
    parseAdapterProfile(
      { ...profile, profileImageUrl: "/demo/avatar.svg" },
      profile.username,
    ),
  ).toThrow();
});

test("maps bodyless or non-JSON HTTP errors and known adapter responses", async () => {
  for (const source of ["http", "scrape"] as const) {
    await expect(
      readProfileBody(new Response(null, { status: 404 }), source),
    ).rejects.toThrow(
      source === "http" ? "could not be found" : "usable public profile",
    );
    await expect(
      readProfileBody(
        new Response("Too many requests", { status: 429 }),
        source,
      ),
    ).rejects.toThrow("limiting profile lookups");
  }
  await expect(
    readProfileBody(
      Response.json({ error: { code: "PRIVATE_PROFILE" } }, { status: 403 }),
      "http",
    ),
  ).rejects.toThrow("private");
  await expect(
    readProfileBody(
      Response.json({ details: "internal" }, { status: 503 }),
      "http",
    ),
  ).rejects.toThrow("usable public profile");
});

test("distinguishes an Instagram login redirect from other upstream redirects", async () => {
  for (const location of [
    "/accounts/login/?next=%2Fnasa%2F",
    "https://www.instagram.com/accounts/login/",
  ]) {
    const response = new Response(null, { status: 302, headers: { location } });
    await expect(readProfileBody(response, "scrape")).rejects.toThrow(
      "Instagram requires sign-in for requests from this server",
    );
  }
  const other = Response.redirect("https://example.com/accounts/login/");
  await expect(readProfileBody(other, "scrape")).rejects.toThrow(
    "usable public profile",
  );
});
