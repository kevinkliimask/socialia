import * as stylex from "@stylexjs/stylex";
import { breakpoints } from "@/styles/breakpoints.stylex";
import { colors } from "@/styles/tokens.stylex";

export const siteStyles = stylex.create({
  html: {
    backgroundColor: colors.page,
    color: colors.ink,
    fontFamily: 'Tahoma, "Segoe UI", sans-serif',
  },
  body: {
    backgroundAttachment: "fixed",
    backgroundImage:
      "radial-gradient(circle at 82% 8%, rgba(119, 213, 217, 0.3), transparent 30%), linear-gradient(155deg, #f8ffff 0%, #e3f8fa 48%, #eff9ed 100%)",
    margin: 0,
    minHeight: "100vh",
    minWidth: 320,
    overflowX: "hidden",
  },
  main: {
    // Fills the space above the footer and centers short pages vertically.
    // `safe center` falls back to the start when content is taller than the
    // viewport, so the top of the page stays reachable while scrolling.
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    justifyContent: "safe center",
  },
  skipLink: {
    backgroundColor: "white",
    color: colors.accentDark,
    insetInlineStart: 8,
    padding: "8px 14px",
    position: "fixed",
    top: 8,
    transform: { default: "translateY(-200%)", ":focus": "translateY(0)" },
    zIndex: 2,
  },
  siteWrap: {
    display: "flex",
    flexDirection: "column",
    marginInline: "auto",
    minHeight: stylex.firstThatWorks("100dvh", "100vh"),
    position: "relative",
    width: {
      default: "min(1460px, calc(100% - 40px))",
      [breakpoints.stacked]: "min(760px, calc(100% - 28px))",
      [breakpoints.compact]: "calc(100% - 18px)",
    },
    zIndex: 1,
  },
  pageAtmosphere: {
    backgroundImage:
      "linear-gradient(rgba(255, 255, 255, 0.62) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.62) 1px, transparent 1px)",
    backgroundSize: "56px 56px",
    inset: 0,
    maskImage: "linear-gradient(to bottom, black, transparent 86%)",
    pointerEvents: "none",
    position: "fixed",
    zIndex: 0,
  },
  focusRing: {
    outlineColor: {
      default: "transparent",
      ":focus-visible": colors.accentDark,
    },
    outlineOffset: 2,
    outlineStyle: "solid",
    outlineWidth: {
      default: 0,
      ":focus-visible": 3,
    },
  },
  inheritedControlFont: {
    fontFamily: "inherit",
  },
  accentLink: {
    color: colors.accentDark,
    fontWeight: 700,
  },
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: {
      default: 14,
      [breakpoints.compact]: 10,
    },
    borderStyle: "solid",
    borderWidth: 1,
    boxShadow: "0 18px 50px rgba(16, 76, 91, 0.1)",
    boxSizing: "border-box",
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: {
      default: colors.accent,
      ":hover": "#076d84",
      ":disabled": colors.accent,
    },
    borderColor: "#075f74",
    borderRadius: 8,
    borderStyle: "solid",
    borderWidth: 1,
    boxShadow: "inset 0 1px rgba(255, 255, 255, 0.22)",
    boxSizing: "border-box",
    color: "white",
    cursor: {
      default: "pointer",
      ":disabled": "not-allowed",
    },
    display: "inline-flex",
    fontSize: 13,
    fontWeight: 800,
    justifyContent: "center",
    minHeight: 46,
    opacity: {
      default: 1,
      ":disabled": 0.55,
    },
  },
  footer: {
    alignItems: "center",
    borderColor: "rgba(17, 70, 84, 0.12)",
    borderStyle: "solid",
    borderWidth: 0,
    borderTopWidth: 1,
    color: "#435d65",
    display: "grid",
    fontSize: 11,
    gap: 14,
    gridTemplateColumns: {
      default: "1fr auto",
      [breakpoints.compact]: "1fr",
    },
    paddingBottom: "calc(26px + env(safe-area-inset-bottom))",
    paddingInline: 2,
    paddingTop: 22,
    position: "relative",
  },
  footerBrandLine: {
    display: "block",
  },
  footerBrand: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: 700,
    textDecoration: { default: "none", ":hover": "underline" },
  },
  footerLinks: {
    display: "flex",
    flexWrap: {
      default: "nowrap",
      [breakpoints.compact]: "wrap",
    },
    gap: 16,
  },
  footerLinkWithIcon: {
    alignItems: "center",
    display: "inline-flex",
    gap: 5,
  },
  creditsPage: {
    marginBottom: 60,
    marginInline: "auto",
    marginTop: {
      default: 30,
      [breakpoints.compact]: 18,
    },
    maxWidth: 620,
    padding: "clamp(24px, 5vw, 52px)",
  },
  contentTitle: {
    fontSize: "clamp(34px, 6vw, 54px)",
    letterSpacing: "-0.045em",
    marginBottom: 20,
    marginInline: 0,
    marginTop: 0,
  },
  contentText: {
    color: "#49666e",
    fontSize: 15,
    lineHeight: 1.7,
  },
  creditList: {
    display: "grid",
    gap: 8,
    margin: 0,
    paddingLeft: 20,
  },
  notFound: {
    display: "grid",
    minHeight: "72vh",
    placeItems: "center",
    textAlign: "center",
  },
  orbitalWindow: {
    backgroundColor: "white",
    borderColor: colors.line,
    borderRadius: 10,
    borderStyle: "solid",
    borderWidth: 1,
    boxSizing: "border-box",
    marginBottom: 20,
    marginInline: "auto",
    padding: 18,
    width: "min(360px, 100%)",
  },
  backLink: {
    paddingInline: 18,
    textDecoration: "none",
  },
});
