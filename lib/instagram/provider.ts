import "server-only";

import { DEMO_PROFILE } from "@/lib/demo-profile";
import {
  isConfiguredMediaHost,
  isInstagramMediaHost,
  parseMediaUrl,
} from "@/lib/instagram/media-hosts";
import {
  InstagramProviderError,
  parseAdapterProfile,
  readProfileResponse,
} from "@/lib/instagram/response";
import { parseInstagramWebProfile } from "@/lib/instagram/scrape-parser";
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

function adapterRequest() {
  const endpoint = process.env.INSTAGRAM_PROFILE_API_URL;
  const token = process.env.INSTAGRAM_PROFILE_API_TOKEN;
  if (!token || !endpoint || !URL.canParse(endpoint)) {
    throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
  }
  const url = new URL(endpoint);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
  }
  return { url, headers: { Authorization: `Bearer ${token}` } };
}

function instagramRequest(username: string) {
  return {
    url: new URL("https://www.instagram.com/api/v1/users/web_profile_info/"),
    headers: {
      "Accept-Language": "en-US,en;q=0.8",
      Referer: `https://www.instagram.com/${username}/`,
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Socialia/1.0",
      "X-IG-App-ID": "936619743392459",
    },
  };
}

export async function getInstagramProfile(
  username: string,
): Promise<InstagramProfile> {
  const source = process.env.INSTAGRAM_PROFILE_PROVIDER || "scrape";
  if (source === "mock") return mockProfile(username);
  if (source !== "http" && source !== "scrape") {
    throw new InstagramProviderError("PROVIDER_NOT_CONFIGURED");
  }

  const { url, headers } =
    source === "http" ? adapterRequest() : instagramRequest(username);
  url.searchParams.set("username", username);
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    headers: { Accept: "application/json", ...headers },
    redirect: "error",
    signal: AbortSignal.timeout(source === "http" ? 6_000 : 8_000),
  });
  const payload = await readProfileResponse(response, source);
  const profile =
    source === "http"
      ? parseAdapterProfile(payload, username)
      : parseInstagramWebProfile(payload, username);
  if (!profile) throw new InstagramProviderError("NOT_FOUND");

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
