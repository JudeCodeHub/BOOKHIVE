"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleAlert, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { api, type Schema } from "@/lib/api";
import { useMoney } from "@/lib/formats";

type MemberFines = Schema<"MemberFinesResponse">;

/**
 * Fines on the member dashboard (checklist step 298): nothing when there's nothing owed, so a
 * member in good standing never sees it. Same query and key as the open tab of "My fines", so
 * paying there updates this too.
 */
export function FinesSummaryBanner() {
  const t = useTranslations("FinesSummaryBanner");
  const money = useMoney();
  const query = useQuery({
    queryKey: ["me", "fines", "open"],
    queryFn: () => api.get<MemberFines>("/me/fines", { query: { history: false } }),
    retry: false,
  });

  const balance = query.data?.balance ?? 0;
  if (balance === 0) return null;

  const credit = balance < 0;
  const blocked = query.data?.blocked ?? false;

  return (
    <section
      aria-labelledby="fines-banner-title"
      className={
        blocked
          ? "grid gap-3 rounded-xl border border-overdue/40 bg-overdue/10 p-4 sm:p-5"
          : "grid gap-3 rounded-xl border bg-card p-4 sm:p-5"
      }
    >
      <h2 id="fines-banner-title" className="flex items-center gap-2 text-lg font-semibold">
        {blocked ? (
          <CircleAlert aria-hidden className="size-5 text-overdue-foreground" />
        ) : (
          <Wallet aria-hidden className="size-5 text-muted-foreground" />
        )}
        {credit ? t("creditTitle") : t("title")}
      </h2>
      <p className="text-2xl font-semibold">{money(Math.abs(balance))}</p>
      {blocked && <p className="text-sm text-overdue-foreground">{t("blockedNote")}</p>}
      <div>
        <Button asChild size="sm" variant="outline">
          <Link href="/account/fines">{t("seeFines")}</Link>
        </Button>
      </div>
    </section>
  );
}
