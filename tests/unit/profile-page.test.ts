import { expect, test } from "bun:test";
import { parseProfilePage } from "@/lib/instagram/profile-page";

const username = "aero.archive";
const avatar = "https://cdninstagram.com/avatar.jpg";
const user = {
  username,
  pk: "42",
  is_private: false,
  is_verified: true,
  full_name: "",
  biography: "Hello @aero",
  profile_pic_url: avatar,
  follower_count: 128421,
  following_count: 312,
  all_media_count: null,
  bio_links: [{ url: "javascript:void(0)" }, { url: "https://aero.example/" }],
  show_text_post_app_badge: true,
  lox_highlights_connection: {
    edges: [
      {
        node: {
          id: "sky",
          title: "Sky",
          cover_media_cropped_thumbnail_url: "https://cdninstagram.com/sky.jpg",
        },
      },
    ],
  },
};
const posts = Array.from({ length: 12 }, (_, i) => ({
  node: {
    id: String(i),
    media_type: [1, 2, 8][i % 3],
    display_uri: `https://cdninstagram.com/${i}.jpg?a=1&b=2`,
  },
}));
function page(
  fragments: unknown[],
  description = "128K Followers, 312 Following, 5,034 Posts - Aero",
) {
  const scripts = fragments.map((fragment) => {
    const data = {
      require: [[{ result: { data: { xig_user_by_username: fragment } } }]],
    };
    return `<script data-sjs type="application/json">${JSON.stringify(data)}</script>`;
  });
  return `<meta content="${description}" property="og:description"><script>ignore()</script>${scripts.join("")}`;
}
const timeline = {
  pk: "42",
  polaris_ordered_timeline_connection: { edges: posts },
};

test("joins the requested identity and timeline and uses the published total", () => {
  const html = page([{ ...timeline, pk: "another-user" }, timeline, user]);
  const profile = parseProfilePage(html, username.toUpperCase());
  expect(profile).toMatchObject({
    username,
    displayName: "",
    biography: "Hello @aero",
    profileImageUrl: avatar,
    postCount: 5034,
    followerCount: 128421,
    followingCount: 312,
    isVerified: true,
    website: "https://aero.example/",
    profileLinks: [{ kind: "threads", label: "aero.archive" }],
    highlights: [
      { id: "sky", label: "Sky", coverUrl: "https://cdninstagram.com/sky.jpg" },
    ],
  });
  expect(profile.media).toHaveLength(12);
  expect(profile.media.slice(0, 3).map((tile) => tile.type)).toEqual([
    "image",
    "video",
    "carousel",
  ]);
  expect(profile.media[0]?.thumbnailUrl).toBe(posts[0].node.display_uri);
});

test("maps pronouns, extra bio links, the Threads label, memorials and live stories", () => {
  const now = Date.UTC(2026, 11, 1, 12);
  const html = page([
    {
      ...user,
      pronouns: ["she", " her ", ""],
      bio_links: [
        { url: "https://aero.example/" },
        { url: "javascript:void(0)" },
        { url: "https://shop.aero.example/" },
        { url: "https://tickets.aero.example/" },
      ],
      text_post_app_badge_label: "aero.threads",
      is_memorialized: true,
      latest_reel_media: now / 1000 - 60 * 60,
    },
    timeline,
  ]);
  expect(parseProfilePage(html, username, now)).toMatchObject({
    pronouns: ["she", "her"],
    website: "https://aero.example/",
    additionalLinkCount: 2,
    profileLinks: [{ kind: "threads", label: "aero.threads" }],
    isMemorialized: true,
    hasActiveStory: true,
  });
  const expired = parseProfilePage(html, username, now + 24 * 60 * 60 * 1000);
  expect(expired.hasActiveStory).toBe(false);
  const plain = parseProfilePage(page([user, timeline]), username, now);
  expect(plain.pronouns).toBeUndefined();
  expect(plain.additionalLinkCount).toBeUndefined();
  expect(plain.hasActiveStory).toBeUndefined();
});

test("requires explicit public identity and keeps other accounts' posts out", () => {
  expect(() =>
    parseProfilePage(page([{ username, is_private: true }]), username),
  ).toThrow("private");
  expect(() =>
    parseProfilePage(
      page([{ ...user, is_private: undefined }, timeline]),
      username,
    ),
  ).toThrow();
  expect(() =>
    parseProfilePage(page([user, { ...timeline, pk: "other" }]), username),
  ).toThrow();
  expect(() => parseProfilePage(page([user, timeline]), "other")).toThrow();
  expect(() => parseProfilePage(page([null]), username)).toThrow(
    "could not be found",
  );
  expect(() =>
    parseProfilePage("<html>Please sign in</html>", username),
  ).toThrow("usable public profile");
});

test("keeps a genuine zero total and skips unsafe or repeated grid items", () => {
  expect(
    parseProfilePage(page([{ ...user, all_media_count: 0 }]), username),
  ).toMatchObject({ postCount: 0, media: [] });
  const html = page([
    user,
    {
      pk: "42",
      polaris_ordered_timeline_connection: {
        edges: [
          {
            node: {
              ...posts[0].node,
              display_uri: "https://example.com/image.jpg",
            },
          },
          posts[0],
          ...posts,
        ],
      },
    },
  ]);
  expect(parseProfilePage(html, username).media.map((tile) => tile.id)).toEqual(
    posts.slice(0, 12).map((post) => post.node.id),
  );
  expect(() =>
    parseProfilePage(
      page([
        { ...user, profile_pic_url: "https://example.com/avatar.jpg" },
        timeline,
      ]),
      username,
    ),
  ).toThrow();
  expect(() =>
    parseProfilePage(page([user, timeline], "No published total"), username),
  ).toThrow();
});
