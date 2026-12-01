import * as stylex from "@stylexjs/stylex";

export const breakpoints = stylex.defineConsts({
  compact: "@media (max-width: 560px)",
  reducedMotion: "@media (prefers-reduced-motion: reduce)",
  stacked: "@media (max-width: 980px)",
});
