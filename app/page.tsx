import * as stylex from "@stylexjs/stylex";
import { Generator } from "@/components/generator";
import { env } from "@/lib/env";
import { pageMetadata, siteConfig } from "@/lib/site-config";
import { siteStyles } from "@/styles/site";

export const metadata = pageMetadata("/");

const application = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: siteConfig.name,
  description: siteConfig.description,
  url: siteConfig.url.href,
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  creator: {
    "@type": "Person",
    name: siteConfig.creator,
    url: siteConfig.creatorUrl,
  },
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json">
        {JSON.stringify(application).replaceAll("<", "\\u003c")}
      </script>
      <div {...stylex.props(siteStyles.pageAtmosphere)} aria-hidden="true" />
      <Generator enabledThemes={env.ENABLED_WINDOWS_STYLES} />
    </>
  );
}
