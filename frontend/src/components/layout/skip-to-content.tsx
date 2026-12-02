import { useTranslations } from "next-intl";

/**
 * "Skip to content" — the first thing the keyboard reaches on every page (checklist step 385,
 * WCAG 2.4.1 Bypass Blocks).
 *
 * Why: before this, reaching a page's content with the keyboard meant tabbing past the logo,
 * the search box, the three language links, the three text-size buttons, the theme toggle, the
 * notification bell and the account menu — and on the member portal and the consoles, the whole
 * sidebar on top of that. Over twenty stops, on every single page. This link jumps straight to
 * <main id="main">, which every shell marks.
 *
 * It's invisible until it has focus, so it costs sighted mouse users nothing. A plain <a> on
 * purpose, not the i18n Link: the target is a fragment on the page we're already on, so there's
 * no locale to add.
 */
export function SkipToContent() {
  const t = useTranslations("Common");

  return (
    <a
      href="#main"
      className="sr-only font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:outline-2 focus:outline-offset-2 focus:outline-ring"
    >
      {t("skipToContent")}
    </a>
  );
}
