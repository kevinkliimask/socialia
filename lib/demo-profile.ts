import { MAX_PROFILE_MEDIA } from "./profile-limits";
import type { InstagramProfile } from "./schemas/profile";

export const DEMO_PROFILE: InstagramProfile = {
  username: "aero.archive",
  displayName: "Aero Archive",
  biography:
    "Tiny windows into brighter worlds.\nRetro tech, soft skies & @aero.archive.",
  profileImageUrl: "/demo/avatar.svg",
  postCount: 48,
  followerCount: 128_400,
  followingCount: 312,
  isPrivate: false,
  isVerified: true,
  categoryName: "Digital creator",
  profileLinks: [
    { kind: "threads", label: "@aero.archive" },
    { kind: "group", label: "Aero Club" },
  ],
  website: "https://example.com/aero-archive",
  media: Array.from({ length: MAX_PROFILE_MEDIA }, (_, index) => ({
    id: `demo-${index + 1}`,
    thumbnailUrl: `/demo/post-${index + 1}.svg`,
    type:
      index === 1 || index === 7 ? "video" : index === 3 ? "carousel" : "image",
  })),
  highlights: [
    { id: "sky", label: "Sky files", coverUrl: "/demo/highlight-sky.svg" },
    { id: "pixels", label: "Pixels", coverUrl: "/demo/highlight-pixels.svg" },
    { id: "places", label: "Places", coverUrl: "/demo/highlight-places.svg" },
    {
      id: "objects",
      label: "Objects",
      coverUrl: "/demo/highlight-objects.svg",
    },
  ],
};
