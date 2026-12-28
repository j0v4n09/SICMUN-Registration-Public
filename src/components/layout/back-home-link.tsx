"use client";

import Link from "next/link";
import { useLanguage } from "@/components/providers/language-provider";

export function BackHomeLink() {
  const { t } = useLanguage();
  return (
    <Link href="/" className="hover:text-primary">
      {t("nav.backHome")}
    </Link>
  );
}
