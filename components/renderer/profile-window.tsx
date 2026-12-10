import * as stylex from "@stylexjs/stylex";
import { memo, type ReactNode } from "react";
import { rendererStyles } from "@/components/renderer/renderer.styles";
import {
  BackIcon,
  BellIcon,
  EmptyGridIcon,
  GroupIcon,
  InstagramIcon,
  LinkIcon,
  MediaIndicator,
  MoreIcon,
  PersonPlusIcon,
  ProfileTabs,
  ScrollArrowIcon,
  ThreadsIcon,
  VerifiedIcon,
  WindowControls,
} from "@/components/renderer/renderer-icons";
import { formatCount } from "@/lib/format-count";
import type { InstagramProfile } from "@/lib/schemas/profile";
import type { Theme } from "@/lib/schemas/settings";

const MENU_ITEMS = ["File", "Edit", "View", "Options", "Help"] as const;
// Instagram links @mentions and #hashtags in a bio.
const BIO_LINK_PATTERN =
  /@[A-Za-z0-9_](?:[A-Za-z0-9._]{0,28}[A-Za-z0-9_])?|#[\p{L}\p{N}_]+/gu;

function BiographyText({ text }: { text: string }) {
  const segments: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(BIO_LINK_PATTERN)) {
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
  const pronouns = profile.pronouns?.join("/");
  const stats = [
    [profile.postCount === 1 ? "post" : "posts", profile.postCount],
    [
      profile.followerCount === 1 ? "follower" : "followers",
      profile.followerCount,
    ],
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
        <div
          {...stylex.props(
            rendererStyles.avatar,
            profile.hasActiveStory && rendererStyles.storyAvatar,
          )}
        >
          <img
            src={profile.profileImageUrl}
            alt=""
            crossOrigin="anonymous"
            {...stylex.props(
              rendererStyles.avatarImage,
              profile.hasActiveStory && rendererStyles.storyAvatarImage,
            )}
          />
        </div>
        <div {...stylex.props(rendererStyles.profileMain)}>
          {profile.isMemorialized ? (
            <span {...stylex.props(rendererStyles.remembering)}>
              Remembering
            </span>
          ) : null}
          {displayName || pronouns ? (
            <div {...stylex.props(rendererStyles.nameRow)}>
              {displayName ? (
                <strong {...stylex.props(rendererStyles.displayName)}>
                  {displayName}
                </strong>
              ) : null}
              {pronouns ? (
                <span {...stylex.props(rendererStyles.pronouns)}>
                  {pronouns}
                </span>
              ) : null}
            </div>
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
            <LinkIcon />
            <span {...stylex.props(rendererStyles.websiteUrl)}>
              {profile.website
                .replace(/^https?:\/\/(?:www\.)?/, "")
                .replace(/\/$/, "")}
            </span>
            {profile.additionalLinkCount ? (
              <span {...stylex.props(rendererStyles.websiteMore)}>
                and {profile.additionalLinkCount} more
              </span>
            ) : null}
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
      <div
        {...stylex.props(
          rendererStyles.gridFrame,
          !profile.media.length && rendererStyles.gridFrameEmpty,
        )}
      >
        {profile.media.length ? (
          <ProfileGrid media={profile.media} />
        ) : (
          <div {...stylex.props(rendererStyles.emptyGrid)}>
            <EmptyGridIcon />
            No posts yet
          </div>
        )}
      </div>
    </>
  );
}

function ProfileGrid({ media }: { media: InstagramProfile["media"] }) {
  const rows = Math.ceil(media.length / 3);
  // Three rows fill the frame. Four rows are taller than the frame so only the
  // top third of the fourth row shows through the clipped grid.
  const layout = rows >= 4 ? "peek" : rows === 3 ? "fill" : "natural";
  return (
    <>
      <div
        {...stylex.props(
          rendererStyles.postGrid,
          layout === "fill" && rendererStyles.postGridFill,
          layout === "peek" && rendererStyles.postGridPeek,
        )}
      >
        {media.map((item) => (
          <div
            key={item.id}
            {...stylex.props(
              rendererStyles.postTile,
              layout !== "natural" && rendererStyles.postTileFill,
            )}
          >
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
            <MediaIndicator type={item.type} isPinned={item.isPinned} />
          </div>
        ))}
      </div>
      <div {...stylex.props(rendererStyles.scroll)} aria-hidden="true">
        <span {...stylex.props(rendererStyles.scrollArrow)}>
          <ScrollArrowIcon direction="up" />
        </span>
        <span {...stylex.props(rendererStyles.scrollTrack)} />
        <span {...stylex.props(rendererStyles.scrollArrow)}>
          <ScrollArrowIcon direction="down" />
        </span>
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
