import { z } from "zod";
import { MAX_PROFILE_MEDIA } from "@/lib/profile-limits";
import { INSTAGRAM_USERNAME } from "@/lib/schemas/input";

const remoteImageUrl = z.url({ protocol: /^https$/ });
const count = z.int().min(0).max(2_000_000_000);

const mediaItemSchema = z.object({
  id: z.string().min(1).max(100),
  thumbnailUrl: remoteImageUrl,
  type: z.enum(["image", "video", "carousel"]),
});

const highlightSchema = z.object({
  id: z.string().min(1).max(100),
  label: z.string().max(30),
  coverUrl: remoteImageUrl,
});

const profileLinkSchema = z.object({
  kind: z.enum(["threads", "group"]),
  label: z.string().min(1).max(50),
});

export const instagramProfileSchema = z.object({
  username: z.string().regex(INSTAGRAM_USERNAME),
  displayName: z.string().max(100),
  biography: z.string().max(500),
  profileImageUrl: remoteImageUrl,
  postCount: count,
  followerCount: count,
  followingCount: count,
  isPrivate: z.boolean(),
  isVerified: z.boolean().optional(),
  categoryName: z.string().max(80).optional(),
  profileLinks: z.array(profileLinkSchema).max(3).optional(),
  website: z.url({ protocol: /^https?$/, normalize: true }).optional(),
  media: z.preprocess(
    (items) =>
      Array.isArray(items) ? items.slice(0, MAX_PROFILE_MEDIA) : items,
    z.array(mediaItemSchema),
  ),
  highlights: z.array(highlightSchema).max(8).optional(),
});

export type InstagramProfile = z.infer<typeof instagramProfileSchema>;
