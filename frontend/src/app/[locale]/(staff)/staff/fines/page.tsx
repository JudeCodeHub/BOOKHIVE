import { Suspense } from "react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { MemberSearch } from "@/features/staff/member-search";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("StaffFines");
  return { title: t("metaTitle") };
}

/**
 * The fines desk (checklist step 295). Fines belong to a member, and there is no "everyone who
 * owes" list, so this starts where the librarian starts: find the member in front of them. The
 * result opens their page on the fines tab, where cash and waivers are handled.
 */
export default function StaffFinesPage() {
  const t = useTranslations("StaffFines");

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-xl font-semibold">{t("deskTitle")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("deskHelp")}</p>
      </div>
      <Suspense>
        <MemberSearch tab="fines" />
      </Suspense>
    </div>
  );
}
