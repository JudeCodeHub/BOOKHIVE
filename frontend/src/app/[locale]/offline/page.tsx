import { WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { LogoMark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

/**
 * Shown by the service worker when a page can't be loaded because the device is offline
 * (checklist step 388).
 *
 * Two rules shape this page. It sits outside the (public) route group, so it has no header or
 * footer: both would try to reach the API for the notification count and the account menu, and
 * neither can work here. And it uses no JavaScript at all — the service worker caches this HTML
 * but not the build's script chunks, so anything interactive would be dead on arrival. That's
 * why "Try again" is a plain link rather than a reload button: following it re-requests the
 * page, which succeeds the moment the connection is back.
 */
export default function OfflinePage() {
  const t = useTranslations("Offline");

  return (
    <main
      id="main"
      tabIndex={-1}
      className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <LogoMark className="size-14" />
      <WifiOff aria-hidden className="size-8 text-muted-foreground" />
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-md text-muted-foreground">{t("description")}</p>
      <Button asChild className="mt-2">
        <Link href="/">{t("retry")}</Link>
      </Button>
      <p className="max-w-md text-sm text-muted-foreground">{t("cardHint")}</p>
    </main>
  );
}
