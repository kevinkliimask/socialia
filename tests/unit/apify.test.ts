import { afterEach, expect, mock, spyOn, test } from "bun:test";
import { fetchApifyProfile } from "@/lib/instagram/apify";

const username = "socialia.demo";
const cdn = "https://scontent.cdninstagram.com";
const row = {
  username,
  private: false,
  fullName: "",
  biography: "Hello @aero",
  profilePicUrl: `${cdn}/avatar.jpg`,
  postsCount: 34,
  followersCount: 1234,
  followsCount: 42,
  verified: true,
  externalUrls: [{ url: "javascript:void(0)" }, { url: "https://example.com" }],
  latestPosts: Array.from({ length: 12 }, (_, i) => ({
    id: String(i),
    type: ["Image", "Video", "Sidecar"][i % 3],
    displayUrl: `${cdn}/${i}.jpg`,
  })),
};
afterEach(() => mock.restore());

test("requests one basic profile and maps its first twelve usable thumbnails", async () => {
  const fetch = spyOn(globalThis, "fetch").mockResolvedValueOnce(
    Response.json([
      {
        ...row,
        latestPosts: [
          {
            ...row.latestPosts[0],
            displayUrl: "https://other.example/unsafe.jpg",
          },
          row.latestPosts[0],
          ...row.latestPosts,
        ],
      },
    ]),
  );
  const profile = await fetchApifyProfile(username, "test-token");
  expect(fetch).toHaveBeenCalledTimes(1);
  const [input, init] = fetch.mock.calls[0];
  const url = new URL(String(input));
  expect(url.origin + url.pathname).toBe(
    "https://api.apify.com/v2/actors/apify~instagram-profile-scraper/run-sync-get-dataset-items",
  );
  expect(url.searchParams.get("maxTotalChargeUsd")).toBe("0.01");
  expect(url.searchParams.has("token")).toBe(false);
  expect(init?.method).toBe("POST");
  expect(new Headers(init?.headers).get("authorization")).toBe(
    "Bearer test-token",
  );
  expect(JSON.parse(String(init?.body))).toEqual({
    usernames: [username],
    includeAboutSection: false,
  });
  expect(profile).toMatchObject({
    username,
    displayName: "",
    biography: row.biography,
    profileImageUrl: row.profilePicUrl,
    postCount: 34,
    followerCount: 1234,
    followingCount: 42,
    website: "https://example.com/",
    isVerified: true,
    isPrivate: false,
  });
  expect(profile.media.map((p) => p.id)).toEqual(
    row.latestPosts.slice(0, 12).map((p) => p.id),
  );
  expect(profile.media.slice(0, 3).map((p) => p.type)).toEqual([
    "image",
    "video",
    "carousel",
  ]);
});

test("distinguishes private, missing and incomplete profiles from an empty public grid", async () => {
  const fetch = spyOn(globalThis, "fetch");
  for (const [result, message] of [
    [[{ username, private: true }], "private"],
    [[{ error: "not_found" }], "could not be found"],
    [[{ ...row, username: "another.profile" }], "usable public profile"],
    [[{ ...row, latestPosts: [] }], "usable public profile"],
  ] as const) {
    fetch.mockResolvedValueOnce(Response.json(result));
    await expect(fetchApifyProfile(username, "test-token")).rejects.toThrow(
      message,
    );
  }
  fetch.mockResolvedValueOnce(
    Response.json([{ ...row, postsCount: 0, latestPosts: undefined }]),
  );
  expect((await fetchApifyProfile(username, "test-token")).media).toEqual([]);
});

test("marks pinned posts and counts the bio links after the first", async () => {
  spyOn(globalThis, "fetch").mockResolvedValueOnce(
    Response.json([
      {
        ...row,
        externalUrl: "https://example.com",
        externalUrls: [
          { url: "https://example.com/" },
          { url: "https://shop.example.com" },
          { url: "https://tickets.example.com" },
        ],
        latestPosts: row.latestPosts.map((post, i) =>
          i < 2 ? { ...post, isPinned: true } : post,
        ),
      },
    ]),
  );
  const profile = await fetchApifyProfile(username, "test-token");
  expect(profile.website).toBe("https://example.com/");
  expect(profile.additionalLinkCount).toBe(2);
  expect(profile.media.map((post) => post.isPinned)).toEqual([
    true,
    true,
    ...Array(7).fill(undefined),
  ]);
});

test("reports an exhausted allowance and does not retry billable requests", async () => {
  const fetch = spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(null, { status: 402 }),
  );
  await expect(fetchApifyProfile(username, "test-token")).rejects.toThrow(
    "allowance",
  );
  expect(fetch).toHaveBeenCalledTimes(1);
});
