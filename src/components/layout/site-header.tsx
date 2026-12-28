"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { List, Moon, Sun, X } from "@phosphor-icons/react";
import { useTheme } from "next-themes";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { LanguageToggle } from "@/components/layout/language-toggle";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export type SiteHeaderUser = {
  email: string;
  displayName: string;
  dashboardHref: string;
  dashboardRole?: "admin" | "sponsor" | "delegate";
  dashboardLabel?: string;
};

export function SiteHeader({ user }: { user?: SiteHeaderUser | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const pathname = usePathname();
  const { t } = useLanguage();
  const onPortalHome = pathname === "/" || pathname === "/register";

  const dashboardLabel =
    user?.dashboardLabel ??
    (user?.dashboardRole === "admin"
      ? t("nav.admin")
      : user?.dashboardRole === "sponsor"
        ? t("nav.sponsor")
        : t("nav.dashboard"));

  const navLinks = [
    { label: t("nav.home"), href: "/" },
    { label: t("nav.register"), href: "/register" },
    { label: t("nav.pricing"), href: onPortalHome ? "#pricing" : "/#pricing" },
    { label: t("nav.contact"), href: onPortalHome ? "#contact" : "/#contact" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <SicmunLogo href="/" size="sm" priority />

        <nav className="hidden items-center gap-6 md:flex">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : link.href.startsWith("#") || link.href.startsWith("/#")
                  ? false
                  : pathname === link.href ||
                    pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "text-sm transition-colors hover:text-foreground",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <LanguageToggle />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={t("nav.toggleTheme")}
          >
            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>

          {user ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
                asChild
              >
                <Link href={user.dashboardHref}>
                  {dashboardLabel}
                </Link>
              </Button>
              <form
                action="/auth/signout"
                method="post"
                className="hidden sm:block"
              >
                <Button type="submit" variant="outline" size="sm">
                  {t("nav.signOut")}
                </Button>
              </form>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="hidden sm:inline-flex"
                asChild
              >
                <Link href="/login">{t("nav.signIn")}</Link>
              </Button>
              <Button size="sm" className="hidden sm:inline-flex" asChild>
                <Link href="/register">{t("nav.register")}</Link>
              </Button>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={t("nav.toggleMenu")}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" weight="bold" />
            ) : (
              <List className="h-5 w-5" weight="bold" />
            )}
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "border-t border-border md:hidden",
          mobileOpen ? "block" : "hidden",
        )}
      >
        <nav className="flex flex-col gap-1 px-4 py-4">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="px-1 py-2.5 text-sm text-muted-foreground hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
            {user ? (
              <>
                <Button variant="outline" asChild>
                  <Link href={user.dashboardHref}>
                    {dashboardLabel}
                  </Link>
                </Button>
                <form action="/auth/signout" method="post">
                  <Button type="submit" className="w-full">
                    {t("nav.signOut")}
                  </Button>
                </form>
              </>
            ) : (
              <>
                <Button variant="outline" asChild>
                  <Link href="/login">{t("nav.signIn")}</Link>
                </Button>
                <Button asChild>
                  <Link href="/register">{t("nav.register")}</Link>
                </Button>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
