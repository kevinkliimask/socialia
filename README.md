# Socialia

Socialia turns a public Instagram profile into a downloadable 9:16 story that looks like a tiny Windows 98, Windows XP, or Windows 7 desktop application. A fictional local profile makes the complete design and export flow usable without an external data provider.

Socialia uses Next.js App Router, React, TypeScript, StyleX and Bun. Zod validates incoming profile data and `modern-screenshot` renders the PNG in the browser. Exact dependency versions are in [bun.lock](./bun.lock).

## Setup

Use Node.js 24 and Bun.

```bash
bun install --frozen-lockfile
cp .env.example .env.local
bun dev
```

Open [http://localhost:3000](http://localhost:3000). The fictional demo works immediately and never makes an Instagram request.

Useful commands:

```bash
bun run check
bun run typecheck
bun run knip
bun run test
bun run test:e2e
bun run build
bun run start
```

The browser tests build and start a production server with the mock profile provider. Install Chromium and WebKit before the first run.

```bash
bunx playwright install chromium webkit
```

## Environment variables

| Variable                        | Purpose                                                                                                                                                                    |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | Canonical origin for metadata, sitemap and structured data. Set before building. Defaults to Vercel’s production domain when supplied, or `http://localhost:3000` locally. |
| `NEXT_PUBLIC_INDEXING_ENABLED`  | Build-time indexing setting. Defaults to `false` on Vercel previews and `true` elsewhere. Set to `false` for other staging deployments.                                    |
| `ENABLED_WINDOWS_STYLES`        | Comma-separated subset of `win98`, `winxp`, and `win7`. Defaults to `win98`; the picker is hidden when only one style is enabled.                                          |
| `INSTAGRAM_PROFILE_PROVIDER`    | `scrape` (or empty) for the anonymous web-profile lookup, `http` for the authenticated adapter, or `mock` for local provider-state tests.                                  |
| `INSTAGRAM_PROFILE_API_URL`     | HTTPS endpoint for the HTTP provider. Socialia adds a `username` query parameter.                                                                                          |
| `INSTAGRAM_PROFILE_API_TOKEN`   | Secret Bearer token sent only by server-side provider code. Never prefix it with `NEXT_PUBLIC_`.                                                                           |
| `INSTAGRAM_MEDIA_ALLOWED_HOSTS` | Extra comma-separated exact HTTPS hosts accepted from the HTTP provider. Instagram/Meta CDN suffixes are built in for scraped media.                                       |

## Profile provider

By default, the server requests a public profile from Instagram without login cookies. It checks the returned username and privacy flag and keeps the fields shown in the artwork, including up to nine recent thumbnails. The request uses a fixed HTTPS origin, a timeout and a two-megabyte response limit. Imported images are served through the same-origin `/media` route.

For deployments that need a more stable or separately authorized data source, the optional HTTP adapter calls the configured endpoint with:

```http
GET https://provider.example/profile?username=aero.archive
Accept: application/json
Authorization: Bearer <INSTAGRAM_PROFILE_API_TOKEN>
```

A successful response must follow this contract; unknown fields are stripped and at most nine media items are retained:

```json
{
  "username": "aero.archive",
  "displayName": "Aero Archive",
  "biography": "Line one\nLine two",
  "profileImageUrl": "https://media.example/avatar.jpg",
  "postCount": 48,
  "followerCount": 128400,
  "followingCount": 312,
  "isPrivate": false,
  "isVerified": true,
  "website": "https://example.com",
  "media": [
    {
      "id": "1",
      "thumbnailUrl": "https://media.example/1.jpg",
      "type": "image"
    }
  ],
  "highlights": [
    {
      "id": "h1",
      "label": "Sky files",
      "coverUrl": "https://media.example/h1.jpg"
    }
  ]
}
```

Known non-success responses may use `{"error":{"code":"PRIVATE_PROFILE"}}`, `NOT_FOUND`, or `RATE_LIMITED`. HTTP 404 and 429 are also mapped directly. HTTP-provider requests use `no-store`, a short timeout, disabled redirects and a one-megabyte response cap.

Every external image URL from the HTTP provider must use an exact hostname in `INSTAGRAM_MEDIA_ALLOWED_HOSTS`. Returned images are rewritten through `/media`, whose HTTPS-only allowlist, DNS checks, redirect revalidation, MIME checks, timeout, and size cap prevent it from becoming an open proxy.

### Instagram limitation

Instagram can rate-limit or change its undocumented web-profile endpoint. The authenticated HTTP provider is available for deployments with their own authorized data source.

## Rendering architecture

The generator is a Client Component. It previews a single 1080×1920 artwork at the available width and exports that same element. Development and production builds use Turbopack with the official StyleX Babel and PostCSS plugins to extract the styles. The Windows 98 theme uses self-hosted MS Sans Serif fonts.

## Export and resolution limits

Export loads `modern-screenshot` on demand, waits for the artwork’s fonts and images, and renders at the selected pixel density.

- Standard: 1080×1920
- High: 2160×3840
- Ultra: 3240×5760

High and Ultra are higher-density browser renders, not AI upscaling. Ultra requires a very large temporary canvas and may exceed the memory available to mobile browsers or older devices. Socialia reports the failure and recommends a lower resolution; it never silently downgrades.

## Privacy

There are no accounts, application cookies, analytics, ads, tracking pixels, or persistent profile storage. Profile data is processed transiently for one lookup, while all style changes and screenshot generation happen locally after import. Instagram receives a web-profile request when the scraper is used; hosting infrastructure, Instagram, and an optional configured provider may retain ordinary operational logs under their own policies.

## Deployment

Set the public production URL, indexing setting and enabled styles before building. The homepage and credits page each publish canonical, Open Graph and Twitter metadata, and share the 1200×630 card in `public/social-card.png`. The app serves `/robots.txt` and `/sitemap.xml` from the same configuration.

```bash
bun install --frozen-lockfile
bun run build
bun run start
```

Do not configure static export: the lookup Server Action and restricted media route require a server runtime.

## License notices

Third-party licenses and attributions are recorded in [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md). No license is asserted for Socialia itself.
