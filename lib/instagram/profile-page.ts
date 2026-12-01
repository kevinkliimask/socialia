import { DomUtils, parseDocument } from "htmlparser2";
import { z } from "zod";
import {
  isInstagramMediaHost,
  parseMediaUrl,
} from "@/lib/instagram/media-hosts";
import { InstagramProviderError } from "@/lib/instagram/response";
import { MAX_PROFILE_MEDIA } from "@/lib/profile-limits";
import {
  type InstagramProfile,
  instagramProfileSchema,
} from "@/lib/schemas/profile";

const count = instagramProfileSchema.shape.postCount;
const cdnImage = z
  .string()
  .transform((value) => parseMediaUrl(value, isInstagramMediaHost)?.href)
  .pipe(z.string());
const website = instagramProfileSchema.shape.website;
const headerSchema = z.object({
  pk: z.string().min(1),
  username: instagramProfileSchema.shape.username,
  full_name: z.string().nullish(),
  biography: z.string().nullish(),
  profile_pic_url: cdnImage,
  follower_count: count,
  following_count: count,
  all_media_count: count.nullish(),
  is_verified: z.boolean().optional(),
  is_memorialized: z.boolean().optional(),
  latest_reel_media: z.number().nullish(),
  pronouns: z.array(z.string()).nullish().catch(undefined),
  category_name: z.string().nullish(),
  show_text_post_app_badge: z.boolean().optional(),
  text_post_app_badge_label: z.string().nullish(),
  bio_links: z.array(z.object({ url: website.catch(undefined) })).nullish(),
  lox_highlights_connection: z.unknown(),
});
const post = z
  .object({
    id: z.string().min(1),
    display_uri: cdnImage,
    media_type: z.literal([1, 2, 8]),
  })
  .transform((node) => ({
    id: node.id,
    thumbnailUrl: node.display_uri,
    type: ({ 1: "image", 2: "video", 8: "carousel" } as const)[node.media_type],
  }));
const highlight = z
  .object({
    id: z.string().min(1),
    title: z.string().trim().min(1),
    cover_media_cropped_thumbnail_url: cdnImage,
  })
  .transform((node) => ({
    id: node.id,
    label: node.title.slice(0, 30),
    coverUrl: node.cover_media_cropped_thumbnail_url,
  }));

const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readEdges<T extends { id: string }>(
  connection: unknown,
  schema: z.ZodType<T>,
  limit: number,
): T[] {
  const result: T[] = [];
  if (!isRecord(connection) || !Array.isArray(connection.edges)) return result;
  const seen = new Set<string>();
  for (const edge of connection.edges) {
    if (!isRecord(edge)) continue;
    const parsed = schema.safeParse(edge.node);
    if (!parsed.success || seen.has(parsed.data.id)) continue;
    result.push(parsed.data);
    seen.add(parsed.data.id);
    if (result.length === limit) break;
  }
  return result;
}

function readPage(html: string) {
  const { children } = parseDocument(html);
  const records: Record<string, unknown>[] = [];
  let explicitMissing = false;
  for (const script of DomUtils.getElementsByTagName("script", children)) {
    if (script.attribs.type !== "application/json") continue;
    const json = DomUtils.textContent(script);
    if (!json.includes('"xig_user_by_username"')) continue;
    JSON.parse(json, (key, value: unknown) => {
      if (key === "xig_user_by_username") {
        if (value === null) explicitMissing = true;
        if (isRecord(value)) records.push(value);
      }
      return value;
    });
  }
  const meta = DomUtils.findOne(
    (node) =>
      node.name === "meta" && node.attribs.property === "og:description",
    children,
  );
  return { records, explicitMissing, description: meta?.attribs.content };
}

function publishedPostCount(description = "") {
  const summary = description.split(" - ", 1)[0];
  const match = /(?:^|,\s*)(\d[\d,]*(?:\.\d+)?)\s*([KMB]?)\s+posts?\b/i.exec(
    summary,
  );
  if (!match) return;
  const exponent = ["", "K", "M", "B"].indexOf(match[2].toUpperCase());
  return Math.round(Number(match[1].replaceAll(",", "")) * 1000 ** exponent);
}

export function parseProfilePage(
  html: string,
  username: string,
  now = Date.now(),
): InstagramProfile {
  const { records, explicitMissing, description } = readPage(html);
  const identity = records.find(
    (record) =>
      typeof record.username === "string" &&
      record.username.toLowerCase() === username.toLowerCase() &&
      typeof record.is_private === "boolean",
  );
  if (!identity) {
    throw new InstagramProviderError(
      !records.length && explicitMissing ? "NOT_FOUND" : "PROVIDER_UNAVAILABLE",
    );
  }
  if (identity.is_private) throw new InstagramProviderError("PRIVATE_PROFILE");
  if (identity.is_unpublished === true)
    throw new InstagramProviderError("NOT_FOUND");
  const user = headerSchema.parse(identity);
  const postCount = count.parse(
    user.all_media_count ?? publishedPostCount(description),
  );
  const timeline = records.find(
    (record) =>
      record.pk === user.pk && record.polaris_ordered_timeline_connection,
  );
  const media = readEdges(
    timeline?.polaris_ordered_timeline_connection,
    post,
    MAX_PROFILE_MEDIA,
  );
  if (postCount && !media.length)
    throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
  const links = (user.bio_links ?? []).flatMap((link) =>
    link.url ? [link.url] : [],
  );
  const pronouns = (user.pronouns ?? [])
    .map((pronoun) => pronoun.trim().slice(0, 20))
    .filter(Boolean)
    .slice(0, 4);
  const threadsLabel = user.text_post_app_badge_label?.trim() || user.username;

  return {
    username: user.username,
    displayName: (user.full_name ?? "").trim().slice(0, 100),
    biography: (user.biography ?? "").trim().slice(0, 500),
    profileImageUrl: user.profile_pic_url,
    isPrivate: false,
    isVerified: user.is_verified,
    isMemorialized: user.is_memorialized,
    // Instagram reports when the newest story was posted. Stories last a day.
    hasActiveStory: user.latest_reel_media
      ? user.latest_reel_media * 1000 > now - STORY_LIFETIME_MS
      : undefined,
    pronouns: pronouns.length ? pronouns : undefined,
    postCount,
    followerCount: user.follower_count,
    followingCount: user.following_count,
    categoryName: user.category_name?.trim().slice(0, 80),
    profileLinks: user.show_text_post_app_badge
      ? [{ kind: "threads", label: threadsLabel.slice(0, 50) }]
      : undefined,
    website: links[0],
    additionalLinkCount:
      Math.min(Math.max(links.length - 1, 0), 4) || undefined,
    highlights: readEdges(user.lox_highlights_connection, highlight, 8),
    media,
  };
}
