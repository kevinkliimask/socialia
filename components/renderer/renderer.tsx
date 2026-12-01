import * as stylex from "@stylexjs/stylex";
import { memo, type Ref } from "react";
import { ProfileWindow } from "@/components/renderer/profile-window";
import {
  rendererStyles,
  win7Fonts,
  win98Fonts,
} from "@/components/renderer/renderer.styles";
import type { InstagramProfile } from "@/lib/schemas/profile";
import type { RenderSettings } from "@/lib/schemas/settings";

export const StoryRenderer = memo(function StoryRenderer({
  profile,
  settings,
  storyRef,
}: {
  profile: InstagramProfile;
  settings: RenderSettings;
  storyRef: Ref<HTMLDivElement>;
}) {
  const theme = settings.theme;
  const gradient =
    settings.backgroundGradient && settings.backgroundColor !== "transparent";

  return (
    <div
      ref={storyRef}
      role="img"
      aria-label={`Retro Instagram profile artwork for ${profile.username}`}
      aria-description={[
        profile.displayName.trim(),
        profile.isVerified && "Verified profile",
        `${profile.postCount} posts, ${profile.followerCount} followers, ${profile.followingCount} following`,
        profile.biography,
        profile.website,
      ]
        .filter(Boolean)
        .join(". ")}
      {...stylex.props(
        rendererStyles.canvas,
        rendererStyles.canvasColor(settings.backgroundColor),
        theme === "win98" && rendererStyles.canvasWin98,
        theme === "win98" && win98Fonts,
        theme === "win7" && rendererStyles.canvasWin7,
        theme === "win7" && win7Fonts,
        gradient && rendererStyles.gradientCanvas(settings.backgroundColor),
      )}
    >
      {gradient ? (
        <div
          {...stylex.props(rendererStyles.canvasOverlay)}
          aria-hidden="true"
        />
      ) : null}
      <ProfileWindow profile={profile} theme={theme} />
    </div>
  );
});
