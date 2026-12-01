export const INSTAGRAM_USERNAME = /^[A-Za-z0-9._]{1,30}$/;
const RESERVED_PATHS = new Set([
  "accounts",
  "about",
  "developer",
  "direct",
  "directory",
  "explore",
  "legal",
  "p",
  "privacy",
  "reel",
  "reels",
  "stories",
  "web",
]);

export class InstagramInputError extends Error {}

export function normalizeInstagramUsername(rawValue: unknown): string {
  const value = typeof rawValue === "string" ? rawValue.trim() : "";
  if (!value)
    throw new InstagramInputError(
      "Enter an Instagram username or profile URL.",
    );
  if (value.length > 220)
    throw new InstagramInputError("That value is too long.");

  let username = value.startsWith("@") ? value.slice(1) : value;
  const looksLikeUrl =
    username.includes("/") ||
    /^(?:www\.)?instagram\.com(?:[?#]|$)/i.test(username);

  if (looksLikeUrl) {
    let url: URL;
    try {
      url = new URL(
        username.includes("://") ? username : `https://${username}`,
      );
    } catch {
      throw new InstagramInputError("Enter a valid Instagram profile URL.");
    }
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      throw new InstagramInputError("Only Instagram web URLs are supported.");
    }
    if (url.username || url.password || url.port) {
      throw new InstagramInputError(
        "Credentials and custom ports are not allowed.",
      );
    }
    if (
      url.hostname !== "instagram.com" &&
      url.hostname !== "www.instagram.com"
    ) {
      throw new InstagramInputError("Use an instagram.com profile URL.");
    }
    try {
      username = decodeURIComponent(url.pathname.slice(1).replace(/\/$/, ""));
    } catch {
      throw new InstagramInputError(
        "The profile URL contains invalid encoding.",
      );
    }
    if (!username || username.includes("/")) {
      throw new InstagramInputError(
        "Use a profile URL, not a post, Reel, Story, or explore URL.",
      );
    }
  }

  if (
    username === "." ||
    username === ".." ||
    RESERVED_PATHS.has(username.toLowerCase())
  ) {
    throw new InstagramInputError("Use an Instagram profile username or URL.");
  }
  if (!INSTAGRAM_USERNAME.test(username)) {
    throw new InstagramInputError(
      "Usernames may contain letters, numbers, periods, and underscores.",
    );
  }
  return username.toLowerCase();
}
