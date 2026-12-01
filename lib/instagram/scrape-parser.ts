import { z } from "zod";
import {
  isInstagramMediaHost,
  parseMediaUrl,
} from "@/lib/instagram/media-hosts";
import { requirePublicProfile } from "@/lib/instagram/response";
import { MAX_PROFILE_MEDIA } from "@/lib/profile-limits";
import {
  type InstagramProfile,
  instagramProfileSchema,
} from "@/lib/schemas/profile";

const optionalImage = z.string().optional().catch(undefined);
const rawMediaSchema = z.object({
  __typename: z.string().optional(),
  id: z.union([z.string(), z.number()]).optional(),
  shortcode: z.string().optional(),
  display_url: optionalImage,
  thumbnail_src: optionalImage,
  is_video: z.boolean().optional(),
  edge_sidecar_to_children: z.unknown().optional(),
});

const profileCount = z.object({
  count: instagramProfileSchema.shape.postCount,
});
const rawUserSchema = z.object({
  username: instagramProfileSchema.shape.username,
  full_name: z.string().default(""),
  biography: z.string().default(""),
  external_url: instagramProfileSchema.shape.website.catch(undefined),
  profile_pic_url: optionalImage,
  profile_pic_url_hd: optionalImage,
  is_private: z.boolean(),
  is_verified: z.boolean().default(false),
  category_name: z.string().nullish(),
  should_show_category: z.boolean().optional(),
  show_text_post_app_badge: z.boolean().optional(),
  has_onboarded_to_text_post_app: z.boolean().optional(),
  has_channel: z.boolean().optional(),
  group_metadata: z.unknown().nullish(),
  edge_followed_by: profileCount.optional(),
  edge_follow: profileCount.optional(),
  edge_owner_to_timeline_media: z
    .object({
      count: instagramProfileSchema.shape.postCount,
      edges: z.array(z.object({ node: rawMediaSchema })).default([]),
    })
    .optional(),
});

const webProfileResponseSchema = z.object({
  data: z.object({ user: rawUserSchema.nullable() }),
});

function cleanText(value: string, maxLength: number): string {
  return value.replaceAll("\u0000", "").trim().slice(0, maxLength);
}

function instagramImage(preferred?: string, fallback?: string) {
  return (
    parseMediaUrl(preferred, isInstagramMediaHost) ??
    parseMediaUrl(fallback, isInstagramMediaHost)
  );
}

function mediaType(node: z.infer<typeof rawMediaSchema>) {
  if (
    node.__typename === "GraphSidecar" ||
    node.edge_sidecar_to_children !== undefined
  ) {
    return "carousel" as const;
  }
  if (node.__typename === "GraphVideo" || node.is_video === true) {
    return "video" as const;
  }
  return "image" as const;
}

function groupLabel(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const record = value as Record<string, unknown>;
  for (const key of ["name", "title", "display_name"]) {
    const candidate = record[key];
    if (typeof candidate === "string" && candidate.trim()) {
      return cleanText(candidate, 50);
    }
  }
}

function readMedia(
  edges: Array<{ node: z.infer<typeof rawMediaSchema> }>,
  avatar: URL,
): InstagramProfile["media"] {
  const seen = new Set([avatar.pathname]);
  const media: InstagramProfile["media"] = [];

  for (const { node } of edges) {
    const thumbnail = instagramImage(node.display_url, node.thumbnail_src);
    if (!thumbnail || seen.has(thumbnail.pathname)) continue;
    seen.add(thumbnail.pathname);
    media.push({
      id: cleanText(String(node.id ?? node.shortcode ?? media.length + 1), 100),
      thumbnailUrl: thumbnail.href,
      type: mediaType(node),
    });
    if (media.length === MAX_PROFILE_MEDIA) break;
  }
  return media;
}

export function parseInstagramWebProfile(
  payload: unknown,
  requestedUsername: string,
): InstagramProfile | null {
  const envelope = webProfileResponseSchema.parse(payload);
  const user = envelope.data.user;
  if (!user) return null;
  requirePublicProfile(user.username, requestedUsername, user.is_private);

  const avatar = instagramImage(user.profile_pic_url_hd, user.profile_pic_url);
  if (!avatar) throw new Error("Instagram profile image was not usable");
  const timeline = user.edge_owner_to_timeline_media;
  const profileLinks: InstagramProfile["profileLinks"] = [];
  if (
    user.show_text_post_app_badge === true &&
    user.has_onboarded_to_text_post_app !== false
  ) {
    profileLinks.push({ kind: "threads", label: `@${requestedUsername}` });
  }
  const channelLabel = groupLabel(user.group_metadata);
  if (channelLabel || user.has_channel === true) {
    profileLinks.push({
      kind: "group",
      label: channelLabel ?? "Channel",
    });
  }

  return {
    username: user.username,
    displayName: cleanText(user.full_name, 100),
    biography: cleanText(user.biography, 500),
    profileImageUrl: avatar.href,
    postCount: timeline?.count ?? 0,
    followerCount: user.edge_followed_by?.count ?? 0,
    followingCount: user.edge_follow?.count ?? 0,
    isPrivate: user.is_private,
    isVerified: user.is_verified,
    categoryName:
      user.should_show_category !== false && user.category_name
        ? cleanText(user.category_name, 80)
        : undefined,
    profileLinks: profileLinks.length > 0 ? profileLinks : undefined,
    website: user.external_url,
    media: readMedia(timeline?.edges ?? [], avatar),
  };
}
