const path = require("node:path");

const dev = process.env.NODE_ENV !== "production";

module.exports = {
  presets: ["next/babel"],
  plugins: [
    [
      "@stylexjs/babel-plugin",
      {
        dev,
        runtimeInjection: false,
        enableInlinedConditionalMerge: true,
        treeshakeCompensation: true,
        // Turbopack evaluates the PostCSS config from .next during extraction.
        aliases: { "@/*": [path.join(process.cwd(), "*")] },
        unstable_moduleResolution: { type: "commonJS" },
      },
    ],
  ],
};
