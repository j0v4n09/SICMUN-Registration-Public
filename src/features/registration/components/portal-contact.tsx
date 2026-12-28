"use client";

import { useLanguage } from "@/components/providers/language-provider";

export function PortalContact() {
  const { t } = useLanguage();

  return (
    <section id="contact" className="border-t border-border py-10 sm:py-12">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-6 lg:px-8">
        <div>
          <p className="eyebrow">{t("contact.eyebrow")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("contact.body")}
          </p>
        </div>
        <a
          href="mailto:registration@example.com"
          className="font-heading text-lg text-primary hover:underline"
        >
          Registration Team &lt;registration@example.com&gt;
        </a>
      </div>
    </section>
  );
}
