"use client";

import { useTranslations } from "next-intl";
import { HexLoader } from "@/components/brand/hex-loader";

/**
 * Stand-in while the rich text editor's code downloads (checklist step 389).
 *
 * Its own file, with no Tiptap import of its own: a placeholder that pulled in the library it
 * stands in for would defeat the point. The height roughly matches the real editor so the form
 * doesn't jump when it arrives.
 */
export function EditorSkeleton() {
  const t = useTranslations("Common");
  return (
    <div className="flex min-h-40 items-center justify-center rounded-lg border border-dashed">
      <HexLoader label={t("loading")} />
    </div>
  );
}
