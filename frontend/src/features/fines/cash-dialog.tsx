"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { FormField } from "@/components/forms/form-field";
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
import { FormAlert } from "@/features/auth/auth-card";
import { useAuthErrorMessage } from "@/features/auth/errors";
import { api, type Schema } from "@/lib/api";
import { useMoney } from "@/lib/formats";

type Receipt = Schema<"CashReceiptResponse">;

/**
 * Take cash for a member's open fines (checklist steps 295 and 296): the fines desk opens it from
 * a fine's row, and the checkout desk opens it straight from the member card's balance warning, so
 * a small balance can be cleared before it ever grows into one that blocks borrowing.
 *
 * Money goes against the oldest unpaid fine first (what the backend does when no fine ids are
 * sent), so nobody has to decide which charge it lands on. The paper receipt number is required:
 * it ties this row to the receipt book in the drawer, and the backend refuses the same number
 * twice on one fine, so a double-entered payment can't be recorded twice.
 */
export function CashDialog({
  open,
  onOpenChange,
  memberId,
  owed,
  oldest,
  onPaid,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberId: string;
  owed: number;
  /** The fine the money goes to first, shown so the librarian knows where it lands */
  oldest?: string;
  /** Called after a successful payment, so the caller can refresh its own view of the member */
  onPaid?: () => void;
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
      onPaid?.();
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
