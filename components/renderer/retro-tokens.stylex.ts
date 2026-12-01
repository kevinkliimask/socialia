import * as stylex from "@stylexjs/stylex";

export const retroTokens = stylex.defineConsts({
  raisedShadow:
    "inset -1px -1px #0a0a0a, inset 1px 1px #fff, inset -2px -2px #808080, inset 2px 2px #dfdfdf",
  selectedPattern: "repeating-conic-gradient(#dfdfdf 0 25%, #c0c0c0 0 50%)",
  selectedShadow: "inset 2px 2px #808080, inset -1px -1px #fff",
});
