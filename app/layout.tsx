import * as stylex from "@stylexjs/stylex";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/site-footer";
import { siteConfig } from "@/lib/site-config";
import { siteStyles } from "@/styles/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteConfig.url,
  title: siteConfig.name,
  authors: [{ name: siteConfig.creator, url: siteConfig.creatorUrl }],
  creator: siteConfig.creator,
  applicationName: siteConfig.name,
};

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
};

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" {...stylex.props(siteStyles.html)}>
      <body {...stylex.props(siteStyles.body)}>
        <a
          href="#main-content"
          {...stylex.props(siteStyles.skipLink, siteStyles.focusRing)}
        >
          Skip to content
        </a>
        <div {...stylex.props(siteStyles.siteWrap)}>
          <main
            id="main-content"
            tabIndex={-1}
            {...stylex.props(siteStyles.main)}
          >
            {children}
          </main>
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
