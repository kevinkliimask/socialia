import ipaddr from "ipaddr.js";

const INSTAGRAM_MEDIA_ROOTS = ["cdninstagram.com", "fbcdn.net"];

export function isInstagramMediaHost(hostname: string): boolean {
  return INSTAGRAM_MEDIA_ROOTS.some(
    (root) => hostname === root || hostname.endsWith(`.${root}`),
  );
}

export function isConfiguredMediaHost(hostname: string): boolean {
  return (process.env.INSTAGRAM_MEDIA_ALLOWED_HOSTS ?? "")
    .split(",")
    .some((host) => host.trim().toLowerCase() === hostname);
}

export function parseMediaUrl(
  value: string | undefined,
  allowsHost: (hostname: string) => boolean,
  base?: URL,
): URL | undefined {
  if (!value) return;
  try {
    const url = new URL(value, base);
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      allowsHost(url.hostname)
    ) {
      return url;
    }
  } catch {
    // Providers sometimes return unusable thumbnails.
  }
}
export function isPublicAddress(address: string): boolean {
  return ipaddr.process(address).range() === "unicast";
}

export function mediaDestination(value: string, previous?: URL): URL {
  const url = parseMediaUrl(
    value,
    (host) => isInstagramMediaHost(host) || isConfiguredMediaHost(host),
    previous,
  );
  if (!url) throw new Error("Unusable image URL");
  // IP literals connect directly, without invoking the socket DNS lookup.
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  if (ipaddr.isValid(hostname) && !isPublicAddress(hostname))
    throw new Error("Non-public address");
  return url;
}
