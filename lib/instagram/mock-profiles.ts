import { DEMO_PROFILE } from "@/lib/demo-profile";
import type { InstagramProfile } from "@/lib/schemas/profile";

type Variant = Omit<Partial<InstagramProfile>, "username">;

const demoHighlight = (index: number) => {
  const covers = ["sky", "pixels", "places", "objects"];
  return {
    id: `extra-${index}`,
    label: ["Travel", "Studio", "Q&A", "Friends", "Press", "Shop", "Food"][
      index % 7
    ],
    coverUrl: `/demo/highlight-${covers[index % covers.length]}.svg`,
  };
};

/**
 * Mock profiles for `INSTAGRAM_PROFILE_PROVIDER=mock`. Each one shows a
 * profile layout that real imports can produce.
 */
export const MOCK_PROFILE_VARIANTS: Record<string, Variant> = {
  // The smallest public profile: no name, bio, category, links or highlights.
  "minimal.demo": {
    displayName: "",
    biography: "",
    isVerified: false,
    categoryName: undefined,
    profileLinks: undefined,
    website: undefined,
    highlights: undefined,
    pronouns: undefined,
    postCount: 12,
    followerCount: 1,
    followingCount: 1,
  },
  "noname.demo": { displayName: "" },
  "dense.demo": {
    biography:
      "Building the next strange thing.\nWorking with @aero.archive.\nTallinn, everywhere, all at once.\nMore notes, links, and profile copy.\nOne final line of profile context.",
  },
  // Names, handles and counts at their longest.
  "long.demo": {
    displayName: "Aero Archive Collective of Very Bright and Distant Worlds",
    categoryName: "Science, technology & engineering",
    postCount: 2_345_678,
    followerCount: 1_234_567_890,
    followingCount: 7_500,
    pronouns: ["they", "them"],
  },
  "empty.demo": {
    postCount: 0,
    media: [],
    highlights: undefined,
  },
  "few.demo": {
    postCount: 2,
    media: DEMO_PROFILE.media.slice(0, 2),
  },
  "pinned.demo": {
    media: DEMO_PROFILE.media.map((item, index) =>
      index < 3 ? { ...item, isPinned: true } : item,
    ),
  },
  "highlights.demo": {
    highlights: [
      ...(DEMO_PROFILE.highlights ?? []),
      ...Array.from({ length: 4 }, (_, index) => demoHighlight(index)),
    ],
  },
  "one-highlight.demo": {
    highlights: DEMO_PROFILE.highlights?.slice(0, 1),
  },
  "links.demo": {
    biography:
      "Field notes on #retrotech and #pixelart.\nCollabs: @aero.archive",
    website: "https://linktr.ee/aero.archive",
    additionalLinkCount: 3,
  },
  "story.demo": {
    hasActiveStory: true,
    pronouns: ["she", "her"],
  },
  // Accented letters and Windows-1252 punctuation in every text size.
  "intl.demo": {
    displayName: "Ülle Õunapuu-Šimkūnaitė",
    categoryName: "Café & Bäckerei",
    biography:
      "Tallinn · Kraków · Zürich · İstanbul\n„Ærøskøbing“ — ½ price, 12€ ©\nŽiguli, Łódź, Ţară, ďábel, Ľudovít",
    pronouns: ["she", "her"],
    highlights: DEMO_PROFILE.highlights?.map((highlight, index) =>
      index === 0 ? { ...highlight, label: "Ålborg" } : highlight,
    ),
  },
  "memorial.demo": {
    isMemorialized: true,
    isVerified: false,
    profileLinks: undefined,
    highlights: undefined,
  },
};
