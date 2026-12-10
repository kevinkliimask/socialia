import * as stylex from "@stylexjs/stylex";
import { breakpoints } from "@/styles/breakpoints.stylex";
import { colors } from "@/styles/tokens.stylex";

const pulse = stylex.keyframes({
  "0%, 100%": { opacity: 1 },
  "50%": { opacity: 0.35 },
});

export const generatorStyles = stylex.create({
  shell: {
    alignItems: "start",
    backdropFilter: "blur(14px)",
    display: "grid",
    gridTemplateColumns: {
      default: "370px minmax(0, 530px)",
      [breakpoints.stacked]: "1fr",
    },
    marginBlock: {
      default: "clamp(18px, 4vh, 40px)",
      [breakpoints.compact]: 18,
    },
    marginInline: "auto",
    overflow: "clip",
    padding: 0,
    width: "min(100%, 900px)",
  },
  controls: {
    alignSelf: "stretch",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    padding: {
      default: 24,
      [breakpoints.compact]: 17,
    },
  },
  heading: {
    marginBottom: 24,
  },
  headingTitle: {
    fontSize: 27,
    letterSpacing: "-0.04em",
    lineHeight: 1.15,
    margin: 0,
  },
  headingCopy: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 1.5,
    marginBottom: 0,
    marginInline: 0,
    marginTop: 7,
  },
  fieldLabel: {
    color: "#294e58",
    fontSize: 12,
    fontWeight: 700,
  },
  inputRow: {
    display: "flex",
    flexWrap: {
      default: "nowrap",
      [breakpoints.compact]: "wrap",
    },
    gap: 8,
    marginTop: 8,
  },
  inputField: {
    flex: 1,
    flexBasis: {
      default: "auto",
      [breakpoints.compact]: "100%",
    },
    minWidth: 0,
    position: "relative",
    width: {
      default: null,
      [breakpoints.compact]: "100%",
    },
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    color: colors.ink,
    fontSize: 13,
    lineHeight: "20px",
    minHeight: 46,
    minWidth: 0,
    paddingBottom: 0,
    paddingLeft: 34,
    paddingRight: 12,
    paddingTop: 0,
    width: "100%",
  },
  formControl: {
    borderColor: {
      default: "#a8c3c9",
      ":focus": colors.accent,
    },
    borderStyle: "solid",
    borderWidth: 1,
    boxShadow: {
      default: "none",
      ":focus": "0 0 0 3px rgba(8, 127, 153, 0.13)",
    },
    boxSizing: "border-box",
    outline: "none",
  },
  inputAt: {
    alignItems: "center",
    color: "#51737b",
    display: "flex",
    fontSize: 13,
    fontWeight: 700,
    insetBlock: 0,
    left: 12,
    lineHeight: "20px",
    pointerEvents: "none",
    position: "absolute",
    zIndex: 1,
  },
  importButton: {
    flex: "none",
    paddingInline: 17,
    width: {
      default: null,
      [breakpoints.compact]: "100%",
    },
  },
  formMessage: {
    alignItems: "center",
    display: "flex",
    fontSize: 11,
    lineHeight: 1.35,
    margin: 0,
    minHeight: 24,
    paddingTop: 2,
  },
  helper: {
    color: "#536c73",
  },
  fieldError: {
    color: "#a33843",
    fontWeight: 700,
  },
  controlSection: {
    marginTop: 20,
  },
  field: {
    display: "block",
  },
  select: {
    appearance: "none",
    backgroundColor: "white",
    backgroundImage:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='13' height='8' viewBox='0 0 13 8'%3E%3Cpath d='m1 1 5.5 5.5L12 1' fill='none' stroke='%23193f49' stroke-width='1'/%3E%3C/svg%3E\")",
    backgroundPosition: "right 14px center",
    backgroundRepeat: "no-repeat",
    backgroundSize: "13px 8px",
    borderRadius: 7,
    color: "#193f49",
    fontSize: 13,
    marginTop: 6,
    minHeight: 42,
    paddingLeft: 10,
    paddingRight: 44,
    width: "100%",
  },
  colorPicker: {
    borderWidth: 0,
    marginBottom: 0,
    marginInline: 0,
    marginTop: 16,
    padding: 0,
  },
  colorPickerWithoutThemeSelector: {
    marginTop: 0,
  },
  colorGrid: {
    display: "grid",
    gap: {
      default: 6,
      [breakpoints.compact]: 4,
    },
    gridTemplateColumns: {
      default: "repeat(12, 1fr)",
      [breakpoints.compact]: "repeat(6, minmax(24px, 1fr))",
    },
    marginTop: 8,
  },
  colorOption: {
    aspectRatio: "1",
    borderRadius: 7,
    boxShadow: {
      default: "none",
      ":hover": "0 0 0 2px rgba(8, 127, 153, 0.45)",
    },
    cursor: "pointer",
    display: "grid",
    outline: { default: null, ":focus-within": "2px dashed #193f49" },
    outlineOffset: 4,
    placeItems: "center",
    position: "relative",
  },
  selectedColorOption: {
    boxShadow: "0 0 0 2px white, 0 0 0 4px #0a7088",
  },
  colorInput: {
    cursor: "pointer",
    height: "100%",
    inset: 0,
    margin: 0,
    opacity: 0,
    position: "absolute",
    width: "100%",
    zIndex: 2,
  },
  swatch: (backgroundColor: string) => ({
    backgroundColor,
    borderColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 7,
    borderStyle: "solid",
    borderWidth: 2,
    boxShadow: "0 0 0 1px rgba(22, 65, 76, 0.24)",
    boxSizing: "border-box",
    display: "block",
    height: "100%",
    width: "100%",
  }),
  transparentSwatch: {
    backgroundImage:
      "conic-gradient(#d7e0e2 25%, #fff 0 50%, #d7e0e2 0 75%, #fff 0)",
    backgroundPosition: "0 0",
    backgroundSize: "10px 10px",
  },
  colorCheck: {
    color: "white",
    fontSize: 13,
    fontWeight: 900,
    pointerEvents: "none",
    position: "absolute",
    textShadow: "0 1px 3px rgba(0, 0, 0, 0.8)",
    zIndex: 1,
  },
  gradientToggle: {
    alignItems: "center",
    color: "#385b64",
    cursor: "pointer",
    display: "flex",
    fontSize: 12,
    fontWeight: 600,
    gap: 8,
    marginTop: 10,
    minHeight: 32,
    width: "fit-content",
  },
  disabledToggle: {
    cursor: "not-allowed",
    opacity: 0.5,
  },
  checkbox: {
    accentColor: colors.accent,
    height: 16,
    margin: 0,
    width: 16,
  },
  status: {
    alignItems: "center",
    color: "#5c737a",
    display: "flex",
    fontSize: 11,
    gap: 8,
    lineHeight: 1.4,
    marginBottom: 0,
    marginInline: 0,
    marginTop: { default: 18, ":empty": 0 },
    minHeight: { default: 36, ":empty": 0 },
  },
  statusDot: {
    backgroundColor: "#5a9d4a",
    borderRadius: "50%",
    flex: "none",
    height: 7,
    width: 7,
  },
  workingDot: {
    animationDuration: "1s",
    animationIterationCount: "infinite",
    animationName: {
      default: pulse,
      [breakpoints.reducedMotion]: null,
    },
    animationTimingFunction: "ease-in-out",
    backgroundColor: "#0a88a2",
  },
  exportButton: {
    marginTop: 7,
    width: "100%",
  },
  // Applied explicitly so the muted state does not depend only on `:disabled`
  // matching StyleX selectors after other display overrides.
  exportButtonDisabled: {
    backgroundColor: "#8aa7af",
    borderColor: "#6a858d",
    boxShadow: "none",
    cursor: "not-allowed",
    opacity: 0.7,
    pointerEvents: "none",
  },
  desktopExportButton: {
    display: {
      default: "block",
      [breakpoints.stacked]: "none",
    },
  },
  mobileExportButton: {
    display: {
      default: "none",
      [breakpoints.stacked]: "block",
    },
    marginTop: 17,
  },
  previewColumn: {
    backgroundColor: "rgba(244, 253, 252, 0.84)",
    borderColor: colors.line,
    borderLeftWidth: {
      default: 1,
      [breakpoints.stacked]: 0,
    },
    borderStyle: "solid",
    borderWidth: 0,
    borderTopWidth: {
      default: 0,
      [breakpoints.stacked]: 1,
    },
    boxSizing: "border-box",
    overflow: "hidden",
    paddingBlock: {
      default: 24,
      [breakpoints.compact]: 10,
    },
    paddingInline: {
      default: 18,
      [breakpoints.compact]: 10,
    },
    position: {
      default: "sticky",
      [breakpoints.stacked]: "static",
    },
    top: 14,
  },
  previewStage: {
    aspectRatio: "9 / 16",
    backgroundColor: "#3d9aa4",
    borderRadius: {
      default: 10,
      [breakpoints.compact]: 7,
    },
    boxShadow:
      "0 18px 38px rgba(8, 58, 71, 0.2), 0 0 0 1px rgba(20, 68, 79, 0.2)",
    boxSizing: "border-box",
    containerType: "inline-size",
    marginInline: "auto",
    maxWidth: 561.6,
    overflow: "hidden",
    position: "relative",
    width: "100%",
  },
  transparentPreview: {
    backgroundImage:
      "conic-gradient(#cedbdd 25%, #f8fcfc 0 50%, #cedbdd 0 75%, #f8fcfc 0)",
    backgroundPosition: "0 0",
    backgroundSize: "32px 32px",
  },
  previewRender: {
    height: 1920,
    left: 0,
    position: "absolute",
    top: 0,
    // Unitless width ratio for browsers without CSS length division.
    transform: "scale(tan(atan2(100cqw, 1080px)))",
    transformOrigin: "top left",
    width: 1080,
  },
});
