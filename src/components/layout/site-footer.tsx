"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Globe, Mail, MapPin } from "lucide-react";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { useLanguage } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { MessageKey } from "@/lib/i18n/dictionaries";

type ComingSoonKind = "handbook";

const COMING_SOON: Record<
  ComingSoonKind,
  { title: MessageKey; body: MessageKey }
> = {
  handbook: {
    title: "footer.handbookComingSoon",
    body: "footer.handbookComingSoonBody",
  },
};

export function SiteFooter() {
  const { t } = useLanguage();
  const [comingSoon, setComingSoon] = useState<ComingSoonKind | null>(null);
  const dialogTitleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!comingSoon) return;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setComingSoon(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [comingSoon]);

  const footerLinks = {
    [t("footer.registration")]: [
      { label: t("footer.start"), href: "/register" },
      { label: t("footer.independent"), href: "/register?path=independent" },
      { label: t("footer.school"), href: "/register?path=school" },
      { label: t("footer.signIn"), href: "/login" },
    ],
    [t("footer.resources")]: [
      { label: t("footer.pricing"), href: "/#pricing" },
      { label: t("footer.contact"), href: "/#contact" },
    ],
  };

  const comingSoonCopy = comingSoon ? COMING_SOON[comingSoon] : null;

  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <SicmunLogo size="md" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t("footer.blurb")}
            </p>
            <div className="space-y-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{t("footer.region")}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <a href="mailto:registration@example.com" className="hover:text-primary">
                  Registration Team &lt;registration@example.com&gt;
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 shrink-0" />
                <a href="https://sicmun.org" className="hover:text-primary">
                  sicmun.org
                </a>
              </div>
            </div>
          </div>

          {Object.entries(footerLinks).map(([category, links]) => (
            <div key={category}>
              <h3 className="mb-4 text-sm font-semibold">{category}</h3>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h3 className="mb-4 text-sm font-semibold">{t("footer.legal")}</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/privacy"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("footer.privacy")}
                </Link>
              </li>
              <li>
                <Link
                  href="/code-of-conduct"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("footer.conduct")}
                </Link>
              </li>
              <li>
                <Link
                  href="/media-consent"
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("footer.mediaConsent")}
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setComingSoon("handbook")}
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                >
                  {t("footer.handbook")}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <Separator className="my-8" />

        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} SICMUN. {t("footer.rights")}
          </p>
        </div>
      </div>

      {comingSoonCopy ? (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-background/70 p-4 backdrop-blur-sm"
          role="presentation"
          onClick={() => setComingSoon(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 shadow-lg"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id={dialogTitleId}
              className="font-heading text-lg text-foreground"
            >
              {t(comingSoonCopy.title)}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t(comingSoonCopy.body)}
            </p>
            <div className="mt-6 flex justify-end">
              <Button
                ref={closeRef}
                type="button"
                onClick={() => setComingSoon(null)}
              >
                {t("footer.close")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </footer>
  );
}
