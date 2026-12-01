"use server";

import { getInstagramProfile } from "@/lib/instagram/provider";
import {
  InstagramProviderError,
  providerMessages,
} from "@/lib/instagram/response";
import {
  InstagramInputError,
  normalizeInstagramUsername,
} from "@/lib/schemas/input";
import type { InstagramProfile } from "@/lib/schemas/profile";

type LookupResult =
  | { ok: true; profile: InstagramProfile }
  | { ok: false; message: string };

export async function lookupInstagramProfile(
  rawInput: string,
): Promise<LookupResult> {
  try {
    const profile = await getInstagramProfile(
      normalizeInstagramUsername(rawInput),
    );
    return { ok: true, profile };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof InstagramInputError ||
        error instanceof InstagramProviderError
          ? error.message
          : providerMessages.PROVIDER_UNAVAILABLE,
    };
  }
}
