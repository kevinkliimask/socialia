import * as stylex from "@stylexjs/stylex";
import { memo, type ReactNode } from "react";
import { rendererStyles } from "@/components/renderer/renderer.styles";
import {
  BackIcon,
  BellIcon,
  GroupIcon,
  InstagramIcon,
  MediaIndicator,
  MoreIcon,
  PersonPlusIcon,
  ProfileTabs,
  ThreadsIcon,
  VerifiedIcon,
  WindowControls,
} from "@/components/renderer/renderer-icons";
import { formatCount } from "@/lib/format-count";
import type { InstagramProfile } from "@/lib/schemas/profile";
import type { Theme } from "@/lib/schemas/settings";

const MENU_ITEMS = ["File", "Edit", "View", "Options", "Help"] as const;
const PROFILE_MENTION_PATTERN =
  /@[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])?/g;

function BiographyText({ text }: { text: string }) {
  const segments: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(PROFILE_MENTION_PATTERN)) {
    segments.push(
      text.slice(cursor, match.index),
      <span key={match.index} {...stylex.props(rendererStyles.bioMention)}>
        {match[0]}
      </span>,
    );
    cursor = match.index + match[0].length;
  }
  segments.push(text.slice(cursor));
  return segments;
}

interface ProfileWindowProps {
  profile: InstagramProfile;
  theme: Theme;
}

function ProfileHeader({ profile, theme }: ProfileWindowProps) {
  const displayName = profile.displayName.trim();
  const stats = [
    ["posts", profile.postCount],
    ["followers", profile.followerCount],
    ["following", profile.followingCount],
  ] as const;
  return (
    <>
      <div {...stylex.props(rendererStyles.usernameRow)}>
        <span {...stylex.props(rendererStyles.profileNav)} aria-hidden="true">
          <BackIcon />
        </span>
        <div {...stylex.props(rendererStyles.handle)}>
          <span {...stylex.props(rendererStyles.handleText)}>
            {profile.username}
          </span>
          {profile.isVerified ? <VerifiedIcon theme={theme} /> : null}
        </div>
        <div
          {...stylex.props(rendererStyles.profileNavActions)}
          aria-hidden="true"
        >
          <span {...stylex.props(rendererStyles.profileNav)}>
            <BellIcon />
          </span>
          <span {...stylex.props(rendererStyles.profileNav)}>
            <MoreIcon />
          </span>
        </div>
      </div>
      <div {...stylex.props(rendererStyles.overview)}>
        <div {...stylex.props(rendererStyles.avatar)}>
          <img
            src={profile.profileImageUrl}
            alt=""
            crossOrigin="anonymous"
            {...stylex.props(rendererStyles.avatarImage)}
          />
        </div>
        <div {...stylex.props(rendererStyles.profileMain)}>
          {displayName ? (
            <strong {...stylex.props(rendererStyles.displayName)}>
              {displayName}
            </strong>
          ) : null}
          <div {...stylex.props(rendererStyles.stats)}>
            {stats.map(([label, value]) => (
              <div key={label} {...stylex.props(rendererStyles.stat)}>
                <span
                  {...stylex.props(
                    rendererStyles.statText,
                    rendererStyles.statValue,
                  )}
                >
                  {formatCount(value)}
                </span>
                <span
                  {...stylex.props(
                    rendererStyles.statText,
                    rendererStyles.statLabel,
                  )}
                >
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div {...stylex.props(rendererStyles.details)}>
        {profile.categoryName ? (
          <p {...stylex.props(rendererStyles.category)}>
            {profile.categoryName}
          </p>
        ) : null}
        <p {...stylex.props(rendererStyles.bio)}>
          <BiographyText text={profile.biography} />
        </p>
        {profile.website ? (
          <span {...stylex.props(rendererStyles.website)}>
            {profile.website
              .replace(/^https?:\/\/(?:www\.)?/, "")
              .replace(/\/$/, "")}
          </span>
        ) : null}
        {profile.profileLinks?.length ? (
          <div {...stylex.props(rendererStyles.profileLinks)}>
            {profile.profileLinks.map((link) => (
              <span
                key={`${link.kind}-${link.label}`}
                {...stylex.props(rendererStyles.profileLink)}
              >
                {link.kind === "threads" ? <ThreadsIcon /> : <GroupIcon />}
                {link.label}
              </span>
            ))}
          </div>
        ) : null}
        <div {...stylex.props(rendererStyles.actions)} aria-hidden="true">
          {["Follow", "Message", "Discover"].map((label) => (
            <span
              key={label}
              {...stylex.props(
                rendererStyles.action,
                theme === "winxp" && rendererStyles.actionWinXp,
                theme === "winxp" &&
                  label === "Follow" &&
                  rendererStyles.followWinXp,
                label === "Discover" && rendererStyles.addPerson,
                theme === "win7" && rendererStyles.actionWin7,
              )}
            >
              {label === "Discover" ? <PersonPlusIcon /> : label}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

function ProfileGallery({ profile }: { profile: InstagramProfile }) {
  return (
    <>
      {profile.highlights?.length ? (
        <div {...stylex.props(rendererStyles.highlights)}>
          {profile.highlights.map((highlight) => (
            <div key={highlight.id} {...stylex.props(rendererStyles.highlight)}>
              <span {...stylex.props(rendererStyles.highlightCover)}>
                <img
                  src={highlight.coverUrl}
                  alt=""
                  crossOrigin="anonymous"
                  {...stylex.props(rendererStyles.highlightImage)}
                />
              </span>
              <small {...stylex.props(rendererStyles.highlightLabel)}>
                {highlight.label}
              </small>
            </div>
          ))}
        </div>
      ) : null}
      <ProfileTabs />
      <div {...stylex.props(rendererStyles.gridFrame)}>
        <div {...stylex.props(rendererStyles.postGrid)}>
          {profile.media.map((item) => (
            <div key={item.id} {...stylex.props(rendererStyles.postTile)}>
              <img
                key={item.thumbnailUrl}
                src={item.thumbnailUrl}
                alt=""
                crossOrigin="anonymous"
                {...stylex.props(rendererStyles.postImage)}
                onError={(event) => {
                  event.currentTarget.hidden = true;
                }}
              />
              <MediaIndicator type={item.type} />
            </div>
          ))}
        </div>
        <div {...stylex.props(rendererStyles.scroll)} aria-hidden="true">
          <span {...stylex.props(rendererStyles.scrollArrow)}>▲</span>
          <span {...stylex.props(rendererStyles.scrollTrack)} />
          <span {...stylex.props(rendererStyles.scrollArrow)}>▼</span>
        </div>
      </div>
    </>
  );
}

export const ProfileWindow = memo(function ProfileWindow({
  profile,
  theme,
}: ProfileWindowProps) {
  return (
    <div
      {...stylex.props(
        rendererStyles.window,
        theme === "win98" && rendererStyles.windowWin98,
        theme === "winxp" && rendererStyles.windowWinXp,
        theme === "win7" && rendererStyles.windowWin7,
      )}
    >
      <div
        {...stylex.props(
          rendererStyles.titleBar,
          theme === "winxp" && rendererStyles.titleBarWinXp,
          theme === "win7" && rendererStyles.titleBarWin7,
        )}
      >
        <div
          {...stylex.props(
            rendererStyles.titleBarText,
            theme === "win7" && rendererStyles.titleBarTextWin7,
          )}
        >
          <span {...stylex.props(rendererStyles.appIcon)}>
            <InstagramIcon />
          </span>
          Instagram.exe
        </div>
        <WindowControls theme={theme} />
      </div>
      <div
        {...stylex.props(
          rendererStyles.windowBody,
          theme === "win98" && rendererStyles.windowBodyWin98,
          theme === "winxp" && rendererStyles.windowBodyWinXp,
          theme === "win7" && rendererStyles.windowBodyWin7,
        )}
      >
        <div
          aria-hidden="true"
          {...stylex.props(
            rendererStyles.menuBar,
            theme === "win98" && rendererStyles.win98Surface,
            theme === "winxp" && rendererStyles.winXpSurface,
            theme === "win7" && rendererStyles.win7Surface,
          )}
        >
          {MENU_ITEMS.map((label) => (
            <span key={label}>
              <u>{label[0]}</u>
              {label.slice(1)}
            </span>
          ))}
        </div>
        <ProfileHeader profile={profile} theme={theme} />
        <ProfileGallery profile={profile} />
      </div>
    </div>
  );
});
