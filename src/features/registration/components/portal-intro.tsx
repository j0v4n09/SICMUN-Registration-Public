"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { SicmunLogo } from "@/components/brand/sicmun-logo";
import { useLanguage } from "@/components/providers/language-provider";
import { AnimatedShaderBackground } from "@/components/ui/animated-shader-background";
import { GooeyText } from "@/components/ui/gooey-text-morphing";
import { SpecularButton } from "@/components/ui/specular-button";
import { Button } from "@/components/ui/button";
import { REGISTRATION_WINDOWS, getPricingWindowId } from "@/lib/registration-pricing";

export function PortalIntro({
  isLoggedIn,
  dashboardHref = "/dashboard/delegate",
}: {
  isLoggedIn: boolean;
  dashboardHref?: string;
}) {
  const router = useRouter();
  const { t } = useLanguage();
  const currentWindow =
    REGISTRATION_WINDOWS.find((w) => w.id === getPricingWindowId()) ??
    REGISTRATION_WINDOWS[0];

  return (
    <section className="relative overflow-hidden border-b border-border/70">
      <AnimatedShaderBackground className="opacity-70 dark:opacity-55" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/35 via-background/55 to-background" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-9 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
          <SicmunLogo size="lg" className="shrink-0" priority />

          <div className="min-w-0">
            <p className="eyebrow flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{t("hero.eyebrow")}</span>
              <GooeyText
                texts={[t("hero.morphIndependent"), t("hero.morphSchool")]}
                morphTime={1.1}
                cooldownTime={0.35}
                textClassName="text-sm font-medium sm:text-base"
              />
            </p>
            <h1 className="mt-2 font-display text-3xl tracking-tight text-foreground sm:text-4xl">
              {t("hero.title")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {t("hero.body")}
            </p>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {isLoggedIn ? (
                <>
                  <SpecularButton
                    size="lg"
                    onClick={() => router.push(dashboardHref)}
                  >
                    {t("hero.goDashboard")}
                  </SpecularButton>
                  <Button size="lg" variant="outline" asChild>
                    <Link href="#register">{t("hero.continue")}</Link>
                  </Button>
                </>
              ) : (
                <>
                  <SpecularButton
                    size="lg"
                    onClick={() =>
                      document
                        .getElementById("register")
                        ?.scrollIntoView({ behavior: "smooth" })
                    }
                  >
                    {t("hero.choose")}
                  </SpecularButton>
                  <Button size="lg" variant="outline" asChild>
                    <Link href="/login">{t("nav.signIn")}</Link>
                  </Button>
                </>
              )}

              <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border/60 bg-card/70 px-4 py-2.5 text-sm backdrop-blur-sm">
                <span className="font-medium text-foreground">
                  {currentWindow.id === "priority"
                    ? t("window.priority.label")
                    : currentWindow.id === "late"
                      ? t("window.late.label")
                      : t("window.standard.label")}
                </span>
                <span className="text-muted-foreground">
                  {currentWindow.dates}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
