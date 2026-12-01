import * as stylex from "@stylexjs/stylex";
import { useId } from "react";
import { rendererStyles } from "@/components/renderer/renderer.styles";
import type { Theme } from "@/lib/schemas/settings";

export function InstagramIcon() {
  const gradientId = useId();
  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="geometricPrecision"
      aria-hidden="true"
      {...stylex.props(rendererStyles.instagramIcon)}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="4"
          y1="2"
          x2="20"
          y2="23"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#833ab4" />
          <stop offset=".42" stopColor="#c13584" />
          <stop offset=".7" stopColor="#fd1d1d" />
          <stop offset="1" stopColor="#fcb045" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="22"
        height="22"
        rx="5"
        fill={`url(#${gradientId})`}
      />
      <rect
        x="5.5"
        y="5.5"
        width="13"
        height="13"
        rx="3.5"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      />
      <circle
        cx="12"
        cy="12"
        r="3.2"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      />
      <rect x="16" y="6" width="2.25" height="2.25" fill="#fff" />
    </svg>
  );
}

export function VerifiedIcon({ theme }: { theme: Theme }) {
  if (theme === "win98") {
    return (
      <svg
        viewBox="0 0 20 20"
        shapeRendering="crispEdges"
        aria-hidden="true"
        {...stylex.props(rendererStyles.verified, rendererStyles.verifiedWin98)}
      >
        <rect width="20" height="20" fill="#c0c0c0" />
        <path d="M0 0h20v2H2v18H0Z" fill="#fff" />
        <path d="M18 2h2v18H0v-2h18Z" fill="#404040" />
        <rect x="3" y="3" width="14" height="14" fill="#000080" />
        <g {...stylex.props(rendererStyles.verifiedCheck)}>
          <rect x="5" y="8" width="2" height="4" />
          <rect x="7" y="10" width="2" height="4" />
          <rect x="9" y="8" width="2" height="4" />
          <rect x="11" y="6" width="2" height="4" />
          <rect x="13" y="4" width="2" height="4" />
        </g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 512 512"
      aria-hidden="true"
      {...stylex.props(rendererStyles.verified)}
    >
      <path
        d="m256 64 61-32 36 56 68 3 3 68 56 36-32 61 32 61-56 36-3 68-68 3-36 56-61-32-61 32-36-56-68-3-3-68-56-36 32-61-32-61 56-36 3-68 68-3 36-56 61 32Z"
        {...stylex.props(rendererStyles.verifiedBadge)}
      />
      <path
        d="m158 264 23-23 47 47 102-99 23 23-125 122-70-70Z"
        {...stylex.props(rendererStyles.verifiedCheck)}
      />
    </svg>
  );
}

/** Draws pixel art from `[x, y, width, height]` cells. */
function PixelGlyph({
  cells,
  size,
  style,
}: {
  cells: readonly (readonly [number, number, number, number])[];
  size: number;
  style: stylex.StyleXStyles;
}) {
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      {...stylex.props(style)}
    >
      {cells.map(([x, y, width, height]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={width} height={height} />
      ))}
    </svg>
  );
}

// A one-cell staircase, like the angle brackets in Windows 98 bitmap fonts.
const BACK_CELLS = [
  [6, 2, 1, 1],
  [5, 3, 1, 1],
  [4, 4, 1, 1],
  [3, 5, 1, 1],
  [4, 6, 1, 1],
  [5, 7, 1, 1],
  [6, 8, 1, 1],
] as const;

export function BackIcon() {
  return (
    <PixelGlyph cells={BACK_CELLS} size={11} style={rendererStyles.backIcon} />
  );
}

const LINK_CELLS = [
  [2, 2, 3, 1],
  [1, 3, 1, 5],
  [2, 8, 3, 1],
  [7, 2, 3, 1],
  [10, 3, 1, 5],
  [7, 8, 3, 1],
  [4, 5, 4, 1],
] as const;

export function LinkIcon() {
  return (
    <PixelGlyph cells={LINK_CELLS} size={12} style={rendererStyles.linkGlyph} />
  );
}

const SCROLL_ARROW_CELLS = {
  up: [
    [2, 1, 1, 1],
    [1, 2, 3, 1],
    [0, 3, 5, 1],
  ],
  down: [
    [0, 1, 5, 1],
    [1, 2, 3, 1],
    [2, 3, 1, 1],
  ],
} as const;

export function ScrollArrowIcon({ direction }: { direction: "up" | "down" }) {
  return (
    <PixelGlyph
      cells={SCROLL_ARROW_CELLS[direction]}
      size={5}
      style={rendererStyles.scrollIcon}
    />
  );
}

// The close button glyph from the Windows 98 title bar.
const CLOSE_CELLS = [
  [0, 0, 2, 1],
  [6, 0, 2, 1],
  [1, 1, 2, 1],
  [5, 1, 2, 1],
  [2, 2, 4, 1],
  [3, 3, 2, 1],
  [2, 4, 4, 1],
  [1, 5, 2, 1],
  [5, 5, 2, 1],
  [0, 6, 2, 1],
  [6, 6, 2, 1],
] as const;

export function MoreIcon() {
  return (
    <svg
      viewBox="0 0 28 12"
      shapeRendering="crispEdges"
      aria-hidden="true"
      {...stylex.props(rendererStyles.moreIcon)}
    >
      <rect x="1" y="4" width="4" height="4" />
      <rect x="12" y="4" width="4" height="4" />
      <rect x="23" y="4" width="4" height="4" />
    </svg>
  );
}

export function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      {...stylex.props(rendererStyles.profileNavIcon)}
    >
      <path d="M10 3h4v2h2v2h2v8h2v3H4v-3h2V7h2V5h2V3Zm0 18h4" />
    </svg>
  );
}

export function PersonPlusIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      {...stylex.props(rendererStyles.addPersonIcon)}
    >
      <path
        d="M7 4h6v6H7zM3 21v-5l4-3h6l3 3v5z"
        {...stylex.props(rendererStyles.iconFill)}
      />
      <path
        d="M19 6h2v3h3v2h-3v3h-2v-3h-3V9h3z"
        {...stylex.props(rendererStyles.iconFill)}
      />
    </svg>
  );
}

export function ThreadsIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...stylex.props(rendererStyles.linkIcon)}
    >
      <path d="M16.8 11.2c-.2-4-2-6.2-5.3-6.2C7.7 5 5.4 7.8 5.4 12s2.3 7 6.4 7c3.2 0 5.4-1.7 5.4-4.2 0-2.2-1.7-3.6-4.4-3.6-2.3 0-3.7 1-3.7 2.6 0 1.4 1.1 2.3 2.6 2.3 2.8 0 4.8-2.2 4.8-5.6" />
    </svg>
  );
}

export function GroupIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...stylex.props(rendererStyles.linkIcon)}
    >
      <path d="M8.5 16H6l-3 2v-4.3A5.6 5.6 0 0 1 2 10.5C2 7.5 4.8 5 8.3 5c2.7 0 5 1.5 5.9 3.6" />
      <path d="M15.3 8c3.7 0 6.7 2.4 6.7 5.5 0 1.2-.5 2.3-1.3 3.2V21l-3.2-2h-2.2c-3.7 0-6.7-2.4-6.7-5.5S11.6 8 15.3 8Z" />
    </svg>
  );
}

const TAB_GLYPHS = {
  grid: (
    <path
      d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"
      {...stylex.props(rendererStyles.iconFill)}
    />
  ),
  reels: (
    <>
      <path
        d="M3 5h18v15H3zM3 10h18m-14-5 3 5m4-5 3 5"
        {...stylex.props(rendererStyles.iconStroke)}
      />
      <path d="m10 12 6 3-6 3z" {...stylex.props(rendererStyles.iconFill)} />
    </>
  ),
  reposts: (
    <path
      d="M3 6h13V3l5 5-5 5v-3H3zM21 18H8v3l-5-5 5-5v3h13z"
      {...stylex.props(rendererStyles.iconFill)}
    />
  ),
  tagged: (
    <>
      <path d="M4 4h16v16H4z" {...stylex.props(rendererStyles.iconStroke)} />
      <path
        d="M10 7h4v5h-4zM7 18v-2l3-3h4l3 3v2z"
        {...stylex.props(rendererStyles.iconFill)}
      />
    </>
  ),
};

export function ProfileTabs() {
  return (
    <div {...stylex.props(rendererStyles.tabs)} aria-hidden="true">
      {Object.entries(TAB_GLYPHS).map(([name, glyph]) => (
        <div
          key={name}
          {...stylex.props(
            rendererStyles.tab,
            name === "grid" && rendererStyles.activeTab,
          )}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            shapeRendering="crispEdges"
            {...stylex.props(rendererStyles.tabIcon)}
          >
            {glyph}
          </svg>
        </div>
      ))}
    </div>
  );
}

export function MediaIndicator({
  type,
  isPinned,
}: {
  type: "image" | "video" | "carousel";
  isPinned?: boolean;
}) {
  if (isPinned) {
    return (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        {...stylex.props(
          rendererStyles.mediaIndicator,
          rendererStyles.pinIndicator,
        )}
      >
        <path d="M9 2h6v2h-1v6l3 3v2h-4v7h-2v-7H7v-2l3-3V4H9Z" />
      </svg>
    );
  }
  if (type === "image") return null;
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      {...stylex.props(rendererStyles.mediaIndicator)}
    >
      {type === "video" ? (
        <path
          d="M7 5v14l12-7Z"
          {...stylex.props(rendererStyles.videoIndicatorPath)}
        />
      ) : (
        <path d="M7 3h14v14H7ZM3 7v14h14" />
      )}
    </svg>
  );
}

export function EmptyGridIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      {...stylex.props(rendererStyles.emptyGridIcon)}
    >
      <path d="M8 6 10 3h4l2 3h5v13H3V6Z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </svg>
  );
}

export function WindowControls({ theme }: { theme: Theme }) {
  return (
    <div {...stylex.props(rendererStyles.titleControls)} aria-hidden="true">
      {(["minimize", "maximize", "close"] as const).map((control) => (
        <span
          key={control}
          {...stylex.props(
            rendererStyles.titleControl,
            theme === "winxp" && rendererStyles.titleControlWinXp,
            theme === "winxp" &&
              control === "close" &&
              rendererStyles.titleControlWinXpClose,
            theme === "win7" && rendererStyles.titleControlWin7,
            theme === "win7" &&
              control === "close" &&
              rendererStyles.titleControlWin7Close,
          )}
        >
          {control === "minimize" ? (
            <span {...stylex.props(rendererStyles.minimizeGlyph)} />
          ) : control === "maximize" ? (
            <span {...stylex.props(rendererStyles.maximizeGlyph)} />
          ) : theme === "win98" ? (
            <PixelGlyph
              cells={CLOSE_CELLS}
              size={8}
              style={rendererStyles.closeIcon}
            />
          ) : (
            <span {...stylex.props(rendererStyles.closeGlyph)}>×</span>
          )}
        </span>
      ))}
    </div>
  );
}
