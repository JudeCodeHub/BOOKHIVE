"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BanknoteArrowDown, CircleAlert, HandCoins, TrendingUp } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { toast } from "sonner";
import { HexLoader } from "@/components/brand/hex-loader";
import { FormField } from "@/components/forms/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormAlert } from "@/features/auth/auth-card";
import { useAuthErrorMessage } from "@/features/auth/errors";
import { ApiError, api, type Schema } from "@/lib/api";
import { useMoney } from "@/lib/formats";

type MemberFines = Schema<"MemberFinesResponse">;
type Fine = Schema<"FineSummary">;
type Line = Schema<"FineLineSummary">;
type Receipt = Schema<"CashReceiptResponse">;

/** A waiver reason must be this long (the backend asks for 5..500). */
const MIN_REASON = 5;

/**
 * A member's fines at the desk (checklist step 295): what they owe, taking cash, and waiving.
 *
 * Cash goes against the oldest fines first, which is what the backend does when no fine ids are
 * sent, so a part payment needs no decision from the librarian. The paper receipt number is
 * required: it's what ties this row to the book of receipts in the drawer, and the backend refuses
 * the same number twice on one fine, so a double-entered payment can't be recorded twice.
 *
 * Waiving asks for a reason because it goes in the ledger and the audit log. Librarians have a
 * limit set in library settings; admins don't. Going over it comes back as WAIVER_OVER_LIMIT.
 */
export function MemberFinesTab({ memberId }: { memberId: string }) {
  const t = useTranslations("StaffFines");
  const tCommon = useTranslations("Common");
  const errorMessage = useAuthErrorMessage();
  const money = useMoney();
  const [cashOpen, setCashOpen] = useState(false);

  const query = useQuery({
    queryKey: ["staff", "fines", memberId],
    queryFn: () => api.get<MemberFines>(`/staff/members/${memberId}/fines`),
  });

  if (query.isPending) {
    return (
      <div className="flex justify-center py-8">
        <HexLoader label={tCommon("loading")} />
      </div>
    );
  }
  if (query.isError) {
    return <FormAlert>{errorMessage(query.error)}</FormAlert>;
  }

  const { balance, blockAt, blocked, fines } = query.data;
  const open = fines.filter((fine) => fine.status === "OPEN");

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-card p-4">
        <div>
          <p className="text-sm text-muted-foreground">
            {balance < 0 ? t("credit") : t("balance")}
          </p>
          <p
            className={`font-heading text-2xl font-semibold ${
              blocked ? "text-overdue-foreground" : ""
            }`}
          >
            {money(Math.abs(balance))}
          </p>
        </div>
        {balance > 0 && (
          <Button onClick={() => setCashOpen(true)}>
            <HandCoins aria-hidden />
            {t("takeCash")}
          </Button>
        )}
      </div>

      {blocked && (
        <p
          role="alert"
          className="flex items-center gap-1.5 rounded-lg border border-overdue/40 bg-overdue/15 px-4 py-3 text-sm font-medium"
        >
          <CircleAlert aria-hidden className="size-4 shrink-0 text-overdue-foreground" />
          {t("blocked", { amount: money(blockAt) })}
        </p>
      )}

      {fines.length === 0 ? (
        <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
          {t("empty")}
        </p>
      ) : (
        <ul className="grid gap-3">
          {fines.map((fine) => (
            <FineRow key={fine.fineId} fine={fine} memberId={memberId} />
          ))}
        </ul>
      )}

      <CashDialog
        open={cashOpen}
        onOpenChange={setCashOpen}
        memberId={memberId}
        owed={balance}
        oldest={open[0]?.description}
      />
    </div>
  );
}

function FineRow({ fine, memberId }: { fine: Fine; memberId: string }) {
  const t = useTranslations("StaffFines");
  const format = useFormatter();
  const money = useMoney();
  const [waiveOpen, setWaiveOpen] = useState(false);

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
          <p className="mt-2 font-medium">{fine.description}</p>
          <p className="text-sm text-muted-foreground">
            {t("chargedOn", { date: date(fine.createdAt) })}
            {fine.settledAt && <> · {t("settledOn", { date: date(fine.settledAt) })}</>}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <p className="text-right">
            <span className="block font-heading text-lg font-semibold">
              {money(open ? fine.balance : fine.charged)}
            </span>
            <span className="block text-xs text-muted-foreground">
              {open ? t("owing") : t("charged")}
            </span>
          </p>
          {open && (
            <Button variant="outline" size="sm" onClick={() => setWaiveOpen(true)}>
              <BanknoteArrowDown aria-hidden />
              {t("waive")}
              <span className="sr-only">: {fine.description}</span>
            </Button>
          )}
        </div>
      </div>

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

      <WaiveDialog open={waiveOpen} onOpenChange={setWaiveOpen} memberId={memberId} fine={fine} />
    </li>
  );
}

function LedgerLine({ line }: { line: Line }) {
  const t = useTranslations("StaffFines");
  const format = useFormatter();
  const money = useMoney();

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
        {line.kind === "CHARGE" ? "+" : "−"}
        {money(line.amount)}
      </span>
    </li>
  );
}

/** Take cash at the desk: how much, and the number on the paper receipt. */
function CashDialog({
  open,
  onOpenChange,
  memberId,
  owed,
  oldest,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: string;
  owed: number;
  /** The fine the money goes to first, shown so the librarian knows where it lands */
  oldest?: string;
}) {
  const t = useTranslations("StaffFines");
  const money = useMoney();
  const errorMessage = useAuthErrorMessage();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [receiptNo, setReceiptNo] = useState("");
  const [errors, setErrors] = useState<{ amount?: string; receiptNo?: string }>({});

  const close = () => {
    onOpenChange(false);
    setAmount("");
    setReceiptNo("");
    setErrors({});
  };

  const pay = useMutation({
    mutationFn: (body: { amount: number; receiptNo: string }) =>
      api.post<Receipt>(`/staff/members/${memberId}/fines/cash`, body),
    onSuccess: (receipt) => {
      toast.success(
        t("cashTaken", {
          total: money(receipt.total),
          count: receipt.allocations.length,
          balance: money(receipt.balanceAfter),
        }),
      );
      void queryClient.invalidateQueries({ queryKey: ["staff", "fines", memberId] });
      close();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const submit = () => {
    const value = Number(amount);
    const next: typeof errors = {};
    if (!amount.trim() || Number.isNaN(value) || value <= 0) next.amount = t("amountInvalid");
    else if (value > owed) next.amount = t("amountTooMuch", { owed: money(owed) });
    if (!receiptNo.trim()) next.receiptNo = t("receiptRequired");
    else if (!/^[A-Za-z0-9/-]+$/.test(receiptNo.trim())) next.receiptNo = t("receiptInvalid");
    setErrors(next);
    if (Object.keys(next).length === 0) {
      pay.mutate({ amount: value, receiptNo: receiptNo.trim() });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("cashTitle")}</DialogTitle>
          <DialogDescription>
            {oldest ? t("cashHelpOldest", { description: oldest }) : t("cashHelp")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <FormField label={t("amount")} hint={t("owedNow", { owed: money(owed) })} required>
            {(field) => (
              <Input
                {...field}
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                max={owed}
                autoFocus
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setErrors((e) => ({ ...e, amount: undefined }));
                }}
              />
            )}
          </FormField>
          {errors.amount && <FormAlert>{errors.amount}</FormAlert>}

          <FormField label={t("receiptNo")} hint={t("receiptHint")} required>
            {(field) => (
              <Input
                {...field}
                value={receiptNo}
                maxLength={40}
                onChange={(event) => {
                  setReceiptNo(event.target.value);
                  setErrors((e) => ({ ...e, receiptNo: undefined }));
                }}
              />
            )}
          </FormField>
          {errors.receiptNo && <FormAlert>{errors.receiptNo}</FormAlert>}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={close}>
            {t("cancel")}
          </Button>
          <Button disabled={pay.isPending} onClick={submit}>
            {pay.isPending ? t("working") : t("cashConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Waive all or part of one fine, with a reason for the ledger and the audit log. */
function WaiveDialog({
  open,
  onOpenChange,
  memberId,
  fine,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: string;
  fine: Fine;
}) {
  const t = useTranslations("StaffFines");
  const money = useMoney();
  const errorMessage = useAuthErrorMessage();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ amount?: string; reason?: string }>({});
  const [overLimit, setOverLimit] = useState<string | null>(null);

  const close = () => {
    onOpenChange(false);
    setAmount("");
    setReason("");
    setErrors({});
    setOverLimit(null);
  };

  const waive = useMutation({
    mutationFn: (body: { amount: number | null; reason: string }) =>
      api.post<Fine>(`/staff/members/${memberId}/fines/${fine.fineId}/waive`, body),
    onSuccess: () => {
      toast.success(t("waived", { description: fine.description }));
      void queryClient.invalidateQueries({ queryKey: ["staff", "fines", memberId] });
      close();
    },
    onError: (error) => {
      // A librarian over their limit: keep the dialog open so an admin can take it from here
      if (error instanceof ApiError && error.code === "WAIVER_OVER_LIMIT") {
        setOverLimit(errorMessage(error));
      } else {
        toast.error(errorMessage(error));
      }
    },
  });

  const submit = () => {
    const next: typeof errors = {};
    const blank = !amount.trim();
    const value = Number(amount);
    if (!blank && (Number.isNaN(value) || value <= 0)) next.amount = t("amountInvalid");
    else if (!blank && value > fine.balance)
      next.amount = t("waiveTooMuch", { owed: money(fine.balance) });
    if (reason.trim().length < MIN_REASON) next.reason = t("reasonTooShort", { min: MIN_REASON });
    setErrors(next);
    setOverLimit(null);
    if (Object.keys(next).length === 0) {
      waive.mutate({ amount: blank ? null : value, reason: reason.trim() });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("waiveTitle")}</DialogTitle>
          <DialogDescription>
            {t("waiveHelp", { description: fine.description, owed: money(fine.balance) })}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <FormField label={t("waiveAmount")} hint={t("waiveAmountHint")}>
            {(field) => (
              <Input
                {...field}
                type="number"
                inputMode="decimal"
                min="0.01"
                step="0.01"
                max={fine.balance}
                placeholder={money(fine.balance)}
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value);
                  setErrors((e) => ({ ...e, amount: undefined }));
                }}
              />
            )}
          </FormField>
          {errors.amount && <FormAlert>{errors.amount}</FormAlert>}

          <FormField label={t("reason")} error={errors.reason} required>
            {(field) => (
              <Textarea
                {...field}
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value);
                  setErrors((e) => ({ ...e, reason: undefined }));
                }}
              />
            )}
          </FormField>
        </div>

        {overLimit && <FormAlert>{overLimit}</FormAlert>}

        <DialogFooter>
          <Button variant="secondary" onClick={close}>
            {t("cancel")}
          </Button>
          <Button disabled={waive.isPending} onClick={submit}>
            {waive.isPending ? t("working") : t("waiveConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
