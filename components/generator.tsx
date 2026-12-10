"use client";

import * as stylex from "@stylexjs/stylex";
import { type ComponentProps, type FormEvent, useRef, useState } from "react";
import { generatorStyles } from "@/components/generator.styles";
import { StoryRenderer } from "@/components/renderer/renderer";
import { DEMO_PROFILE } from "@/lib/demo-profile";
import { downloadStory } from "@/lib/export/download-story";
import { normalizeInstagramUsername } from "@/lib/schemas/input";
import type { InstagramProfile } from "@/lib/schemas/profile";
import {
  DEFAULT_BACKGROUND_COLOR,
  DEFAULT_SETTINGS,
  RESOLUTIONS,
  type RenderSettings,
  THEMES,
  type Theme,
} from "@/lib/schemas/settings";
import { siteStyles } from "@/styles/site";

const BACKGROUND_COLORS = [
  { label: "Teal", value: DEFAULT_BACKGROUND_COLOR },
  { label: "Ocean", value: "#397a9f" },
  { label: "Navy", value: "#385475" },
  { label: "Forest", value: "#4f806d" },
  { label: "Olive", value: "#87935f" },
  { label: "Sand", value: "#b18a61" },
  { label: "Amber", value: "#b2773d" },
  { label: "Rose", value: "#aa6674" },
  { label: "Plum", value: "#7f6589" },
  { label: "Slate", value: "#667985" },
  { label: "Black", value: "#000000" },
  { label: "Transparent", value: "transparent" },
] as const;

function SettingsSelect({
  label,
  children,
  ...props
}: ComponentProps<"select"> & { label: string }) {
  return (
    <label {...stylex.props(generatorStyles.field, generatorStyles.fieldLabel)}>
      {label}
      <select
        {...props}
        {...stylex.props(
          generatorStyles.select,
          generatorStyles.formControl,
          siteStyles.inheritedControlFont,
        )}
      >
        {children}
      </select>
    </label>
  );
}

type Operation = "import" | "export";

function ExportButton({
  busy,
  canDownload,
  onClick,
  mobile = false,
}: {
  busy?: Operation;
  canDownload: boolean;
  onClick: () => void;
  mobile?: boolean;
}) {
  const disabled = !canDownload || Boolean(busy);
  return (
    <button
      type="button"
      disabled={disabled}
      aria-disabled={disabled}
      onClick={onClick}
      {...stylex.props(
        siteStyles.primaryButton,
        generatorStyles.exportButton,
        mobile
          ? generatorStyles.mobileExportButton
          : generatorStyles.desktopExportButton,
        disabled && generatorStyles.exportButtonDisabled,
        siteStyles.focusRing,
        siteStyles.inheritedControlFont,
      )}
    >
      {busy === "export" ? "Creating PNG…" : "Download PNG"}
    </button>
  );
}

export function Generator({
  enabledThemes,
}: {
  enabledThemes: readonly [Theme, ...Theme[]];
}) {
  const [profile, setProfile] = useState<InstagramProfile>(DEMO_PROFILE);
  const [settings, setSettings] = useState<RenderSettings>(() => ({
    ...DEFAULT_SETTINGS,
    theme: enabledThemes[0],
  }));
  const [status, setStatus] = useState<{
    busy?: Operation;
    message: string;
  }>({ message: "" });
  const [hasImported, setHasImported] = useState(false);
  const [profileError, setProfileError] = useState("");
  const storyRef = useRef<HTMLDivElement>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = profileInputRef.current;
    if (!input || status.busy) return;
    let username: string;
    try {
      username = normalizeInstagramUsername(input.value);
    } catch (error) {
      setStatus({ message: "" });
      setProfileError(
        error instanceof Error ? error.message : "Invalid profile.",
      );
      input.focus();
      return;
    }
    setProfileError("");
    // The Import button already shows "Loading…"; keep the status line clear.
    setStatus({ busy: "import", message: "" });
    try {
      const response = await fetch(
        `/api/profile?${new URLSearchParams({ username })}`,
      );
      if (response.status === 429) {
        setStatus({
          message: "Too many profile imports. Try again in a minute.",
        });
      } else if (response.ok) {
        const imported: InstagramProfile = await response.json();
        setProfile(imported);
        setHasImported(true);
        setStatus({ message: "" });
      } else {
        const error: { message: string } = await response.json();
        setStatus({ message: error.message });
      }
    } catch {
      setStatus({
        message: "The profile could not be loaded. Please try again.",
      });
    }
  }

  function updateSettings(patch: Partial<RenderSettings>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  const isExporting = status.busy === "export";
  const isTransparent = settings.backgroundColor === "transparent";

  async function exportPng() {
    const canvas = storyRef.current;
    if (!canvas) return;
    setStatus({ busy: "export", message: "Creating PNG…" });
    try {
      await downloadStory(canvas, profile.username, settings);
      setStatus({ message: "PNG downloaded." });
    } catch (error) {
      setStatus({
        message:
          error instanceof Error
            ? error.message
            : "The PNG could not be generated. Please try again.",
      });
    }
  }

  return (
    <section
      id="generator"
      {...stylex.props(siteStyles.panel, generatorStyles.shell)}
      aria-label="Retro profile image generator"
    >
      <aside {...stylex.props(generatorStyles.controls)}>
        <header {...stylex.props(generatorStyles.heading)}>
          <h1 {...stylex.props(generatorStyles.headingTitle)}>
            Retro profile image
          </h1>
          <p {...stylex.props(generatorStyles.headingCopy)}>
            Import a public profile and download a PNG.
          </p>
        </header>

        <form onSubmit={submitForm}>
          <label
            htmlFor="instagram-profile"
            {...stylex.props(generatorStyles.fieldLabel)}
          >
            Instagram profile
          </label>
          <div {...stylex.props(generatorStyles.inputRow)}>
            <div {...stylex.props(generatorStyles.inputField)}>
              <span
                {...stylex.props(generatorStyles.inputAt)}
                aria-hidden="true"
              >
                @
              </span>
              <input
                id="instagram-profile"
                placeholder="username or profile URL"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(profileError)}
                aria-describedby={
                  profileError ? "profile-error" : "profile-help"
                }
                name="profile"
                ref={profileInputRef}
                {...stylex.props(
                  generatorStyles.input,
                  generatorStyles.formControl,
                  siteStyles.inheritedControlFont,
                )}
              />
            </div>
            <button
              type="submit"
              disabled={Boolean(status.busy)}
              {...stylex.props(
                siteStyles.primaryButton,
                generatorStyles.importButton,
                siteStyles.focusRing,
                siteStyles.inheritedControlFont,
              )}
            >
              {status.busy === "import" ? "Loading…" : "Import"}
            </button>
          </div>
          {profileError ? (
            <p
              id="profile-error"
              role="alert"
              {...stylex.props(
                generatorStyles.formMessage,
                generatorStyles.fieldError,
              )}
            >
              {profileError}
            </p>
          ) : (
            <p
              id="profile-help"
              {...stylex.props(
                generatorStyles.formMessage,
                generatorStyles.helper,
              )}
            >
              Public profiles only.
            </p>
          )}
        </form>

        <section
          {...stylex.props(generatorStyles.controlSection)}
          aria-label="Appearance settings"
        >
          {enabledThemes.length > 1 ? (
            <SettingsSelect
              label="Windows style"
              name="theme"
              disabled={isExporting}
              value={settings.theme}
              onChange={(event) =>
                updateSettings({ theme: event.target.value as Theme })
              }
            >
              {enabledThemes.map((id) => (
                <option value={id} key={id}>
                  {THEMES[id]}
                </option>
              ))}
            </SettingsSelect>
          ) : null}
          <fieldset
            disabled={isExporting}
            {...stylex.props(
              generatorStyles.colorPicker,
              enabledThemes.length === 1
                ? generatorStyles.colorPickerWithoutThemeSelector
                : null,
            )}
          >
            <legend {...stylex.props(generatorStyles.fieldLabel)}>
              Background color
            </legend>
            <div {...stylex.props(generatorStyles.colorGrid)}>
              {BACKGROUND_COLORS.map((color) => (
                <label
                  key={color.value}
                  title={color.label}
                  {...stylex.props(
                    generatorStyles.colorOption,
                    settings.backgroundColor === color.value &&
                      generatorStyles.selectedColorOption,
                  )}
                >
                  <input
                    type="radio"
                    name="background-color"
                    value={color.value}
                    checked={settings.backgroundColor === color.value}
                    onChange={() =>
                      updateSettings({ backgroundColor: color.value })
                    }
                    aria-label={color.label}
                    {...stylex.props(generatorStyles.colorInput)}
                  />
                  <span
                    {...stylex.props(
                      generatorStyles.swatch(color.value),
                      color.value === "transparent" &&
                        generatorStyles.transparentSwatch,
                    )}
                  />
                  {settings.backgroundColor === color.value ? (
                    <span
                      {...stylex.props(generatorStyles.colorCheck)}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  ) : null}
                </label>
              ))}
            </div>
          </fieldset>
          <label
            {...stylex.props(
              generatorStyles.gradientToggle,
              isTransparent && generatorStyles.disabledToggle,
            )}
          >
            <input
              type="checkbox"
              checked={!isTransparent && settings.backgroundGradient}
              disabled={isTransparent || isExporting}
              onChange={(event) =>
                updateSettings({ backgroundGradient: event.target.checked })
              }
              {...stylex.props(generatorStyles.checkbox)}
            />
            Gradient background
          </label>
        </section>

        <section
          {...stylex.props(generatorStyles.controlSection)}
          aria-label="Export settings"
        >
          <SettingsSelect
            label="Output quality"
            name="resolution"
            disabled={isExporting}
            value={settings.resolution}
            onChange={(event) =>
              updateSettings({
                resolution: event.target.value as RenderSettings["resolution"],
              })
            }
          >
            {Object.entries(RESOLUTIONS).map(([id, resolution]) => (
              <option value={id} key={id}>
                {resolution.label} · {resolution.width} × {resolution.height}
              </option>
            ))}
          </SettingsSelect>
        </section>

        <p {...stylex.props(generatorStyles.status)} role="status">
          {status.message && (
            <span
              {...stylex.props(
                generatorStyles.statusDot,
                Boolean(status.busy) && generatorStyles.workingDot,
              )}
            />
          )}
          {status.message}
        </p>
        <ExportButton
          busy={status.busy}
          canDownload={hasImported}
          onClick={exportPng}
        />
      </aside>

      <div {...stylex.props(generatorStyles.previewColumn)}>
        <div
          {...stylex.props(
            generatorStyles.previewStage,
            isTransparent && generatorStyles.transparentPreview,
          )}
        >
          <div {...stylex.props(generatorStyles.previewRender)}>
            <StoryRenderer
              profile={profile}
              settings={settings}
              storyRef={storyRef}
            />
          </div>
        </div>
        <ExportButton
          busy={status.busy}
          canDownload={hasImported}
          onClick={exportPng}
          mobile
        />
      </div>
    </section>
  );
}
