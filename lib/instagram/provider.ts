import "server-only";

import { DEMO_PROFILE } from "@/lib/demo-profile";
import { env } from "@/lib/env";
import { fetchApifyProfile } from "@/lib/instagram/apify";
import {
  isConfiguredMediaHost,
  isInstagramMediaHost,
  parseMediaUrl,
} from "@/lib/instagram/media-hosts";
import { parseProfilePage } from "@/lib/instagram/profile-page";
import {
  InstagramProviderError,
  parseAdapterProfile,
  readProfileBody,
} from "@/lib/instagram/response";
import type { InstagramProfile } from "@/lib/schemas/profile";

function mockProfile(username: string): InstagramProfile {
  switch (username.toLowerCase()) {
    case "private.demo":
      throw new InstagramProviderError("PRIVATE_PROFILE");
    case "missing.demo":
      throw new InstagramProviderError("NOT_FOUND");
    case "provider.off":
      throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
    case "noname.demo":
      return { ...DEMO_PROFILE, username, displayName: "" };
    case "dense.demo":
      return {
        ...DEMO_PROFILE,
        username,
        biography:
          "Building the next strange thing.\nWorking with @aero.archive.\nTallinn, everywhere, all at once.\nMore notes, links, and profile copy.\nOne final line of profile context.",
      };
    default:
      return { ...DEMO_PROFILE, username };
  }
}

function adapterRequest(username: string) {
  const endpoint = process.env.INSTAGRAM_PROFILE_API_URL;
  const token = process.env.INSTAGRAM_PROFILE_API_TOKEN;
  if (!token || !endpoint || !URL.canParse(endpoint)) {
    throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
  }
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
  }
  url.searchParams.set("username", username);
  return {
    url,
    headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
  };
}

function instagramRequest(username: string) {
  return {
    url: new URL(
      `https://www.instagram.com/${encodeURIComponent(username.toLowerCase())}/`,
    ),
    headers: { Accept: "text/html", "Accept-Language": "en-US,en;q=0.8" },
  };
}

async function loadProfile(
  username: string,
  source: "apify" | "http" | "scrape",
) {
  if (source === "apify") {
    if (!env.APIFY_TOKEN)
      throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
    return fetchApifyProfile(username, env.APIFY_TOKEN);
  }

  const { url, headers } =
    source === "http" ? adapterRequest(username) : instagramRequest(username);
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    headers,
    redirect: source === "scrape" ? "manual" : "error",
    signal: AbortSignal.timeout(source === "http" ? 6_000 : 8_000),
  });
  const body = await readProfileBody(response, source);
  return source === "http"
    ? parseAdapterProfile(JSON.parse(body), username)
    : parseProfilePage(body, username);
}

export async function getInstagramProfile(
  username: string,
): Promise<InstagramProfile> {
  const source = env.INSTAGRAM_PROFILE_PROVIDER;
  if (source === "mock") return mockProfile(username);
  const profile = await loadProfile(username, source);
  const allowsHost =
    source === "http" ? isConfiguredMediaHost : isInstagramMediaHost;
  function proxyImage(value: string) {
    const mediaUrl = parseMediaUrl(value, allowsHost);
    if (!mediaUrl) throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
    return `/media?src=${encodeURIComponent(mediaUrl.href)}`;
  }
  return {
    ...profile,
    profileImageUrl: proxyImage(profile.profileImageUrl),
    media: profile.media.map((item) => ({
      ...item,
      thumbnailUrl: proxyImage(item.thumbnailUrl),
    })),
    highlights: profile.highlights?.map((item) => ({
      ...item,
      coverUrl: proxyImage(item.coverUrl),
    })),
  };
}
