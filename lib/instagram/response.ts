import { z } from "zod";
import { readCappedBytes } from "@/lib/read-capped-body";
import { instagramProfileSchema } from "@/lib/schemas/profile";

export const providerMessages = {
  NOT_FOUND: "That public profile could not be found.",
  MOCK_PROFILE_NOT_FOUND:
    "Mock mode only imports demo profiles. Try @aero.archive.",
  PRIVATE_PROFILE: "That profile is private, so Socialia cannot import it.",
  RATE_LIMITED:
    "The provider is limiting profile lookups. Please wait a moment and try again.",
  IMPORT_ALLOWANCE_REACHED:
    "The profile import allowance has been reached. You can still download the current preview.",
  UPSTREAM_LOGIN_REQUIRED:
    "Instagram requires sign-in for requests from this server. You can still download the current preview.",
  PROVIDER_NOT_CONFIGURED:
    "Live Instagram import is not configured on this deployment.",
  PROVIDER_UNAVAILABLE:
    "Instagram did not return a usable public profile. Please try again later.",
};

export class InstagramProviderError extends Error {
  constructor(readonly code: keyof typeof providerMessages) {
    super(providerMessages[code]);
  }
}

export function parseAdapterProfile(payload: unknown, username: string) {
  const profile = instagramProfileSchema.parse(payload);
  if (profile.username.toLowerCase() !== username.toLowerCase()) {
    throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
  }
  if (profile.isPrivate) throw new InstagramProviderError("PRIVATE_PROFILE");
  return profile;
}

const adapterError = z.object({
  error: z.object({
    code: z.enum([
      "NOT_FOUND",
      "PRIVATE_PROFILE",
      "RATE_LIMITED",
      "PROVIDER_NOT_CONFIGURED",
    ]),
  }),
});

export async function readProfileBody(
  response: Response,
  source: "http" | "scrape",
): Promise<string> {
  const status = response.status;
  if (
    status === 404 ||
    status === 429 ||
    (!response.ok && source === "scrape")
  ) {
    await response.body?.cancel();
    if (source === "http" && status === 404)
      throw new InstagramProviderError("NOT_FOUND");
    if (status === 429) throw new InstagramProviderError("RATE_LIMITED");
    const location = response.headers.get("location");
    if (location && status >= 300 && status < 400) {
      const target = URL.parse(location, "https://www.instagram.com");
      if (
        target?.origin === "https://www.instagram.com" &&
        /^\/accounts\/login\/?$/.test(target.pathname)
      ) {
        throw new InstagramProviderError("UPSTREAM_LOGIN_REQUIRED");
      }
    }
    throw new InstagramProviderError("PROVIDER_UNAVAILABLE");
  }
  const bytes = await readCappedBytes(
    response.body,
    source === "http" ? 1_000_000 : 3_000_000,
    response.headers.get("content-length"),
  );
  const body = new TextDecoder().decode(bytes);
  if (!response.ok) {
    const error = adapterError.safeParse(JSON.parse(body));
    throw new InstagramProviderError(
      error.success ? error.data.error.code : "PROVIDER_UNAVAILABLE",
    );
  }
  return body;
}
