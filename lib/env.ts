import "server-only";

import { z } from "zod";
import { THEME_IDS } from "@/lib/schemas/settings";

const theme = z.enum(THEME_IDS);
const enabledWindowsStylesSchema = z
  .string()
  .prefault("win98")
  .transform((value) => [
    ...new Set(
      value
        .split(",")
        .map((style) => style.trim())
        .filter(Boolean),
    ),
  ])
  .pipe(z.tuple([theme], theme));

const schema = z.object({
  ENABLED_WINDOWS_STYLES: enabledWindowsStylesSchema,
  NEXT_PUBLIC_SITE_URL: z
    .url({ protocol: /^https?$/ })
    .transform((value) => new URL("/", value)),
  NEXT_PUBLIC_INDEXING_ENABLED: z
    .enum(["true", "false"])
    .transform((value) => value === "true"),
});

const productionDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const env = schema.parse({
  ENABLED_WINDOWS_STYLES: process.env.ENABLED_WINDOWS_STYLES,
  NEXT_PUBLIC_SITE_URL:
    process.env.NEXT_PUBLIC_SITE_URL ||
    (productionDomain
      ? `https://${productionDomain}`
      : "http://localhost:3000"),
  NEXT_PUBLIC_INDEXING_ENABLED:
    process.env.NEXT_PUBLIC_INDEXING_ENABLED ??
    (process.env.VERCEL_ENV === "preview" ? "false" : "true"),
});
