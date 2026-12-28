"use client";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";

export function LanguageToggle() {
  const { locale, setLocale, t } = useLanguage();
  const next = locale === "en" ? "es" : "en";

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setLocale(next)}
      aria-label={next === "es" ? t("nav.language") : t("nav.languageEn")}
      className="min-w-[2.75rem] font-medium tracking-wide"
    >
      {locale === "en" ? "ES" : "EN"}
    </Button>
  );
}
