import { describe, expect, test } from "bun:test";
import {
  isInstagramMediaHost,
  isPublicAddress,
  mediaDestination,
} from "@/lib/instagram/media-hosts";
import { parseInstagramWebProfile } from "@/lib/instagram/scrape-parser";

const USER = {
  username: "aero.archive",
  full_name: "Aero Archive",
  biography: "Airframes, interfaces, and tiny details.\nTallinn → everywhere.",
  external_url: "https://aero.example/",
  profile_pic_url_hd: "https://scontent.cdninstagram.com/avatar.jpg?x=1&y=2",
  is_private: false,
  is_verified: true,
  category_name: "Digital creator",
  should_show_category: true,
  show_text_post_app_badge: true,
  has_onboarded_to_text_post_app: true,
  has_channel: true,
  group_metadata: { name: "Aero Club" },
  edge_followed_by: { count: 128421 },
  edge_follow: { count: 312 },
  edge_owner_to_timeline_media: {
    count: 48,
    edges: [
      {
        node: {
          id: "post-one",
          __typename: "GraphImage",
          thumbnail_src: "https://scontent.cdninstagram.com/post-one-small.jpg",
          display_url:
            "https://scontent.cdninstagram.com/post-one.jpg?size=large",
          is_video: false,
        },
      },
      {
        node: {
          id: "post-two",
          __typename: "GraphVideo",
          display_url: "https://instagram.fhen1-1.fna.fbcdn.net/post-two.jpg",
          is_video: true,
        },
      },
    ],
  },
};

function responseWith(user: unknown) {
  return { data: { user } };
}

describe("Instagram anonymous web-profile parser", () => {
  test("extracts only the normalized fields used by the renderer", () => {
    const profile = parseInstagramWebProfile(
      responseWith({ ...USER, ignored_upstream_field: "discard me" }),
      "aero.archive",
    );

    expect(profile).toMatchObject({
      username: "aero.archive",
      displayName: "Aero Archive",
      biography:
        "Airframes, interfaces, and tiny details.\nTallinn → everywhere.",
      postCount: 48,
      followerCount: 128421,
      followingCount: 312,
      isPrivate: false,
      isVerified: true,
      categoryName: "Digital creator",
      profileLinks: [
        { kind: "threads", label: "@aero.archive" },
        { kind: "group", label: "Aero Club" },
      ],
      website: "https://aero.example/",
    });
    expect(profile?.profileImageUrl).toBe(
      "https://scontent.cdninstagram.com/avatar.jpg?x=1&y=2",
    );
    expect(profile?.media.map((item) => item.thumbnailUrl)).toEqual([
      "https://scontent.cdninstagram.com/post-one.jpg?size=large",
      "https://instagram.fhen1-1.fna.fbcdn.net/post-two.jpg",
    ]);
    expect(profile?.media.map((item) => item.type)).toEqual(["image", "video"]);
    expect(profile && "ignored_upstream_field" in profile).toBe(false);
  });

  test("preserves explicit privacy and does not infer it from zero posts", () => {
    const publicProfile = parseInstagramWebProfile(
      responseWith({
        ...USER,
        is_private: false,
        edge_owner_to_timeline_media: { count: 0, edges: [] },
      }),
      "aero.archive",
    );
    expect(publicProfile?.isPrivate).toBe(false);
    expect(() =>
      parseInstagramWebProfile(
        responseWith({ username: USER.username, is_private: true }),
        "aero.archive",
      ),
    ).toThrow("private");
  });

  test("preserves an empty Instagram display name", () => {
    const profile = parseInstagramWebProfile(
      responseWith({ ...USER, full_name: "" }),
      "aero.archive",
    );

    expect(profile?.displayName).toBe("");
  });

  test("uses the available avatar and thumbnail when preferred images are unusable", () => {
    const avatar = "https://cdninstagram.com/avatar.jpg";
    const thumbnail = "https://cdninstagram.com/post.jpg";
    const profile = parseInstagramWebProfile(
      responseWith({
        ...USER,
        profile_pic_url_hd: null,
        profile_pic_url: avatar,
        edge_owner_to_timeline_media: {
          count: 1,
          edges: [
            { node: { display_url: "unavailable", thumbnail_src: thumbnail } },
          ],
        },
      }),
      USER.username,
    );
    expect(profile?.profileImageUrl).toBe(avatar);
    expect(profile?.media[0]?.thumbnailUrl).toBe(thumbnail);
  });

  test("returns null for an explicit missing user", () => {
    expect(parseInstagramWebProfile(responseWith(null), "missing.user")).toBe(
      null,
    );
  });

  test("limits media to nine and rejects mismatched or unsafe data", () => {
    const edges = Array.from({ length: 15 }, (_, index) => ({
      node: {
        id: `post-${index}`,
        display_url: `https://cdninstagram.com/post-${index}.jpg`,
      },
    }));
    const profile = parseInstagramWebProfile(
      responseWith({
        ...USER,
        edge_owner_to_timeline_media: { count: edges.length, edges },
      }),
      "aero.archive",
    );
    expect(profile?.media).toHaveLength(9);
    expect(() =>
      parseInstagramWebProfile(responseWith(USER), "another.account"),
    ).toThrow();
    expect(() =>
      parseInstagramWebProfile(
        responseWith({
          ...USER,
          profile_pic_url_hd: "https://example.com/avatar.jpg",
        }),
        "aero.archive",
      ),
    ).toThrow();
  });
});

describe("Instagram media host restrictions", () => {
  test("allows Instagram/Meta CDN suffixes without accepting lookalikes", () => {
    expect(isInstagramMediaHost("scontent.cdninstagram.com")).toBe(true);
    expect(isInstagramMediaHost("instagram.fhen1-1.fna.fbcdn.net")).toBe(true);
    expect(isInstagramMediaHost("evilcdninstagram.com")).toBe(false);
    expect(isInstagramMediaHost("cdninstagram.com.example.org")).toBe(false);
  });

  test("rechecks the destination when resolving redirects", () => {
    const origin = mediaDestination(
      "https://cdninstagram.com/media/avatar.jpg",
    );
    expect(mediaDestination("small.jpg", origin).href).toBe(
      "https://cdninstagram.com/media/small.jpg",
    );
    expect(
      mediaDestination("https://photos.fbcdn.net/avatar.jpg", origin).hostname,
    ).toBe("photos.fbcdn.net");
    expect(() =>
      mediaDestination("https://unlisted.example/avatar.jpg", origin),
    ).toThrow();
    expect(() =>
      mediaDestination("http://cdninstagram.com/avatar.jpg", origin),
    ).toThrow();
  });

  test("accepts public unicast addresses and excludes non-public network ranges", () => {
    expect(isPublicAddress("1.1.1.1")).toBe(true);
    expect(isPublicAddress("2606:4700:4700::1111")).toBe(true);
    expect(isPublicAddress("192.168.1.1")).toBe(false);
    expect(isPublicAddress("fe80::1")).toBe(false);
  });
});
