import { z } from "zod";
import {
  isInstagramMediaHost,
  parseMediaUrl,
} from "@/lib/instagram/media-hosts";
import { InstagramProviderError } from "@/lib/instagram/response";
import { MAX_PROFILE_MEDIA } from "@/lib/profile-limits";
import { readCappedBytes } from "@/lib/read-capped-body";
import {
  type InstagramProfile,
  instagramProfileSchema,
} from "@/lib/schemas/profile";

const imageUrl = z
  .string()
  .refine((url) => parseMediaUrl(url, isInstagramMediaHost));
const optionalImageUrl = imageUrl.optional().catch(undefined);
const website = instagramProfileSchema.shape.website.catch(undefined);
const count = instagramProfileSchema.shape.postCount;
const profileSchema = z.object({
  username: instagramProfileSchema.shape.username,
  private: z.boolean(),
  fullName: z.string().nullish(),
  biography: z.string().nullish(),
  profilePicUrl: optionalImageUrl,
  profilePicUrlHD: optionalImageUrl,
  postsCount: count,
  followersCount: count,
  followsCount: count,
  verified: z.boolean().optional(),
  businessCategoryName: z.string().nullish(),
  externalUrl: website,
  externalUrls: z.array(z.object({ url: website })).nullish(),
  latestPosts: z.array(z.unknown()).nullish(),
});
const identitySchema = profileSchema.pick({ username: true, private: true });
const errorRow = z.object({ error: z.string() });
const postTypes = {
  Image: "image",
  Video: "video",
  Sidecar: "carousel",
} as const;
const postSchema = z.object({
  id: z.string().min(1),
  displayUrl: imageUrl,
  type: z.enum(["Image", "Video", "Sidecar"]),
  isPinned: z.boolean().optional().catch(undefined),
});

function parseProfile(dataset: unknown, username: string): InstagramProfile {
  const [row] = z.tuple([z.unknown()]).parse(dataset);
  const error = errorRow.safeParse(row);
  if (error.success) {
    throw new InstagramProviderError(
      error.data.error === "not_found" ? "NOT_FOUND" : "PROVIDER_UNAVAILABLE",
    );
  }
  const identity = identitySchema.parse(row);
  if (identity.username.toLowerCase() !== username.toLowerCase())
    throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
  if (identity.private) throw new InstagramProviderError("PRIVATE_PROFILE");

  const user = profileSchema.parse(row);
  const avatar = user.profilePicUrlHD ?? user.profilePicUrl;
  if (!avatar) throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
  const media: InstagramProfile["media"] = [];
  for (const item of user.latestPosts ?? []) {
    const post = postSchema.safeParse(item);
    if (!post.success || media.some(({ id }) => id === post.data.id)) continue;
    media.push({
      id: post.data.id,
      thumbnailUrl: post.data.displayUrl,
      type: postTypes[post.data.type],
      isPinned: post.data.isPinned || undefined,
    });
    if (media.length === MAX_PROFILE_MEDIA) break;
  }
  if (user.postsCount > 0 && !media.length)
    throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
  const links = new Set(
    [
      user.externalUrl,
      ...(user.externalUrls ?? []).map(({ url }) => url),
    ].filter((url) => url !== undefined),
  );
  const [website] = links;

  return {
    username: user.username,
    displayName: (user.fullName ?? "").trim().slice(0, 100),
    biography: (user.biography ?? "").trim().slice(0, 500),
    profileImageUrl: avatar,
    postCount: user.postsCount,
    followerCount: user.followersCount,
    followingCount: user.followsCount,
    isPrivate: false,
    isVerified: user.verified,
    categoryName: user.businessCategoryName?.trim().slice(0, 80),
    website,
    additionalLinkCount: Math.min(Math.max(links.size - 1, 0), 4) || undefined,
    media,
  };
}

const endpoint = new URL(
  "https://api.apify.com/v2/actors/apify~instagram-profile-scraper/run-sync-get-dataset-items",
);
endpoint.search = new URLSearchParams({
  fields: [...Object.keys(profileSchema.shape), "error"].join(","),
  timeout: "45",
  maxTotalChargeUsd: "0.01",
}).toString();

export async function fetchApifyProfile(username: string, token: string) {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ usernames: [username], includeAboutSection: false }),
    redirect: "error",
    cache: "no-store",
    signal: AbortSignal.timeout(55_000),
  });
  if (!response.ok) {
    await response.body?.cancel();
    switch (response.status) {
      case 401:
      case 403:
        throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
      case 402:
        throw new InstagramProviderError("IMPORT_ALLOWANCE_REACHED");
      case 429:
        throw new InstagramProviderError("RATE_LIMITED");
      default:
        throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
    }
  }
  const bytes = await readCappedBytes(
    response.body,
    4_000_000,
    response.headers.get("content-length"),
  );
  return parseProfile(JSON.parse(new TextDecoder().decode(bytes)), username);
}
