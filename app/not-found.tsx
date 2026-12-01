import * as stylex from "@stylexjs/stylex";
import Link from "next/link";
import { siteStyles } from "@/styles/site";

export const metadata = { title: "Page not found · Socialia" };

export default function NotFound() {
  return (
    <section {...stylex.props(siteStyles.notFound)}>
      <div>
        <div {...stylex.props(siteStyles.orbitalWindow)} aria-hidden="true">
          <strong>NotFound.exe</strong>
          <p>Error 404 · page wandered off desktop</p>
        </div>
        <h1>That window isn&apos;t open.</h1>
        <p {...stylex.props(siteStyles.contentText)}>
          Try returning to the Socialia generator.
        </p>
        <Link
          href="/"
          {...stylex.props(
            siteStyles.primaryButton,
            siteStyles.backLink,
            siteStyles.focusRing,
          )}
        >
          Back to Socialia
        </Link>
      </div>
    </section>
  );
}
