# Socialia

- Use Bun with Node.js 24. [CI checks](.github/workflows/ci.yml)
- Before changing Next.js code, read the matching guide in `node_modules/next/dist/docs/`.
- The Windows 98 fonts are built from the pixel drawings in `fonts/`. After editing a drawing, run `bun run build:fonts` (needs `uv`).
- The preview and PNG download use the same artwork in `components/renderer/`. Run `bun run test:e2e` after layout or style changes to check both in Chromium and WebKit.
