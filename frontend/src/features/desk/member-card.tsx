"use client";

import { useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, HandCoins, TriangleAlert, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CashDialog } from "@/features/fines/cash-dialog";
import { MemberStatusBadge } from "@/features/staff/member-status-badge";
import { Link } from "@/i18n/navigation";
import type { Schema } from "@/lib/api";
import { useMoney } from "@/lib/formats";
import { cn } from "@/lib/utils";

type MemberCardSummary = Schema<"MemberCardSummary">;
export type DeskProblem = Schema<"ProblemSummary">;

/** Warn at the desk when the membership ends within this many days. */
const EXPIRY_WARNING_DAYS = 30;

/**
 * The member at the desk (checklist step 237): who they are, how many books they have, and every
 * alert at once. Red = can't borrow; amber = an admin may override with a reason (step 246).
 *
 * A fine warning (step 296) appears whenever anything is owed, even below the threshold that
 * blocks borrowing: better to clear a small balance here, at the desk, than wait for it to grow
 * into one that stops a loan. "Take cash" opens the same dialog the fines desk uses and refreshes
 * this card (via onPaid), so a payment that clears a block is reflected immediately.
 */
export function MemberCard({
  member,
  onClear,
  onPaid,
}: {
  member: MemberCardSummary;
  onClear: () => void;
  /** Called after cash is taken, so the caller can re-check this member's eligibility */
  onPaid?: () => void;
}) {
  const t = useTranslations("Desk");
  const format = useFormatter();
  const money = useMoney();
  // "Now" once per card: the card is replaced for every member scanned
  const [now] = useState(() => Date.now());
  const [cashOpen, setCashOpen] = useState(false);
  const daysLeft = Math.ceil((new Date(member.expiresAt).getTime() - now) / (24 * 60 * 60 * 1000));
  const expiringSoon = daysLeft >= 0 && daysLeft <= EXPIRY_WARNING_DAYS;
  const atLimit = member.itemsOut >= member.maxItems;
  const owed = member.owed;

  return (
    <section
      aria-labelledby="desk-member-name"
      className="grid gap-4 rounded-xl border bg-card p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 id="desk-member-name" className="text-lg font-semibold">
            <Link href={`/staff/members/${member.memberId}`} className="hover:underline">
              {member.fullName}
            </Link>
          </h2>
          <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span className="font-mono">{member.memberNo}</span>
            <MemberStatusBadge status={member.status} />
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X aria-hidden />
          {t("nextMember")}
        </Button>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">{t("itemsOut")}</dt>
          <dd className={cn("text-base font-medium", atLimit && "text-overdue-foreground")}>
            {t("itemsOutValue", { out: member.itemsOut, max: member.maxItems })}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("loanPeriod")}</dt>
          <dd className="text-base font-medium">{t("days", { count: member.loanDays })}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{t("validUntil")}</dt>
          <dd className={cn("text-base font-medium", expiringSoon && "text-on-loan-foreground")}>
            {format.dateTime(new Date(member.expiresAt), { dateStyle: "medium" })}
          </dd>
        </div>
      </dl>

      <ul className="grid gap-2" aria-label={t("alerts")}>
        {member.problems.map((problem) => (
          <ProblemAlert
            key={problem.reason}
            problem={problem}
            // The block alert already names the amount; put the shortcut right where it's needed
            action={
              problem.reason === "FINES_BLOCK_BORROWING" ? (
                <Button size="sm" variant="outline" onClick={() => setCashOpen(true)}>
                  <HandCoins aria-hidden />
                  {t("takeCash")}
                </Button>
              ) : undefined
            }
          />
        ))}
        {/* Owes something, but not yet enough to block: a softer warning, same shortcut */}
        {owed > 0 && !member.problems.some((p) => p.reason === "FINES_BLOCK_BORROWING") && (
          <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-on-loan/40 bg-on-loan/15 px-3 py-2 text-sm">
            <span className="flex items-start gap-2">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-on-loan-foreground" />
              {t("owesFine", { amount: money(owed) })}
            </span>
            <Button size="sm" variant="outline" onClick={() => setCashOpen(true)}>
              <HandCoins aria-hidden />
              {t("takeCash")}
            </Button>
          </li>
        )}
        {expiringSoon && member.problems.length === 0 && (
          <li className="flex items-start gap-2 rounded-lg border border-on-loan/40 bg-on-loan/15 px-3 py-2 text-sm">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-on-loan-foreground" />
            {t("expiresSoon", { count: daysLeft })}
          </li>
        )}
        {member.problems.length === 0 && owed === 0 && (
          <li className="flex items-center gap-2 rounded-lg border border-available/40 bg-available/15 px-3 py-2 text-sm">
            <CircleCheck aria-hidden className="size-4 shrink-0 text-available-foreground" />
            {atLimit
              ? t("atLimit")
              : t("readyToBorrow", { count: member.maxItems - member.itemsOut })}
          </li>
        )}
      </ul>

      <CashDialog
        open={cashOpen}
        onOpenChange={setCashOpen}
        memberId={member.memberId}
        owed={owed}
        onPaid={onPaid}
      />
    </section>
  );
}

/** One reason, in the desk's language (the server's text is English only). */
export function ProblemAlert({
  problem,
  action,
}: {
  problem: DeskProblem;
  /** A shortcut for this specific problem, e.g. "Take cash" on the fines block */
  action?: ReactNode;
}) {
  const t = useTranslations("Desk");
  const Icon = problem.overridable ? TriangleAlert : CircleAlert;
  return (
    <li
      className={cn(
        "flex flex-wrap items-start justify-between gap-2 rounded-lg border px-3 py-2 text-sm",
        problem.overridable
          ? "border-on-loan/40 bg-on-loan/15"
          : "border-destructive/30 bg-destructive/10 text-destructive",
      )}
    >
      <span className="flex items-start gap-2">
        <Icon
          aria-hidden
          className={cn(
            "mt-0.5 size-4 shrink-0",
            problem.overridable && "text-on-loan-foreground",
          )}
        />
        <span>
          {t(`problems.${problem.reason}`)}
          {problem.overridable && (
            <span className="text-muted-foreground"> · {t("overridable")}</span>
          )}
        </span>
      </span>
      {action}
    </li>
  );
}
