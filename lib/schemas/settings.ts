export const THEME_IDS = ["win98", "winxp", "win7"] as const;
export type Theme = (typeof THEME_IDS)[number];

export const THEMES = {
  win98: "Windows 98",
  winxp: "Windows XP",
  win7: "Windows 7",
} as const satisfies Record<Theme, string>;

export const RESOLUTIONS = {
  standard: { label: "Standard", width: 1080, height: 1920, scale: 1 },
  high: { label: "High", width: 2160, height: 3840, scale: 2 },
  ultra: { label: "Ultra", width: 3240, height: 5760, scale: 3 },
} as const;

export const DEFAULT_BACKGROUND_COLOR = "#3d9aa4";

export interface RenderSettings {
  theme: Theme;
  resolution: keyof typeof RESOLUTIONS;
  backgroundColor: `#${string}` | "transparent";
  backgroundGradient: boolean;
}

export const DEFAULT_SETTINGS: RenderSettings = {
  theme: "win98",
  resolution: "standard",
  backgroundColor: DEFAULT_BACKGROUND_COLOR,
  backgroundGradient: false,
};
