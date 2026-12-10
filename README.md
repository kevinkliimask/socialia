# Socialia

Turn a public Instagram profile into a 9:16 PNG styled like a Windows desktop. Windows 98 is enabled by default, with XP and Windows 7 available as optional themes.

[Open Socialia](https://socialia-gamma.vercel.app/)

## Run locally

Use Node.js 24 and Bun.

```sh
bun install --frozen-lockfile
bun dev
```

Open `http://localhost:3000`. The built-in demo uses local images and exports in the browser.

## Configuration

Live imports use Apify’s Instagram Profile Scraper. Create an Apify token that can run the actor and read its results. Set `APIFY_TOKEN` in `.env.local` for local use, or in your deployment’s server environment. Visitors only enter a public username. [Apify token settings](https://console.apify.com/settings/integrations) · [Environment settings](.env.example)

Each lookup requests one profile with its recent posts. Socialia uses up to twelve thumbnails for the artwork. The actor provides a highlight count only, so Apify imports omit highlight covers. Each run has a $0.01 spending ceiling. Vercel can reuse a successful lookup for five minutes. [Actor details and pricing](https://apify.com/apify/instagram-profile-scraper)

Set `INSTAGRAM_PROFILE_PROVIDER=mock` for offline fixtures or `scrape` to read signed-out Instagram pages where available. With `http`, Socialia sends the configured provider a GET request with a `username` query parameter and bearer token. List its image hosts in `INSTAGRAM_MEDIA_ALLOWED_HOSTS`. [Profile schema](lib/schemas/profile.ts)

## Checks

```sh
bun run check
bun run typecheck
bun run knip
bun run test
```

For browser tests, install Chromium and WebKit once with `bunx playwright install chromium webkit`, then run `bun run test:e2e`. The suite tests profile imports, layout and PNG downloads with mock data.

## Deployment

Deploy to a Node.js server so profile imports and the image proxy can run. Set `NEXT_PUBLIC_SITE_URL` before building, or use Vercel’s production domain. Build with `bun run build` and start with `bun run start`.

The app allows 10 profile requests and 240 image requests per minute per client per server instance. The production Vercel Firewall also limits `/api/profile` to 10 requests per IP per minute per region. When self-hosting, set `RATE_LIMIT_IP_HEADER` to a client IP header overwritten by your reverse proxy. Without a trusted header, requests share a quota.

[Third-party notices](public/third-party-notices.txt)
