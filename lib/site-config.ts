import type { Metadata } from "next";
import { env } from "@/lib/env";

export const siteConfig = {
  name: "Socialia",
  description:
    "Turn a public Instagram profile into a downloadable retro Windows desktop story.",
  url: env.NEXT_PUBLIC_SITE_URL,
  creator: "Kevin Klemetski",
  creatorUrl: "https://klmsk.dev/",
  themeColor: "#e9fbff",
  indexingEnabled: env.NEXT_PUBLIC_INDEXING_ENABLED,
} as const;

export const publicPages = {
  "/": {
    title: "Socialia — Retro Instagram story maker",
    description: siteConfig.description,
  },
  "/credits": {
    title: "Credits · Socialia",
    description:
      "Explore the Windows interface references and bitmap font used in Socialia’s retro Instagram artwork.",
  },
};

export function pageMetadata(path: keyof typeof publicPages): Metadata {
  const { title, description } = publicPages[path];
  const image = {
    url: "/social-card.png",
    width: 1200,
    height: 630,
    alt: "Socialia’s retro Instagram profile preview in a desktop window",
  };
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: {
      index: siteConfig.indexingEnabled,
      follow: siteConfig.indexingEnabled,
    },
    openGraph: {
      type: "website",
      siteName: siteConfig.name,
      url: path,
      title,
      description,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
