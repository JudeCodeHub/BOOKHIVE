import { SiteFooter } from "@/components/layout/site-footer";
import { SkipToContent } from "@/components/layout/skip-to-content";
import { SiteHeader } from "@/components/layout/site-header";

/** Public site: home, search, book pages, events, visit... Mobile-first. */
export default function PublicLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <>
      <SkipToContent />
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col">
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
