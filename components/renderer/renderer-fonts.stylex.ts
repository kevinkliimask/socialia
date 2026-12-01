import * as stylex from "@stylexjs/stylex";

/**
 * Font stacks for the medium and large text sizes. Windows 98 had a separate
 * bitmap drawing for each size, so its theme switches to the 10pt and 12pt
 * MS Sans Serif faces. The other themes keep one outline font for all sizes.
 */
export const rendererFonts = stylex.defineVars({
  medium: 'Tahoma, "Segoe UI", sans-serif',
  large: 'Tahoma, "Segoe UI", sans-serif',
});
