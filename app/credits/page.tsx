import * as stylex from "@stylexjs/stylex";
import { pageMetadata } from "@/lib/site-config";
import { siteStyles } from "@/styles/site";

export const metadata = pageMetadata("/credits");

export default function CreditsPage() {
  return (
    <article {...stylex.props(siteStyles.panel, siteStyles.creditsPage)}>
      <h1 {...stylex.props(siteStyles.contentTitle)}>Credits</h1>
      <ul {...stylex.props(siteStyles.creditList)}>
        {[
          ["https://github.com/jdan/98.css", "98.css", "Windows 98 interface"],
          [
            "https://github.com/botoxparty/XP.css",
            "XP.css",
            "Windows XP interface",
          ],
          ["https://github.com/khang-nd/7.css", "7.css", "Windows 7 interface"],
          [
            "/third-party-notices.txt",
            "MS Sans Serif",
            "8pt regular and bold by lou, extended with more characters and 10pt and 12pt sizes (CC BY-SA 3.0)",
          ],
        ].map(([href, name, credit]) => (
          <li key={href} {...stylex.props(siteStyles.contentText)}>
            <a
              href={href}
              {...stylex.props(siteStyles.accentLink, siteStyles.focusRing)}
            >
              {name}
            </a>{" "}
            — {credit}
          </li>
        ))}
      </ul>
    </article>
  );
}
