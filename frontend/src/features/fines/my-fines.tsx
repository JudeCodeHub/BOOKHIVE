"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CircleAlert, TrendingUp } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { HexLoader } from "@/components/brand/hex-loader";
import { Badge } from "@/components/ui/badge";
import { Segmented, SegmentedItem } from "@/components/ui/segmented";
import { FormAlert } from "@/features/auth/auth-card";
import { useAuthErrorMessage } from "@/features/auth/errors";
import { Link } from "@/i18n/navigation";
import { ApiError, api, type Schema } from "@/lib/api";
import { useMoney } from "@/lib/formats";

type MemberFines = Schema<"MemberFinesResponse">;
type Fine = Schema<"FineSummary">;
type Line = Schema<"FineLineSummary">;

/** Which fines the list shows. "all" asks the backend for settled ones too. */
type Show = "open" | "all";

/**
 * "Fines & payments" (checklist step 291): what I owe, why, and what has already been paid.
 *
 * The balance comes from the ledger, not from a column on the fine, so a part payment or a waiver
 * shows up as its own line and the sums still add up. An overdue fine on a book that isn't back
 * yet is marked as still growing, because the number will be bigger tomorrow.
 *
 * Paying online is step 292 and needs the gateway; until then the page says to pay at the desk,
 * which staff can already record.
 */
export function MyFines() {
  const t = useTranslations("MyFines");
  const tCommon = useTranslations("Common");
  const errorMessage = useAuthErrorMessage();
  const [show, setShow] = useState<Show>("open");

  const query = useQuery({
    queryKey: ["me", "fines", show],
    queryFn: () => api.get<MemberFines>("/me/fines", { query: { history: show === "all" } }),
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-8">
        <HexLoader label={tCommon("loading")} />
      </div>
    );
  }
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.code === "MEMBER_NOT_FOUND") {
      return (
        <p className="rounded-lg border p-6 text-center text-muted-foreground">
          {t.rich("notMember", {
            link: (chunks) => (
              <Link href="/account/membership" className="font-medium text-link underline">
                {chunks}
              </Link>
            ),
          })}
        </p>
      );
    }
    return <FormAlert>{errorMessage(query.error)}</FormAlert>;
  }

  const { balance, blockAt, blocked, fines } = query.data;

  return (
    <div className="grid gap-6">
      <Balance balance={balance} blockAt={blockAt} blocked={blocked} />

      <div className="grid gap-4">
        <Segmented value={show} label={t("show")} onValueChange={(value) => setShow(value as Show)}>
          <SegmentedItem value="open">{t("showOpen")}</SegmentedItem>
          <SegmentedItem value="all">{t("showAll")}</SegmentedItem>
        </Segmented>

        {fines.length === 0 ? (
          <p className="rounded-lg border p-6 text-center text-muted-foreground">
            {show === "all" ? t("emptyAll") : t("empty")}
          </p>
        ) : (
          <ul className="grid gap-3">
            {fines.map((fine) => (
              <FineCard key={fine.fineId} fine={fine} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** The one number the member came to see, and what it means for borrowing. */
function Balance({
  balance,
  blockAt,
  blocked,
}: Pick<MemberFines, "balance" | "blockAt" | "blocked">) {
  const t = useTranslations("MyFines");
  const money = useMoney();

  if (balance === 0) {
    return (
      <div className="rounded-xl border bg-available/10 p-6">
        <p className="font-medium text-available-foreground">{t("clear")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("clearNote")}</p>
      </div>
    );
  }

  // Negative means the library owes a refund (an over-payment, or a waiver after paying)
  const credit = balance < 0;
  return (
    <div className="grid gap-3">
      <div className="rounded-xl border bg-card p-6">
        <p className="text-sm text-muted-foreground">{credit ? t("creditLabel") : t("owedLabel")}</p>
        <p
          className={`font-heading text-3xl font-semibold ${
            blocked ? "text-overdue-foreground" : ""
          }`}
        >
          {money(Math.abs(balance))}
        </p>
        {!credit && (
          <p className="mt-2 text-sm text-muted-foreground">
            {/* Once borrowing is already paused, saying when it pauses is no use */}
            {!blocked && <>{t("blockAtNote", { amount: money(blockAt) })} </>}
            {t("payNote")}
          </p>
        )}
      </div>

      {blocked && (
        <div
          role="alert"
          className="grid gap-1 rounded-lg border border-overdue/40 bg-overdue/15 px-4 py-3 text-sm"
        >
          <p className="flex items-center gap-1.5 font-medium">
            <CircleAlert aria-hidden className="size-4 text-overdue-foreground" />
            {t("blocked")}
          </p>
          <p>{t("blockedNote", { amount: money(blockAt) })}</p>
        </div>
      )}
    </div>
  );
}

function FineCard({ fine }: { fine: Fine }) {
  const t = useTranslations("MyFines");
  const format = useFormatter();
  const money = useMoney();

  const open = fine.status === "OPEN";
  const date = (iso: string) => format.dateTime(new Date(iso), { dateStyle: "medium" });

  return (
    <li className="grid gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={open ? "overdue" : "available"}>{t(`types.${fine.type}`)}</Badge>
            {!open && <Badge variant="outline">{t(`statuses.${fine.status}`)}</Badge>}
            {fine.accruing && (
              <Badge variant="on-loan">
                <TrendingUp aria-hidden />
                {t("accruing")}
              </Badge>
            )}
          </div>
          <h2 className="mt-2 font-medium">{fine.description}</h2>
          <p className="text-sm text-muted-foreground">
            {t("chargedOn", { date: date(fine.createdAt) })}
            {fine.settledAt && <> · {t("settledOn", { date: date(fine.settledAt) })}</>}
          </p>
        </div>

        <p className="text-right">
          <span className="block font-heading text-xl font-semibold">
            {money(open ? fine.balance : fine.charged)}
          </span>
          <span className="block text-xs text-muted-foreground">
            {open ? t("owing") : t("charged")}
          </span>
        </p>
      </div>

      {fine.accruing && <p className="text-sm text-muted-foreground">{t("accruingNote")}</p>}

      {fine.lines.length > 0 && (
        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-md font-medium text-link underline-offset-4 hover:underline">
            {t("ledger")}
          </summary>
          <ul className="mt-2 grid gap-1 border-t pt-2">
            {fine.lines.map((line, index) => (
              <LedgerLine key={`${line.createdAt}-${index}`} line={line} />
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

/** One ledger row: what happened, when, and for how much. */
function LedgerLine({ line }: { line: Line }) {
  const t = useTranslations("MyFines");
  const format = useFormatter();
  const money = useMoney();

  // A charge adds to what's owed; everything else takes away from it
  const adds = line.kind === "CHARGE";
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3">
      <span className="text-muted-foreground">
        {t(`kinds.${line.kind}`)}
        {line.method && <> ({t(`methods.${line.method}`)})</>}
        {line.reference && <> · {t("reference", { reference: line.reference })}</>}
        {line.reason && <> · {line.reason}</>}
        {" · "}
        {format.dateTime(new Date(line.createdAt), { dateStyle: "medium" })}
      </span>
      <span className="font-medium tabular-nums">
        {adds ? "+" : "−"}
        {money(line.amount)}
      </span>
    </li>
  );
}
