import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { MyFines } from "@/features/fines/my-fines";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("MyFines");
  return { title: t("metaTitle") };
}

export default function MyFinesPage() {
  const t = useTranslations("MyFines");

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <MyFines />
    </div>
  );
}
