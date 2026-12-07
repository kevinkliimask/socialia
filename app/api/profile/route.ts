import { getInstagramProfile } from "@/lib/instagram/provider";
import {
  InstagramProviderError,
  providerMessages,
} from "@/lib/instagram/response";
import { rateLimit } from "@/lib/rate-limit";
import {
  InstagramInputError,
  normalizeInstagramUsername,
} from "@/lib/schemas/input";

const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
export const maxDuration = 60;

export async function GET(request: Request) {
  const limited = await rateLimit(request, "profile");
  if (limited) return limited;
  try {
    const username = normalizeInstagramUsername(
      new URL(request.url).searchParams.get("username"),
    );
    const profile = await getInstagramProfile(username);
    return Response.json(profile, {
      headers: {
        ...headers,
        "Vercel-CDN-Cache-Control": "public, s-maxage=300",
      },
    });
  } catch (error) {
    if (error instanceof InstagramInputError)
      return Response.json(
        { message: error.message },
        { status: 400, headers },
      );
    if (error instanceof InstagramProviderError) {
      const status = {
        NOT_FOUND: 404,
        MOCK_PROFILE_NOT_FOUND: 404,
        PRIVATE_PROFILE: 403,
        RATE_LIMITED: 503,
        IMPORT_ALLOWANCE_REACHED: 503,
        UPSTREAM_LOGIN_REQUIRED: 503,
        PROVIDER_NOT_CONFIGURED: 503,
        PROVIDER_UNAVAILABLE: 502,
      }[error.code];
      return Response.json({ message: error.message }, { status, headers });
    }
    return Response.json(
      { message: providerMessages.PROVIDER_UNAVAILABLE },
      { status: 502, headers },
    );
  }
}
